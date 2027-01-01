import { ElkApi, ElkNode } from "@/elk-api";
import { NumberNode, calcDimensions, sortNodesTs } from "@/tsAlgo";
import { catchSchemaErrors, EditorError } from "@/validation";
import {
  Parser,
  ParserField,
  ParserTree,
  TreeToGraphQL,
  TypeSystemDefinition,
  mergeTrees,
} from "graphql-js-tree";
import { getTokenAtPosition, IPosition } from "graphql-language-service";
const ctx: Worker = self as any;

/**
 * Module-level singleton: the GWT ELK worker is expensive to construct and
 * registers its layout algorithms on init, so it must be created exactly once
 * per worker context instead of on every layout request.
 */
const elk = new ElkApi();

export interface ConnectionPort {
  x: number;
  y: number;
}

export interface RelativeNumberConnection {
  source?: NumberNode;
  target?: NumberNode;
  /** Anchor on the source card's left/right border at a field row center. */
  sourcePort?: ConnectionPort;
  /** Anchor on the target card's left/right border at a field row center. */
  targetPort?: ConnectionPort;
  connectionType?: string;
}

// Keep in sync with RELATION_CONSTANTS.TOP_HEIGHT (56) and FIELD_HEIGHT (32)
// in packages/editor/src/Relation/PanZoom/LinesDiagram/Lines/constants.ts.
// The worker bundle cannot import editor UI modules.
const NODE_TOP_HEIGHT = 56;
const FIELD_ROW_HEIGHT = 32;
// Matches NodeRelationFields' symmetric 8px top padding (theme.space.xs).
const FIELD_AREA_TOP_PADDING = 8;
// Place port dots just outside the card border so they remain visible and
// arrowheads (which stop ~2.7px before the target port) never land on a card.
const PORT_BORDER_OFFSET = 3;

const fieldRowCenterY = (node: NumberNode, fieldIndex?: number): number => {
  const fieldCount = node.visibleFieldCount ?? node.parserField.args.length;
  if (
    fieldIndex === undefined ||
    fieldIndex < 0 ||
    fieldIndex >= fieldCount ||
    fieldCount === 0
  ) {
    return node.y;
  }
  const cardTop = node.y - node.height / 2;
  return (
    cardTop +
    NODE_TOP_HEIGHT +
    FIELD_AREA_TOP_PADDING +
    fieldIndex * FIELD_ROW_HEIGHT +
    FIELD_ROW_HEIGHT / 2
  );
};

/**
 * Deterministic safety net for residual overlaps (e.g. duplicate node IDs or
 * print-preview auto-height overrides). Only pairs whose padded rects
 * intersect are shifted, minimally, so a clean ELK layout is left untouched.
 */
const separateOverlappingNodes = (nodes: NumberNode[]): NumberNode[] => {
  const MARGIN = 8;
  const result = nodes.map((n) => ({ ...n }));
  const sorted = [...result].sort(
    (a, b) => a.x - b.x || a.y - b.y || a.id.localeCompare(b.id)
  );
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      for (let j = i + 1; j < sorted.length; j++) {
        const b = sorted[j];
        const overlapX =
          a.width / 2 + b.width / 2 + MARGIN - Math.abs(b.x - a.x);
        const overlapY =
          a.height / 2 + b.height / 2 + MARGIN - Math.abs(b.y - a.y);
        if (overlapX <= 0 || overlapY <= 0) continue;
        if (overlapX <= overlapY || b.x === a.x) {
          b.x += (b.x >= a.x ? 1 : -1) * overlapX;
        } else {
          b.y += (b.y >= a.y ? 1 : -1) * overlapY;
        }
        moved = true;
      }
    }
    if (!moved) break;
  }
  return result;
};

export type WorkerEvents = {
  validate: {
    args: {
      schema: string;
      libraries?: string;
    };
    returned: EditorError[];
  };
  parse: {
    args: {
      tree: ParserTree;
    };
    returned: string;
  };
  parseSchema: {
    args: {
      schema: string;
      libraries?: string;
      cutSchemaDefinition?: boolean;
    };
    returned: ParserTree;
  };
  token: {
    args: {
      document: string;
      position: Pick<IPosition, "character" | "line">;
    };
    returned: string;
  };
  simulateSort: {
    args: {
      nodes: ParserField[];
      options: {
        existingNumberNodes?: NumberNode[];
        iterations?: number;
        ignoreAlphaCalculation?: boolean;
        alpha?: number;
        maxFields?: number;
        maxWidth?: number;
      };
    };
    returned: {
      nodes: NumberNode[];
      x: number;
      y: number;
      width: number;
      height: number;
      connections: RelativeNumberConnection[];
    };
  };
};

/**
 * Robustly turn ANY thrown value into a string for the error reply. Worker
 * replies only carry strings, and a non-`Error` throw (e.g. an ELK GWT
 * exception object) must never be dropped: dropping it leaves the main-thread
 * promise unsettled forever, with no console trace anywhere.
 */
const serializeError = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "object" && error !== null) {
    const maybeMessage = (error as { message?: unknown }).message;
    if (typeof maybeMessage === "string") {
      return maybeMessage;
    }
    try {
      return JSON.stringify(error);
    } catch {
      // circular or non-serializable payload — fall through to String()
    }
  }
  return String(error);
};

const receive =
  <T extends keyof WorkerEvents>(
    key: T,
    fn: (
      args: WorkerEvents[T]["args"]
    ) => WorkerEvents[T]["returned"] | Promise<WorkerEvents[T]["returned"]>
  ) =>
  (message: MessageEvent) => {
    const m = message.data;
    if (m.event !== key) {
      return;
    }
    const fail = (error: unknown) => {
      console.error(`[validation-worker] "${key}" failed:`, error);
      postMessage({
        error: serializeError(error),
        event: key,
        id: m.id,
      });
    };
    try {
      const data = fn(m);
      if (typeof data === "object" && "then" in data) {
        data.then((r) => {
          postMessage({
            data: r,
            event: key,
            id: m.id,
          });
        }, fail);
      } else {
        postMessage({
          data,
          event: key,
          id: m.id,
        });
      }
    } catch (error: unknown) {
      fail(error);
    }
  };

