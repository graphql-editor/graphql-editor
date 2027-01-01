import React, { useCallback, useMemo, useRef, useState } from "react";
import styled from "@emotion/styled";
import { useTheme as useEmotionTheme } from "@emotion/react";
import { NumberNode } from "graphql-editor-worker";
import { getTypeName } from "graphql-js-tree";
import {
  ReactZoomPanPinchContext,
  ReactZoomPanPinchState,
  useControls,
  useTransformEffect,
  useTransformInit,
} from "react-zoom-pan-pinch";
import {
  getNodeSurfaceTokens,
  getNodeTypeAccent,
} from "@/gshared/theme/MainTheme";

export const MIN_SCALE = 0.05;
export const MAX_SCALE = 1.5;

export interface ContentBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Bounding box of node cards in canvas content coordinates. */
export const getNodesBounds = (
  nodes: NumberNode[]
): ContentBounds | undefined => {
  if (!nodes.length) return undefined;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const node of nodes) {
    const left = node.x - node.width / 2;
    const top = node.y - node.height / 2;
    const right = node.x + node.width / 2;
    const bottom = node.y + node.height / 2;
    if (left < minX) minX = left;
    if (top < minY) minY = top;
    if (right > maxX) maxX = right;
    if (bottom > maxY) maxY = bottom;
  }
  return { minX, minY, maxX, maxY };
};

const MAP_WIDTH = 168;
const MAP_HEIGHT = 112;
const MAP_PADDING = 8;

type Projection = {
  k: number;
  offsetX: number;
  offsetY: number;
  toContentX: (mapX: number) => number;
  toContentY: (mapY: number) => number;
};

type ViewRect = { x: number; y: number; width: number; height: number };

