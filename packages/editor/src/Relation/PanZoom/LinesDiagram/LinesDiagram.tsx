import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useState,
  useRef,
} from "react";
import { useTreesState } from "@/state/containers/trees";
import { Node } from "./Node";
import styled from "@emotion/styled";
import { ParserField } from "graphql-js-tree";
import {
  GraphQLEditorWorker,
  NumberNode,
  RelativeNumberConnection,
} from "graphql-editor-worker";
import { runAfterFramePaint } from "@/shared/hooks/useMarkFramePaint";
import { useRelationsState, useRelationNodesState } from "@/state/containers";
import { RelationPath, Lines } from "@/Relation/PanZoom/LinesDiagram/Lines";
import {
  ReactZoomPanPinchState,
  useControls,
  useTransformContext,
  useTransformEffect,
} from "react-zoom-pan-pinch";
import { useDomManagerTs } from "@/shared/hooks/useDomManager";
import { DOMEvents } from "@/shared/hooks/DOMClassNames";
import {
  RELATION_NODE_MAX_FIELDS,
  RELATION_NODE_MAX_WIDTH,
  PRINT_PREVIEW_RELATION_NODE_MAX_FIELDS,
  PRINT_PREVIEW_RELATION_NODE_MAX_WIDTH,
} from "@/Relation/shared/nodeLook";

/**
 * Trailing debounce for layout runs. Every tree mutation produces a new
 * `nodes` array; without this, each single-field edit re-ran the d3 pre-pass
 * + full ELK layout over the whole graph. Code-pane edits are debounced
 * upstream (800ms); node-UI edits were not.
 */
const SIMULATE_SORT_DEBOUNCE_MS = 250;
const SELECTION_VIEWPORT_MARGIN_PX = 24;

/**
 * Cheap O(nodes) fingerprint of the layout inputs. Covers exactly what
 * sortNodesTs/ELK consume: node order and ids (order affects the returned
 * node/connection order), names, data types, interfaces, field types and
 * arg/nested-arg names + types (they feed the width/height computation and
 * the connection graph). Field values and directives do not influence
 * layout. printPreviewActive is part of the fingerprint because it switches
 * maxWidth/maxFields. fromLibrary is included because node rendering depends
 * on it (the library-link icon), so a flip alone must invalidate the cache.
 */
const layoutInputFingerprint = (
  nodes: ParserField[],
  printPreviewActive: boolean
) => {
  let fingerprint = printPreviewActive ? "print" : "screen";
  for (const node of nodes) {
    fingerprint += `|${node.id}#${node.name}#${node.data.type}#${JSON.stringify(
      node.type
    )}#${node.interfaces.join(",")}#${node.fromLibrary}`;
    for (const arg of node.args) {
      fingerprint += `,${arg.name}#${arg.data.type}#${JSON.stringify(arg.type)}`;
      for (const argArg of arg.args) {
        fingerprint += `,${argArg.name}#${JSON.stringify(argArg.type)}`;
      }
    }
  }
  return fingerprint;
};

const Main = styled.div`
  position: relative;
  overflow-x: visible;
  font-family: ${({ theme }) => theme.fontFamilySans};
  align-items: flex-start;
  display: flex;
  padding: 20px;
  gap: 4rem;
  flex-wrap: nowrap;
  animation: show 1 0.5s ease-in-out;
  min-height: 100%;
  margin: auto;
  @keyframes show {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
`;

const NodePane = styled.div<{ x: number; y: number }>`
  top: ${(p) => p.y}px;
  left: ${(p) => p.x}px;
  transform-origin: center;
  transform: translate(-50%, -50%);
  position: absolute;
  z-index: ${({ theme }) => theme.zIndex.base};
`;
export type FilteredFieldsTypesProps = {
  fieldsTypes?: string[];
  searchValueEmpty: boolean;
};

export interface ViewportParams {
  width: number;
  height: number;
  x: number;
  y: number;
}

type LinesDiagramProps = {
  mainRef: React.RefObject<HTMLDivElement | null>;
  nodes: ParserField[];
  nodesWithoutFilter: ParserField[];
  setLoading: (b: boolean) => void;
  loading?: boolean;
  fieldsOn?: boolean;
  hide?: boolean;
  isReadOnly?: boolean;
  parentClass: "focus" | "all";
  setViewportParams: (props: ViewportParams) => void;
  onLayoutNodes?: (nodes: NumberNode[]) => void;
};

