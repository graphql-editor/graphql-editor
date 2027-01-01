import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTreesState } from "@/state/containers/trees";
import { useRelationsState } from "@/state/containers";
import styled from "@emotion/styled";
import { toPng } from "html-to-image";
import * as vars from "@/vars";
import {
  TransformComponent,
  useControls,
  useTransformEffect,
  useTransformInit,
  useTransformContext,
} from "react-zoom-pan-pinch";
import { Loader, useToasts } from "@aexol-studio/styling-system";
import { ParserField } from "graphql-js-tree";
import { NumberNode } from "graphql-editor-worker";
import { ControlsBar } from "@/Relation/PanZoom/ControlsBar";
import { Minimap } from "@/Relation/PanZoom/Minimap";
import {
  LinesDiagram,
  LinesDiagramApi,
  ViewportParams,
} from "@/Relation/PanZoom/LinesDiagram/LinesDiagram";
import { nodeFilter } from "@/Relation/shared/nodeFilter";
import { useClickDetector } from "@/shared/hooks/useClickDetector";
import { dataIt } from "@/Models";
import { getNodeSurfaceTokens } from "@/gshared/theme/MainTheme";

const MAX_SCHEMA_SIZE = 20000 * 20000;
// Swiss 4x8 grid: 32 world units, aligned with the 56px (7x8) ControlsBar.
const GRID_STEP = 32;
const CONTROLS_BAR_HEIGHT = 56;
const GRID_BASE_ALPHA = 0.6;

const hexToRgbChannels = (hex: string) => {
  const clean = hex.replace("#", "");
  const expanded =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const value = Number.parseInt(expanded, 16);
  if (!Number.isFinite(value)) return "206, 206, 210";
  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
};