ctx.addEventListener("message", (message) => {
  receive("validate", (args) => catchSchemaErrors(args.schema, args.libraries))(
    message
  );
  receive("parse", (args) =>
    TreeToGraphQL.parse({
      nodes: args.tree.nodes
        .filter((n) => !n.fromLibrary)
        .map((n) => ({
          ...n,
          args: n.args.filter((a) => !a.fromLibrary),
          directives: n.directives.filter((a) => !a.fromLibrary),
        })),
    })
  )(message);
  receive("parseSchema", (args) => {
    const mtress = mergeTrees(
      Parser.parse(args.schema),
      args.libraries ? Parser.parse(args.libraries) : { nodes: [] }
    );
    if (mtress.nodes) {
      if (args.cutSchemaDefinition) {
        return {
          ...mtress,
          nodes: mtress.nodes.filter(
            (n) => n.data.type !== TypeSystemDefinition.SchemaDefinition
          ),
        };
      }
      return mtress;
    }
    throw new Error("No nodes to parse");
  })(message);
  receive("token", (args) =>
    JSON.stringify(
      getTokenAtPosition(args.document, args.position as IPosition)
    )
  )(message);
  receive("simulateSort", (args) => {
    const sorted = sortNodesTs(args);
    return elk
      .layout(
        {
          id: "root",
          children: sorted.numberNodes.map((nn) => ({
            id: nn.id,
            x: nn.x - nn.width / 2.0,
            y: nn.y - nn.height / 2.0,
            width: nn.width,
            height: nn.height,
          })),
          edges: sorted.connections.map((c, i) => ({
            id: `e-${i}`,
            sources: [c.source],
            targets: [c.target],
          })),
        },
        {
          layoutOptions: {
            "elk.spacing.nodeNode": "30.0",
            "elk.algorithm": "elk.layered",
            "elk.layered.spacing.nodeNodeBetweenLayers": "100.0",
            "elk.layered.thoroughness": "7",
            "elk.direction": "RIGHT",
            "elk.edgeRouting": "POLYLINE",
            "elk.aspectRatio": "2.0f",
            "elk.spacing.componentComponent": "80.0",
          },
        }
      )
      .then((v) => {
        // Index ELK children by id ONCE instead of Array.find per node.
        // When ELK returns the same number of children as input nodes, map
        // positionally so duplicate ids still get distinct coordinates;
        // otherwise fall back to first-occurrence id lookup.
        const childrenMatch = v.children?.length === sorted.numberNodes.length;
        const elkChildrenById = new Map<string, ElkNode>();
        v.children?.forEach((c) => {
          if (c.id !== undefined && !elkChildrenById.has(c.id)) {
            elkChildrenById.set(c.id, c);
          }
        });
        const elkNodes = separateOverlappingNodes(
          sorted.numberNodes.map((nn, index) => {
            const elkChild = childrenMatch
              ? v.children?.[index]
              : elkChildrenById.get(nn.id);
            return {
              ...nn,
              // ELK returns top-left coordinates; nn.x/nn.y are already
              // centers, so only convert when ELK supplied a child.
              x: elkChild?.x !== undefined ? elkChild.x + nn.width / 2.0 : nn.x,
              y:
                elkChild?.y !== undefined ? elkChild.y + nn.height / 2.0 : nn.y,
            };
          })
        );
        // storeCoordinates(elkNodes, sorted.connections, 20, 0.03);
        const elkNodesById = new Map<string, NumberNode>();
        elkNodes.forEach((el) => {
          if (!elkNodesById.has(el.id)) {
            elkNodesById.set(el.id, el);
          }
        });
        // Distribute incoming edges across the target's field rows so
        // arrowheads don't all stack on a single y coordinate.
        const incomingPerTarget = new Map<string, number>();
        const relativeConnections: RelativeNumberConnection[] =
          sorted.connections.map((connection) => {
            const source = elkNodesById.get(connection.source);
            const target = elkNodesById.get(connection.target);
            if (!source || !target) {
              return {
                source,
                target,
                connectionType: connection.connectionType,
              };
            }
            // ELK lays out left-to-right (`elk.direction: RIGHT`); back edges
            // are anchored on the opposite pair of borders so the curve never
            // has to cross through either card body.
            const sourceToRight = target.x >= source.x;
            const sourceBorderX =
              source.x + (sourceToRight ? source.width / 2 : -source.width / 2);
            const targetBorderX =
              target.x + (sourceToRight ? -target.width / 2 : target.width / 2);
            const targetIncoming = incomingPerTarget.get(target.id) ?? 0;
            incomingPerTarget.set(target.id, targetIncoming + 1);
            return {
              source,
              target,
              sourcePort: {
                x:
                  sourceBorderX +
                  (sourceToRight ? PORT_BORDER_OFFSET : -PORT_BORDER_OFFSET),
                y: fieldRowCenterY(source, connection.sourceFieldIndex),
              },
              targetPort: {
                x:
                  targetBorderX +
                  (sourceToRight ? -PORT_BORDER_OFFSET : PORT_BORDER_OFFSET),
                y: fieldRowCenterY(target, targetIncoming),
              },
              connectionType: connection.connectionType,
            };
          });
        return {
          nodes: elkNodes,
          connections: relativeConnections,
          ...calcDimensions(elkNodes),
        };
      });
  })(message);
});