const MinimapInner: React.FC<{ nodes: NumberNode[] }> = ({ nodes }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const draggingRef = useRef(false);
  const [collapsed, setCollapsed] = useState(false);
  const theme = useEmotionTheme();
  const { instance, setTransform } = useControls();
  const [view, setView] = useState<ViewRect>();

  // Viewport indicator follows the live transform without re-rendering on
  // sub-pixel changes.
  const syncView = useCallback(
    ({
      state,
      instance: ctxInstance,
    }: {
      state: ReactZoomPanPinchState;
      instance: ReactZoomPanPinchContext;
    }) => {
      const wrapper = ctxInstance.wrapperComponent;
      if (!wrapper || !state.scale) return;
      const next: ViewRect = {
        x: -state.positionX / state.scale,
        y: -state.positionY / state.scale,
        width: wrapper.offsetWidth / state.scale,
        height: wrapper.offsetHeight / state.scale,
      };
      // Compare in screen pixels: 1 px in content units is 1 / state.scale.
      const epsilon = 1 / state.scale;
      setView((prev) =>
        prev &&
        Math.abs(prev.x - next.x) < epsilon &&
        Math.abs(prev.y - next.y) < epsilon &&
        Math.abs(prev.width - next.width) < epsilon &&
        Math.abs(prev.height - next.height) < epsilon
          ? prev
          : next
      );
    },
    []
  );
  useTransformInit(syncView);
  useTransformEffect(syncView);

  const projection = useMemo<Projection | undefined>(() => {
    const bounds = getNodesBounds(nodes);
    if (!bounds) return undefined;
    const graphW = Math.max(bounds.maxX - bounds.minX, 1);
    const graphH = Math.max(bounds.maxY - bounds.minY, 1);
    const k = Math.min(
      1,
      (MAP_WIDTH - 2 * MAP_PADDING) / graphW,
      (MAP_HEIGHT - 2 * MAP_PADDING) / graphH
    );
    const offsetX = (MAP_WIDTH - graphW * k) / 2 - bounds.minX * k;
    const offsetY = (MAP_HEIGHT - graphH * k) / 2 - bounds.minY * k;
    return {
      k,
      offsetX,
      offsetY,
      toContentX: (mapX) => (mapX - offsetX) / k,
      toContentY: (mapY) => (mapY - offsetY) / k,
    };
  }, [nodes]);

  const nodeRects = useMemo(() => {
    if (!projection) return [];
    const { k, offsetX, offsetY } = projection;
    return nodes.map((n) => ({
      id: n.id,
      x: (n.x - n.width / 2) * k + offsetX,
      y: (n.y - n.height / 2) * k + offsetY,
      width: Math.max(n.width * k, 2),
      height: Math.max(n.height * k, 3),
      accent: getNodeTypeAccent(
        theme,
        getTypeName(n.parserField.type.fieldType)
      ),
    }));
  }, [nodes, projection, theme]);

  const viewportRect = useMemo(() => {
    if (!view || !projection) return undefined;
    const { k, offsetX, offsetY } = projection;
    return {
      x: view.x * k + offsetX,
      y: view.y * k + offsetY,
      width: view.width * k,
      height: view.height * k,
    };
  }, [view, projection]);

  const navigateTo = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      const wrapper = instance.wrapperComponent;
      if (!svg || !wrapper || !projection) return;
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const mapX = ((clientX - rect.left) / rect.width) * MAP_WIDTH;
      const mapY = ((clientY - rect.top) / rect.height) * MAP_HEIGHT;
      const contentX = projection.toContentX(mapX);
      const contentY = projection.toContentY(mapY);
      const { scale } = instance.transformState;
      setTransform(
        wrapper.offsetWidth / 2 - contentX * scale,
        wrapper.offsetHeight / 2 - contentY * scale,
        scale,
        0
      );
    },
    [instance, projection, setTransform]
  );

  if (!projection) return null;

  return (
    <Container aria-label="Diagram minimap" title="Click or drag to navigate">
      <Header collapsed={collapsed}>
        <Label>Minimap</Label>
        <ToggleButton
          type="button"
          // Same DOM hook that dataIt("minimapToggle") emits; DataIds lives in
          // an out-of-scope file for this round.
          data-id="minimap-toggle"
          aria-label={collapsed ? "Expand minimap" : "Collapse minimap"}
          aria-expanded={!collapsed}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            setCollapsed((c) => !c);
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {collapsed ? "+" : "−"}
        </ToggleButton>
      </Header>
      {!collapsed && (
        <MapSvg
          ref={svgRef}
          width={MAP_WIDTH}
          height={MAP_HEIGHT}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => {
            e.stopPropagation();
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            navigateTo(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            e.stopPropagation();
            navigateTo(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            draggingRef.current = false;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
        >
          {nodeRects.map((r) => (
            <rect
              key={r.id}
              className="minimap-node"
              x={r.x}
              y={r.y}
              width={r.width}
              height={r.height}
              rx={1}
              fill={r.accent}
              fillOpacity={0.98}
              stroke={r.accent}
              strokeOpacity={0.95}
              strokeWidth={0.75}
            />
          ))}
          {viewportRect && (
            <rect
              className="minimap-viewport"
              x={viewportRect.x}
              y={viewportRect.y}
              width={Math.max(viewportRect.width, 2)}
              height={Math.max(viewportRect.height, 2)}
              rx={1}
            />
          )}
        </MapSvg>
      )}
    </Container>
  );
};

const Container = styled.div`
  position: absolute;
  right: ${({ theme }) => theme.space.lg};
  bottom: ${({ theme }) => theme.space.lg};
  z-index: ${({ theme }) => theme.zIndex.raised};
  border-radius: ${({ theme }) => theme.border.primary.radius};
  overflow: hidden;
  border: 1px solid ${({ theme }) => getNodeSurfaceTokens(theme).border};
  background-color: ${({ theme }) => getNodeSurfaceTokens(theme).card};
  box-shadow: ${({ theme }) => getNodeSurfaceTokens(theme).shadows.rest};
  user-select: none;
  touch-action: none;
`;

const Header = styled.div<{ collapsed?: boolean }>`
  display: flex;
  box-sizing: border-box;
  height: 32px;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space.sm};
  padding: ${({ theme }) => theme.space.xxs} ${({ theme }) => theme.space.xs};
  background-color: ${({ theme }) => getNodeSurfaceTokens(theme).header};
  border-bottom: ${({ collapsed, theme }) =>
    collapsed ? "none" : `1px solid ${getNodeSurfaceTokens(theme).border}`};
  color: ${({ theme }) => theme.text.default};
  font-family: ${({ theme }) => theme.fontFamilySans};
  font-size: 10px;
  cursor: default;
`;

const Label = styled.span`
  padding-left: ${({ theme }) => theme.space.xxs};
  letter-spacing: 0.4px;
`;

const ToggleButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  border: none;
  border-radius: ${({ theme }) => theme.border.primary.radius};
  background: transparent;
  color: ${({ theme }) => theme.text.default};
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  &:hover {
    color: ${({ theme }) => theme.text.active};
  }
`;

const MapSvg = styled.svg`
  display: block;
  width: ${MAP_WIDTH}px;
  height: ${MAP_HEIGHT}px;
  background-color: ${({ theme }) => getNodeSurfaceTokens(theme).canvas};
  cursor: crosshair;

  rect.minimap-viewport {
    fill: ${({ theme }) => getNodeTypeAccent(theme, "type")};
    fill-opacity: 0.14;
    stroke: ${({ theme }) => getNodeTypeAccent(theme, "type")};
    stroke-width: 1.5;
  }
`;

MinimapInner.displayName = "Minimap";

export const Minimap = React.memo(MinimapInner);