export const PanZoom: React.FC<{
  nodes: ParserField[];
  hide?: boolean;
  title?: React.ReactNode;
  parentClass: "focus" | "all";
}> = ({ nodes, hide, parentClass, title }) => {
  const mainRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const linesRef = useRef<LinesDiagramApi>(null);
  const {
    setSelectedNodeId,
    readonly: isReadOnly,
    activeNode,
  } = useTreesState();
  const { isClick, mouseDown } = useClickDetector();
  const { createToast } = useToasts();
  const { setTransform: rawSetTransform } = useControls();
  // useControls() returns fresh closures every render, but every one of them
  // closes over the same stable ZoomPanPinch instance and reads live transform
  // state at call time. Mirroring the latest into a ref gives effects ONE
  // reference-stable identity to depend on without re-running on every
  // render (behaviour is identical — the call is forwarded).
  const setTransformRef = useRef(rawSetTransform);
  setTransformRef.current = rawSetTransform;
  const setTransform = useCallback(
    (...args: Parameters<typeof rawSetTransform>) =>
      setTransformRef.current(...args),
    []
  );

  const { getContext } = useTransformContext();
  // Publish the inverse zoom scale for far-LoD node chips so their labels
  // stay readable (~11px on screen) without shrinking to 2-3px.
  // Also sync the Swiss dot grid on the canvas wrapper to pan/zoom so its
  // dots stay locked to the 32px world coordinate grid.
  const syncInverseScale = useCallback(
    ({
      state,
    }: {
      state: { scale: number; positionX: number; positionY: number };
    }) => {
      const el = wrapperRef.current;
      if (!el || !state.scale) return;
      const inverse = Math.min(3, Math.max(1, 1 / state.scale));
      el.style.setProperty("--node-inverse-scale", inverse.toFixed(3));

      const canvas = canvasRef.current;
      if (!canvas) return;
      const step = GRID_STEP * state.scale;
      // radial-gradient centers each dot in its tile, so offset by -step/2
      // to align dots with world multiples of 32px (and wrap modulo step).
      const wrap = (value: number) => ((value % step) + step) % step;
      canvas.style.setProperty(
        "--grid-x",
        `${wrap(state.positionX - step / 2).toFixed(2)}px`
      );
      canvas.style.setProperty(
        "--grid-y",
        `${wrap(state.positionY + CONTROLS_BAR_HEIGHT - step / 2).toFixed(2)}px`
      );
      canvas.style.setProperty("--grid-step", `${step.toFixed(2)}px`);
      // Fade the grid out below the far-LoD threshold (0.4) to avoid moire.
      const fade = Math.min(1, Math.max(0, (state.scale - 0.4) / 0.18));
      canvas.style.setProperty(
        "--grid-alpha",
        (GRID_BASE_ALPHA * fade).toFixed(3)
      );
    },
    []
  );
  useTransformInit(syncInverseScale);
  useTransformEffect(syncInverseScale);
  const {
    editMode,
    baseTypesOn,
    fieldsOn,
    omitNodes,
    ctrlToZoom,
    libraryNodesOn,
    printPreviewReady,
    printPreviewActive,
  } = useRelationsState();
  const [largeSimulationLoading, setLargeSimulationLoading] = useState(false);
  const [zoomingMode, setZoomingMode] = useState<"zoom" | "pan">("pan");
  const [viewportParams, setViewportParams] = useState<ViewportParams>();
  const [layoutNodes, setLayoutNodes] = useState<NumberNode[]>([]);
  const handleLayoutNodes = useCallback((next: NumberNode[]) => {
    setLayoutNodes(next);
  }, []);
  const [paramsBeforeExport, setParamsBeforeExport] = useState<{
    x: number;
    y: number;
    scale: number;
  }>();
  const [loading, setLoading] = useState(false);
  const [loadingCounter, setLoadingCounter] = useState(30);
  const [isGraphReloadingAfterPrint, setIsGraphReloadingAfterPrint] =
    useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(
    undefined
  );

  const filteredNodes = useMemo(() => {
    return nodeFilter(nodes, {
      baseTypesOn,
      omitNodes,
      libraryNodesOn,
    });
  }, [nodes, baseTypesOn, omitNodes, libraryNodesOn]);

  const downloadPng = useCallback(() => {
    if (viewportParams?.height && viewportParams?.width) {
      if (viewportParams.height * viewportParams.width > MAX_SCHEMA_SIZE) {
        createToast({
          message:
            "Schema is too big to be printed as a whole. Please focus some nodes or hide part of them before printing.",
          variant: "error",
          closeMethod: {
            method: "closeManually",
          },
        });
        return;
      }
      setLoading(true);
      const ctx = getContext();
      setParamsBeforeExport({
        x: ctx.state.positionX,
        y: ctx.state.positionY,
        scale: ctx.state.scale,
      });
      linesRef.current?.triggerResimulation(true);
    }
  }, [createToast, getContext, viewportParams?.height, viewportParams?.width]);

  useEffect(() => {
    if (largeSimulationLoading) {
      setLoadingCounter(Math.floor(filteredNodes.length / 100));
      intervalRef.current = setInterval(
        () => setLoadingCounter((lc) => (lc - 1 >= 0 ? lc - 1 : 0)),
        1000
      );
    } else {
      clearInterval(intervalRef.current);
      setLoadingCounter(30);
    }
  }, [largeSimulationLoading, filteredNodes.length]);

  // Serialized keys so the export pipeline re-runs on CONTENT changes only —
  // an identity-only change of paramsBeforeExport/viewportParams (e.g. a
  // layout commit mid-export) must not schedule a second toPng export.
  const paramsBeforeExportKey = JSON.stringify(paramsBeforeExport);
  const viewportParamsKey = JSON.stringify(viewportParams);
  useEffect(
    () => {
      if (
        paramsBeforeExport &&
        viewportParams &&
        printPreviewReady &&
        printPreviewActive &&
        !hide &&
        !isGraphReloadingAfterPrint
      ) {
        setTimeout(() => {
          setTransform(-viewportParams.x, -viewportParams.y, 1, 0);
          setSelectedNodeId({ source: "relation", value: undefined });
          const refElem = mainRef.current?.parentElement as HTMLDivElement;
          if (!refElem || refElem === null || !viewportParams) {
            return;
          }
          toPng(refElem, {
            cacheBust: true,
            width: viewportParams.width,
            height: viewportParams.height,
          })
            .then((dataUrl) => {
              const link = document.createElement("a");
              link.download = `${"relation_view"}`;
              link.href = dataUrl;
              link.click();
            })
            .catch((e) => {
              const message = e instanceof Error ? e.message : "Unknown error";
              createToast({
                message: "Export failed: " + message,
                variant: "error",
              });
            })
            .finally(() => {
              setIsGraphReloadingAfterPrint(true);
              linesRef.current?.triggerResimulation(false);
            });
        }, 2000);
      }
    },
    // reason: paramsBeforeExport / viewportParams are intentionally omitted —
    // the serialized keys above cover every field this effect reads, and the
    // remaining deps are primitives or reference-stable (createToast from
    // useToasts, setSelectedNodeId from the selection container, setTransform
    // via the ref-stable wrapper). Adding the object identities would re-run
    // the export guard on identity-only changes and schedule a duplicate
    // toPng download.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      paramsBeforeExportKey,
      viewportParamsKey,
      printPreviewReady,
      hide,
      isGraphReloadingAfterPrint,
      printPreviewActive,
      createToast,
      setSelectedNodeId,
      setTransform,
    ]
  );

  useEffect(() => {
    if (
      paramsBeforeExport &&
      isGraphReloadingAfterPrint &&
      !largeSimulationLoading &&
      !printPreviewReady
    ) {
      setTimeout(() => {
        setTransform(
          paramsBeforeExport.x,
          paramsBeforeExport.y,
          paramsBeforeExport.scale,
          0
        );
        setParamsBeforeExport(undefined);
        setIsGraphReloadingAfterPrint(false);
        setLoading(false);
      }, 1000);
    }
  }, [
    isGraphReloadingAfterPrint,
    largeSimulationLoading,
    paramsBeforeExport,
    printPreviewReady,
    setTransform,
  ]);

  useEffect(() => {
    // Capture the element so cleanup removes the wheel listener from the
    // SAME element the effect attached it to — wrapperRef.current may have
    // been reassigned by the time cleanup runs (leaked listener otherwise).
    const wrapper = wrapperRef.current;
    const listenerDown = (ev: KeyboardEvent) => {
      if (
        ev.key === "Control" ||
        ev.metaKey ||
        ev.key === "OS" ||
        ev.key === "Meta"
      ) {
        setZoomingMode("zoom");
      }
    };
    const listenerUp = (ev: KeyboardEvent) => {
      if (
        ev.key === "Control" ||
        ev.metaKey ||
        ev.key === "OS" ||
        ev.key === "Meta"
      )
        setZoomingMode("pan");
    };
    const normalizeDelta = (delta: number, deltaMode: number) => {
      if (deltaMode === WheelEvent.prototype.DOM_DELTA_LINE) {
        return delta * 16;
      }
      if (deltaMode === WheelEvent.prototype.DOM_DELTA_PAGE) {
        return delta * (wrapper?.clientHeight || 400);
      }
      return delta;
    };
    const isScrollableTarget = (
      target: EventTarget | null,
      deltaX: number,
      deltaY: number
    ) => {
      let el = target instanceof Element ? target : null;
      while (el && el !== wrapper) {
        const style = getComputedStyle(el);
        const canScrollY =
          (style.overflowY === "auto" || style.overflowY === "scroll") &&
          el.scrollHeight > el.clientHeight;
        const canScrollX =
          (style.overflowX === "auto" || style.overflowX === "scroll") &&
          el.scrollWidth > el.clientWidth;
        if ((canScrollY && deltaY !== 0) || (canScrollX && deltaX !== 0)) {
          return true;
        }
        el = el.parentElement;
      }
      return false;
    };
    const scrollListener = (e: WheelEvent) => {
      if (!wrapper) return;
      // Ctrl/Meta + wheel is handled by react-zoom-pan-pinch's activationKeys;
      // do not stopPropagation so its zoom handler still receives the event.
      if (ctrlToZoom && (e.ctrlKey || e.metaKey || zoomingMode === "zoom")) {
        e.preventDefault();
        return;
      }
      const dx = normalizeDelta(e.deltaX, e.deltaMode);
      const dy = normalizeDelta(e.deltaY, e.deltaMode);
      if (isScrollableTarget(e.target, dx, dy)) {
        // Let the scrollable pane consume the wheel natively; stopping
        // propagation also keeps react-zoom-pan-pinch from preventing it.
        e.stopPropagation();
        return;
      }
      const panX = -dx;
      let panY = -dy;
      if (dx === 0 && dy === 0) {
        const legacy =
          (e.detail
            ? -e.detail / 3
            : "wheelDelta" in e
              ? (e as unknown as { wheelDelta: number }).wheelDelta
              : 0) * 2;
        panY = legacy;
      }
      if (panX === 0 && panY === 0) return;
      // Only claim events that actually pan the canvas. stopPropagation also
      // prevents react-zoom-pan-pinch's own wheel zoom from firing on top of
      // the pan (its activationKeys are empty when ctrlToZoom is off).
      e.preventDefault();
      e.stopPropagation();
      const transformState = getContext().instance.transformState;
      setTransform(
        (transformState.positionX || 0) + panX,
        (transformState.positionY || 0) + panY,
        transformState.scale,
        300,
        "easeOutCubic"
      );
    };
    wrapper?.addEventListener("wheel", scrollListener);
    document.addEventListener("keydown", listenerDown);
    document.addEventListener("keyup", listenerUp);

    return () => {
      document.removeEventListener("keydown", listenerDown);
      document.removeEventListener("keyup", listenerUp);
      wrapper?.removeEventListener("wheel", scrollListener);
    };
  }, [zoomingMode, ctrlToZoom, getContext, setTransform]);
  const memoizedDiagram = useMemo(() => {
    return (
      <LinesDiagram
        ref={linesRef}
        hide={hide}
        isReadOnly={isReadOnly}
        nodes={filteredNodes}
        setViewportParams={(p) => setViewportParams(p)}
        fieldsOn={fieldsOn}
        nodesWithoutFilter={nodes}
        parentClass={parentClass}
        mainRef={mainRef}
        onLayoutNodes={handleLayoutNodes}
        loading={largeSimulationLoading}
        setLoading={(e) => {
          setLargeSimulationLoading(e);
        }}
      />
    );
  }, [
    filteredNodes,
    largeSimulationLoading,
    setLargeSimulationLoading,
    fieldsOn,
    hide,
    isReadOnly,
    nodes,
    parentClass,
    handleLayoutNodes,
  ]);
  return (
    <Wrapper
      ref={canvasRef}
      $hideGrid={printPreviewActive}
      {...dataIt("relationView")}
      className={parentClass}
    >
      <ControlsWrapper
        disabled={!!(activeNode && editMode)}
        inert={!!(activeNode && editMode)}
        aria-disabled={!!(activeNode && editMode)}
        onMouseDown={(e) => {
          if (activeNode && editMode) e.stopPropagation();
        }}
        onClick={(e) => {
          if (activeNode && editMode) e.stopPropagation();
        }}
      >
        <ControlsBar
          title={title}
          nodes={layoutNodes}
          triggerResimulation={() => {
            linesRef.current?.triggerResimulation();
          }}
          downloadPng={downloadPng}
        />
      </ControlsWrapper>
      <Main
        ref={wrapperRef}
        onMouseDown={mouseDown}
        onClick={(e) => {
          if (!isClick(e)) return;
          setSelectedNodeId({ source: "relation", value: undefined });
        }}
      >
        <TransformComponent
          wrapperStyle={{
            flex: 1,
            height: "100%",
            filter: activeNode && editMode ? `blur(4px)` : `blur(0px)`,
            transition: "all 0.25s ease-in-out",
          }}
        >
          {memoizedDiagram}
        </TransformComponent>
        {largeSimulationLoading && (
          <LoadingContainer>
            <Loader size="lg" />
            <span>
              Loading {filteredNodes.length} nodes estimated time:{" "}
              {loadingCounter} seconds
            </span>
          </LoadingContainer>
        )}
        {loading && (
          <LoadingContainer>
            <Loader size="lg" />
            <span>Exporting {filteredNodes.length} nodes</span>
          </LoadingContainer>
        )}
      </Main>
      {!printPreviewActive &&
        !loading &&
        !largeSimulationLoading &&
        layoutNodes.length > 0 && <Minimap nodes={layoutNodes} />}
    </Wrapper>
  );
};

