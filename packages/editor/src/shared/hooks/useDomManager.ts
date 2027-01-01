import { NumberNode } from "graphql-editor-worker";
import { manageDomNode } from "@/shared/hooks/manageDomNode";
import { ReactZoomPanPinchState } from "react-zoom-pan-pinch";
import { useRef } from "react";
import { DOMClassNames } from "@/shared/hooks/DOMClassNames";

export const useDomManagerTs = (parent: "focus" | "all") => {
  let parentClass = parent;

  // LoD tiers: full detail above COMPACT_LOD_SCALE, header-only compact card
  // between FAR_LOD_SCALE and COMPACT_LOD_SCALE, title chip below FAR_LOD_SCALE.
  const FAR_LOD_SCALE = 0.4;
  const COMPACT_LOD_SCALE = 0.66;
  type LoDTier = "full" | "compact" | "far" | undefined;

  const DOMGraphNode = manageDomNode(DOMClassNames.node, parentClass);
  const DOMGraphConnection = manageDomNode(
    DOMClassNames.nodeConnection,
    parentClass
  );
  const DOMNavigationNode = manageDomNode(DOMClassNames.navigationTitle);
  const visibleNodesCache = useRef<string[] | undefined>(undefined);
  const lodCache = useRef<LoDTier>(undefined);

  const selectNode = (nodeId: string) => {
    deselectNodes();
    DOMGraphNode.addClassToAll("selection");
    DOMGraphConnection.addClassToAll("selection");
    DOMNavigationNode.addClassByFn("active", (e) => {
      const htmlElem = e as HTMLDivElement;
      const m = htmlElem.dataset.id === nodeId;
      if (m) {
        htmlElem.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return m;
    });
    DOMGraphConnection.addClassByFn("active", (e) => {
      const svgElem = e as SVGGElement;
      return (
        svgElem.dataset["from"] === nodeId || svgElem.dataset["to"] === nodeId
      );
    });
    DOMGraphNode.addClassByFn("active", (e) => {
      return e.id === `node-${nodeId}`;
    });
  };
  const deselectNodes = () => {
    DOMGraphNode.removeClasses(["active", "selection", "related"]);
    DOMGraphConnection.removeClasses(["active", "selection"]);
    DOMNavigationNode.removeClasses(["active"]);
  };
  const markRelated = (relatedNodeIdsToSelected: string[]) => {
    DOMGraphNode.addClassByFn("related", (e) => {
      return relatedNodeIdsToSelected.map((r) => `node-${r}`).includes(e.id);
    });
  };
  const markInViewport = (nodesInViewport: string[]) => {
    // Build Set lookups ONCE per run instead of array.includes() per element
    // per frame (O(elements x visible) -> O(elements)). Iteration order of
    // the DOM class toggles is preserved: the same elements are visited in
    // the same order, only the membership test is faster.
    const visibleIdSet = new Set(nodesInViewport);
    const mappedNodeIdSet = new Set(nodesInViewport.map((r) => `node-${r}`));
    DOMGraphConnection.toggleClassByFn("inViewport", (e) => {
      const svgElem = e as SVGGElement;
      return !!(
        (svgElem.dataset["from"] &&
          visibleIdSet.has(svgElem.dataset["from"])) ||
        (svgElem.dataset["to"] && visibleIdSet.has(svgElem.dataset["to"]))
      );
    });
    DOMGraphNode.toggleClassByFn("inViewport", (e) => {
      return mappedNodeIdSet.has(e.id);
    });
  };
  const cullNodes = (
    nodes: NumberNode[],
    state: ReactZoomPanPinchState,
    size: DOMRect,
    // Keep a small margin of off-screen nodes mounted so panning doesn't
    // abruptly pop cards in/out at the viewport edges. Applied symmetrically
    // as a fraction of the viewport on each side.
    extraAreaPercentage = 0.15
  ) => {
    const pan = {
      x: state.positionX / state.scale,
      y: state.positionY / state.scale,
      scale: state.scale,
    };
    const viewport = {
      w: size.width / state.scale,
      h: size.height / state.scale,
    };
    const marginX = viewport.w * extraAreaPercentage;
    const marginY = viewport.h * extraAreaPercentage;
    const bb = {
      x: [-pan.x - marginX, -pan.x + viewport.w + marginX],
      y: [-pan.y - marginY, -pan.y + viewport.h + marginY],
    };
    const activeNodes = nodes
      .filter((node) => {
        const n = {
          ...node,
          x: node.x - node.width / 2.0,
          y: node.y - node.height / 2.0,
        };
        const x =
          (n.x < bb.x[1] && n.x > bb.x[0]) ||
          (n.x + n.width > bb.x[0] && n.x + n.width < bb.x[1]) ||
          (n.x < bb.x[0] && n.x + n.width > bb.x[1]);
        const y =
          (n.y < bb.y[1] && n.y > bb.y[0]) ||
          (n.y + n.height > bb.y[0] && n.y + n.height < bb.y[1]) ||
          (n.y < bb.y[0] && n.y + n.height > bb.y[1]);
        return x && y;
      })
      .map((n) => n.id);
    const refValue = visibleNodesCache.current;
    // Structural comparison instead of JSON.stringify on every pan/zoom
    // frame: length check first, then element-wise. For string arrays this
    // is exactly equivalent to stringify equality (same ids, same order),
    // so the early-exit condition is unchanged.
    if (
      refValue &&
      refValue.length === activeNodes.length &&
      activeNodes.every((id, i) => refValue[i] === id)
    ) {
      return;
    }
    visibleNodesCache.current = activeNodes;
    markInViewport(activeNodes);
  };
  const LoDNodes = (scale: number) => {
    const tier: Exclude<LoDTier, undefined> =
      scale < FAR_LOD_SCALE
        ? "far"
        : scale < COMPACT_LOD_SCALE
          ? "compact"
          : "full";
    if (lodCache.current === tier) return;
    // Always clear both LoD classes before applying the new tier so a direct
    // transition between any two tiers (e.g. via fieldsOn toggle) stays exact.
    DOMGraphNode.removeClasses(["far", "compact"]);
    DOMGraphConnection.removeClasses(["far", "compact"]);
    if (tier !== "full") {
      DOMGraphNode.addClassToAll(tier);
      DOMGraphConnection.addClassToAll(tier);
    }
    lodCache.current = tier;
  };
  return {
    lodCache,
    selectNode,
    deselectNodes,
    markRelated,
    cullNodes,
    LoDNodes,
    changeParentClass: (parent: "focus" | "all") => (parentClass = parent),
  };
};