export interface LinesDiagramApi {
  triggerResimulation: (printingProcessingFlag?: boolean) => void;
}

export interface RelationInterface {
  to: RelationPath;
  from: RelationPath[];
  fromLength: number;
  interfaces: NumberNode[];
  extensions: NumberNode[];
}

export const LinesDiagram = React.forwardRef<
  LinesDiagramApi,
  LinesDiagramProps
>((props, ref) => {
  const {
    nodes,
    setLoading,
    mainRef,
    isReadOnly,
    setViewportParams,
    onLayoutNodes,
  } = props;
  const {
    isLibrary,
    setSelectedNodeId,
    selectedNodeId,
    focusMode,
    relatedToSelectedTypes,
    activeNode,
    focusNode,
    exitFocus,
    parentTypes,
    setSelectedNodeIdThatWillBeAdded,
    getParentOfField,
  } = useTreesState();
  const {
    cullNodes,
    LoDNodes,
    lodCache,
    markRelated,
    selectNode,
    deselectNodes,
  } = useDomManagerTs(props.parentClass);
  const { setTransform, instance } = useControls();
  const {
    editMode,
    printPreviewActive,
    printPreviewReady,
    setPrintPreviewReady,
    setPrintPreviewActive,
    setEditMode,
  } = useRelationsState();
  // relationNodes is consumed here ONLY to forward its (reference-stable)
  // values as props to the memoized canvas Field components, so they no
  // longer subscribe to that context directly.
  const {
    setTypeRelatedNodesToFocusedNode,
    filteredFocusedNodes,
    filteredTypeRelatedToFocusedNode,
  } = useRelationNodesState();
  const {
    transformState: { scale },
  } = useTransformContext();
  const [simulatedNodes, setSimulatedNodes] = useState<NumberNode[]>();
  const [connections, setConnections] = useState<RelativeNumberConnection[]>();
  const commitSimulatedNodes = useCallback(
    (next: NumberNode[]) => {
      simulatedNodesRef.current = next;
      setSimulatedNodes(next);
      onLayoutNodes?.(next);
    },
    [onLayoutNodes]
  );
  // Latest committed layout positions. The debounced simulateSort call reads
  // this at fire time so the warm start uses the newest result instead of a
  // stale closure value (the original effect captured `simulatedNodes` at
  // effect-run time, which is the same value when no layout commits in
  // between; the ref additionally covers commits that land while a debounce
  // timer is pending).
  const simulatedNodesRef = useRef<NumberNode[] | undefined>(undefined);
  // Trailing-debounce timer and request-sequence guard: only the newest
  // layout request may commit its result, so a stale in-flight result can
  // never overwrite a newer one.
  const simulateSortTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const layoutRequestSeq = useRef(0);
  // Fingerprint of the last SUCCESSFULLY laid-out input; used to skip
  // simulateSort when the layout inputs are unchanged.
  const lastLaidOutFingerprint = useRef<string | undefined>(undefined);
  const zoomToNode = (nodeX: number, nodeY: number) => {
    const wrapper = instance.wrapperComponent;
    if (wrapper) {
      const size = wrapper.getBoundingClientRect();
      const s = instance.transformState.scale;
      const transformTo = {
        x: -nodeX * s + size.width / 2.0,
        y: -nodeY * s + size.height / 2.0,
      };
      setTransform(transformTo.x, transformTo.y, s, 200, "easeOut");
    }
  };
  // Selection only nudges the viewport when the node is not already fully
  // visible; repeated selection of an on-screen node must not yank the graph.
  const ensureNodeVisible = (node: NumberNode) => {
    const wrapper = instance.wrapperComponent;
    if (!wrapper) return;
    const size = wrapper.getBoundingClientRect();
    const state = instance.transformState;
    const scale = state.scale;
    if (!scale) return;
    const margin = SELECTION_VIEWPORT_MARGIN_PX;
    const left = state.positionX + (node.x - node.width / 2) * scale;
    const right = state.positionX + (node.x + node.width / 2) * scale;
    const top = state.positionY + (node.y - node.height / 2) * scale;
    const bottom = state.positionY + (node.y + node.height / 2) * scale;
    if (
      left >= margin &&
      right <= size.width - margin &&
      top >= margin &&
      bottom <= size.height - margin
    ) {
      return;
    }
    if (
      right - left > size.width - 2 * margin ||
      bottom - top > size.height - 2 * margin
    ) {
      zoomToNode(node.x, node.y);
      return;
    }
    let dx = 0;
    let dy = 0;
    if (left < margin) dx = margin - left;
    else if (right > size.width - margin) dx = size.width - margin - right;
    if (top < margin) dy = margin - top;
    else if (bottom > size.height - margin) dy = size.height - margin - bottom;
    if (dx === 0 && dy === 0) return;
    setTransform(
      state.positionX + dx,
      state.positionY + dy,
      scale,
      200,
      "easeOut"
    );
  };

  useEffect(() => {
    const selectDisposable = DOMEvents.selectNode.disposable(
      (nodeId?: string) => {
        if (nodeId) {
          const toNode = simulatedNodes?.find(
            (sn) => sn.parserField.id === nodeId
          );
          selectNode(nodeId);
          if (toNode) {
            const rts = relatedToSelectedTypes(toNode.parserField);
            const ids = rts?.map((n) => n.id);

            if (ids?.length) {
              markRelated(ids);
            }
            ensureNodeVisible(toNode);
          }
        } else {
          deselectNodes();
        }
      }
    );
    return () => selectDisposable.dispose();
    // reason: selectNode/deselectNodes/markRelated are stateless DOM helpers
    // (manageDomNode queries the DOM per call) and zoomToNode reads live
    // transform state from the stable ZoomPanPinch instance; the only
    // state-derived dep, relatedToSelectedTypes, depends on tree content
    // fully covered by layoutInputFingerprint — any change to it commits a
    // new simulatedNodes, which re-registers this listener.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulatedNodes]);

  useImperativeHandle(
    ref,
    () => ({
      triggerResimulation: (printingProcessingFlag?: boolean) => {
        setLoading(true);
        if (printingProcessingFlag !== undefined) {
          setPrintPreviewActive(printingProcessingFlag);
        }

        // Participates in the same request-sequence guard as the debounced
        // effect, so whichever layout was requested LAST is the one that
        // may commit — a stale result can never overwrite a newer one.
        const requestSeq = ++layoutRequestSeq.current;
        GraphQLEditorWorker.simulateSort({
          nodes,
          options: {
            iterations: 200,
            maxWidth: printingProcessingFlag
              ? PRINT_PREVIEW_RELATION_NODE_MAX_WIDTH
              : RELATION_NODE_MAX_WIDTH,
            maxFields: printingProcessingFlag
              ? PRINT_PREVIEW_RELATION_NODE_MAX_FIELDS
              : RELATION_NODE_MAX_FIELDS,
            ignoreAlphaCalculation: true,
          },
        })
          .then(
            ({ nodes: positionedNodes, connections, ...positionParams }) => {
              if (layoutRequestSeq.current !== requestSeq) {
                // Superseded by a newer layout request — drop this result.
                return;
              }
              setViewportParams(positionParams);
              commitSimulatedNodes(positionedNodes);
              setConnections(connections);
            }
          )
          .catch((error: unknown) => {
            // Never swallow a layout failure: an unsettled promise leaves the
            // canvas empty with no trace, and the loading flag would stick.
            console.error("[LinesDiagram] layout failed:", error);
            setLoading(false);
          });
      },
    }),
    [
      nodes,
      setLoading,
      setPrintPreviewActive,
      setViewportParams,
      commitSimulatedNodes,
    ]
  );

  useEffect(() => {
    if (!selectedNodeId?.value?.id && simulatedNodes && !printPreviewActive) {
      const schemaNode = simulatedNodes?.find(
        (sn) => sn.parserField.name === "Query"
      );
      if (schemaNode) {
        zoomToNode(schemaNode.x, schemaNode.y);
      } else {
        if (simulatedNodes.length > 0) {
          const randomFirstNode = simulatedNodes[0];
          zoomToNode(randomFirstNode.x, randomFirstNode.y);
        }
      }
    }
    // reason: intentionally keyed on simulatedNodes only — adding
    // selectedNodeId/printPreviewActive would re-trigger zoom-to-node on
    // every selection clear or preview toggle, fighting user pan/zoom.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulatedNodes]);

  useLayoutEffect(() => {
    if (!props.loading) {
      if (instance.wrapperComponent) {
        transformEffect(instance.transformState, instance.wrapperComponent);
        setSelectedNodeId({
          source: "relation",
          value:
            activeNode && selectedNodeId?.value
              ? selectedNodeId.value
              : undefined,
        });
      }
    }
    // reason: keyed on loading/focusMode only — this is the engineered
    // focus-mode transition; transform-driven culling/LoD flows through
    // useTransformEffect. Adding instance.transformState or selectedNodeId
    // would re-run the selection sync on every pan frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.loading, focusMode]);

  const transformEffect = (
    state: ReactZoomPanPinchState,
    wrapper: HTMLDivElement
  ) => {
    if (simulatedNodes && !props.hide) {
      const size = wrapper.getBoundingClientRect();
      if (!size) return;
      requestAnimationFrame(() => {
        cullNodes(simulatedNodes, state, size);
        if (props.fieldsOn) {
          LoDNodes(state.scale);
        } else {
          LoDNodes(0.2);
        }
      });
    }
  };

  useTransformEffect((r) => {
    if (r.instance.wrapperComponent) {
      transformEffect(r.state, r.instance.wrapperComponent);
    }
  });

  useEffect(() => {
    if (!props.fieldsOn) {
      LoDNodes(0.2);
    } else {
      LoDNodes(scale);
    }
    // reason: LoDNodes is a stateless, lodCache-guarded DOM helper and is a
    // fresh closure every render; scale-driven LoD updates flow through
    // useTransformEffect/transformEffect. Keying on fieldsOn only avoids
    // re-running (and duplicating LoD passes) on every render/zoom frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.fieldsOn]);

  useEffect(() => {
    // compose existing positions
    if (!nodes.length) {
      commitSimulatedNodes([]);
      setConnections([]);
      // An empty node list must not satisfy the layout cache: clear the
      // fingerprint (and any lastLaidOut* state) so re-showing the same
      // content after a hide-all cannot skip the fresh layout below.
      lastLaidOutFingerprint.current = undefined;
      // Invalidate any layout already in flight: a hide-all must not let a
      // stale simulateSort result commit into the emptied canvas (that was
      // the brief flash of hidden nodes after hiding everything).
      layoutRequestSeq.current++;
      return;
    }
    const fingerprint = layoutInputFingerprint(nodes, printPreviewActive);
    if (fingerprint === lastLaidOutFingerprint.current) {
      // Layout inputs are identical to the last SUCCESSFULLY laid-out ones —
      // skip the d3 pre-pass + ELK run. (lastLaidOutFingerprint is only set
      // after a layout actually committed, so a still-pending first layout
      // for this content is never skipped.)
      return;
    }
    if (!editMode) {
      setLoading(true);
    }
    // Staleness guard: only the newest request may commit its result.
    const requestSeq = ++layoutRequestSeq.current;
    if (simulateSortTimer.current) {
      clearTimeout(simulateSortTimer.current);
    }
    // Trailing debounce: a burst of mutations each produces a new `nodes`
    // array; the timer is cleared and rescheduled on every change, so a
    // burst collapses into ONE layout pass that runs once editing settles.
    // The final layout is never dropped: after the last mutation no further
    // cleanup runs, so the pending timer always fires (the cleanup only
    // cancels SUPERSEDED timers, and on unmount nothing stale can fire).
    simulateSortTimer.current = setTimeout(() => {
      if (layoutRequestSeq.current !== requestSeq) {
        // A newer request superseded this one before the timer fired.
        return;
      }
      GraphQLEditorWorker.simulateSort({
        nodes,
        options: {
          existingNumberNodes: simulatedNodesRef.current,
          iterations: 200,
          maxWidth: printPreviewActive
            ? PRINT_PREVIEW_RELATION_NODE_MAX_WIDTH
            : RELATION_NODE_MAX_WIDTH,
          maxFields: printPreviewActive
            ? PRINT_PREVIEW_RELATION_NODE_MAX_FIELDS
            : RELATION_NODE_MAX_FIELDS,
        },
      })
        .then(({ nodes: positionedNodes, connections, ...positionParams }) => {
          if (layoutRequestSeq.current !== requestSeq) {
            // Superseded while in flight — drop the stale result.
            return;
          }
          lastLaidOutFingerprint.current = fingerprint;
          props.setViewportParams(positionParams);
          commitSimulatedNodes(positionedNodes);
          setConnections(connections);
        })
        .catch((error: unknown) => {
          // Never swallow a layout failure: an unsettled promise leaves the
          // canvas empty with no trace, and the loading flag would stick.
          console.error("[LinesDiagram] layout failed:", error);
          setLoading(false);
        });
    }, SIMULATE_SORT_DEBOUNCE_MS);
    return () => {
      if (simulateSortTimer.current) {
        clearTimeout(simulateSortTimer.current);
      }
    };
    // reason: the layout effect is intentionally keyed on `nodes` only —
    // layoutInputFingerprint (covering printPreviewActive and all layout
    // inputs), the lastLaidOutFingerprint skip, the trailing debounce and
    // the layoutRequestSeq guard together enforce one layout per settled
    // edit. Adding printPreviewActive/editMode/props/setLoading would run
    // layout outside that contract (e.g. a second pass superseding the
    // imperative triggerResimulation layout during print export).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes]);

  useLayoutEffect(() => {
    if (!simulatedNodes) {
      return;
    }
    runAfterFramePaint(() => {
      setLoading(false);
      DOMEvents.selectNode.trigger(selectedNodeId?.value?.id);
      if (printPreviewActive && !printPreviewReady) {
        lodCache.current = undefined;
        setPrintPreviewReady(true);
      } else if (!printPreviewActive && printPreviewReady) {
        lodCache.current = undefined;
        setPrintPreviewReady(false);
      }
    });
    // reason: keyed on simulatedNodes only — the loading/print-ready sync
    // (including DOMEvents.selectNode.trigger, which drives selection/zoom)
    // must run exactly once per committed layout. Adding printPreviewActive/
    // printPreviewReady/selection would re-fire selection events outside a
    // layout commit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulatedNodes]);

  const SvgLinesContainer = useMemo(() => {
    return (
      <Lines
        relations={connections}
        isPrintPreviewActive={printPreviewActive}
      />
    );
  }, [connections, printPreviewActive]);

  const NodesContainer = useMemo(() => {
    return (
      <>
        {simulatedNodes?.map((n) => (
          <NodePane x={n.x} id={`${n.id}`} y={n.y} key={n.parserField.id}>
            <Node
              isReadOnly={isReadOnly}
              isLibrary={isLibrary(n.parserField)}
              numberNode={n}
              focusMode={focusMode}
              printPreviewActive={printPreviewActive}
              setEditMode={setEditMode}
              setSelectedNodeId={setSelectedNodeId}
              focusNode={focusNode}
              exitFocus={exitFocus}
              parentTypes={parentTypes}
              setSelectedNodeIdThatWillBeAdded={
                setSelectedNodeIdThatWillBeAdded
              }
              getParentOfField={getParentOfField}
              setTypeRelatedNodesToFocusedNode={
                setTypeRelatedNodesToFocusedNode
              }
              filteredFocusedNodes={filteredFocusedNodes}
              filteredTypeRelatedToFocusedNode={
                filteredTypeRelatedToFocusedNode
              }
            />
          </NodePane>
        ))}
      </>
    );
  }, [
    isLibrary,
    simulatedNodes,
    isReadOnly,
    focusMode,
    printPreviewActive,
    setEditMode,
    setSelectedNodeId,
    focusNode,
    exitFocus,
    parentTypes,
    setSelectedNodeIdThatWillBeAdded,
    getParentOfField,
    setTypeRelatedNodesToFocusedNode,
    filteredFocusedNodes,
    filteredTypeRelatedToFocusedNode,
  ]);

  return (
    <Main ref={mainRef}>
      {NodesContainer}
      {SvgLinesContainer}
    </Main>
  );
});

LinesDiagram.displayName = "LinesDiagram";