const Wrapper = styled.div<{ $hideGrid?: boolean }>`
  display: flex;
  flex-direction: column;
  position: relative;
  flex: 1;
  width: 100%;
  height: 100%;
  overflow: hidden;
  transition: ${vars.transition};
  background: ${({ theme }) => getNodeSurfaceTokens(theme).canvas};
  ${({ theme, $hideGrid }) => {
    if ($hideGrid) return "";
    // Neutral border token at ~0.6 alpha gives ~1.20:1 (light) / ~1.23:1
    // (dark) contrast against the canvas: felt, never decorative. Painted
    // purely as a CSS background (no extra DOM, outside the toPng root).
    const rgb = hexToRgbChannels(getNodeSurfaceTokens(theme).border);
    return `
      background-image: radial-gradient(
        circle,
        rgba(${rgb}, var(--grid-alpha, ${GRID_BASE_ALPHA})) 1px,
        transparent 1.25px
      );
      background-size: var(--grid-step, ${GRID_STEP}px) var(--grid-step, ${GRID_STEP}px);
      background-position: var(--grid-x, 0px) var(--grid-y, 0px);
    `;
  }}
`;

const ControlsWrapper = styled.div<{ disabled?: boolean }>`
  opacity: ${({ disabled }) => (disabled ? 0.4 : 1)};
  pointer-events: ${({ disabled }) => (disabled ? "none" : "auto")};
  filter: ${({ disabled }) => (disabled ? "blur(1px)" : "none")};
  transition:
    opacity 0.25s ease-in-out,
    filter 0.25s ease-in-out;
`;

const LoadingContainer = styled.div`
  position: absolute;
  z-index: ${({ theme }) => theme.zIndex.raised};
  inset: 0;
  padding: 2rem;
  gap: 1rem;
  color: ${({ theme }) => theme.text.default};
  background-color: ${({ theme }) => getNodeSurfaceTokens(theme).canvas};
  font-family: ${({ theme }) => theme.fontFamilySans};
  display: flex;
  align-items: center;
  justify-content: center;
`;

const Main = styled.div`
  height: 100%;
  width: 100%;
  position: relative;
  display: flex;
  font-family: ${({ theme }) => theme.fontFamily};
  justify-content: flex-end;
  cursor: grab;
`;
