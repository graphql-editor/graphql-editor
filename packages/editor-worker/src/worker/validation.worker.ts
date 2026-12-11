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

export interface RelativeNumberConnection {
  source?: NumberNode;
  target?: NumberNode;
  connectionType?: string;
}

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
          },
        }
      )
      .then((v) => {
        // Index ELK children and result nodes by id ONCE instead of
        // Array.find per node / per connection end. First-occurrence
        // semantics match Array.find exactly.
        const elkChildrenById = new Map<string, ElkNode>();
        v.children?.forEach((c) => {
          if (c.id !== undefined && !elkChildrenById.has(c.id)) {
            elkChildrenById.set(c.id, c);
          }
        });
        const elkNodes: NumberNode[] = sorted.numberNodes.map((nn) => ({
          ...nn,
          x: (elkChildrenById.get(nn.id)?.x || nn.x) + nn.width / 2.0,
          y: (elkChildrenById.get(nn.id)?.y || nn.y) + nn.height / 2.0,
        }));
        // storeCoordinates(elkNodes, sorted.connections, 20, 0.03);
        const elkNodesById = new Map<string, NumberNode>();
        elkNodes.forEach((el) => {
          if (!elkNodesById.has(el.id)) {
            elkNodesById.set(el.id, el);
          }
        });
        const relativeConnections = sorted.connections.map((connection) => {
          return {
            source: elkNodesById.get(connection.source),
            target: elkNodesById.get(connection.target),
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
