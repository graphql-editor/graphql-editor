import { DOMClassNames, DOMEvents } from "@/shared/hooks/DOMClassNames";
import { useClickDetector } from "@/shared/hooks/useClickDetector";
import { transition } from "@/vars";
import styled from "@emotion/styled";
import { FieldType, Options } from "graphql-js-tree";
import React, { useMemo } from "react";
import { useTheme as useEmotionTheme } from "@emotion/react";
import { isLightTheme } from "@/gshared/theme/MainTheme";
import { RELATION_EDGE, RELATION_EDGE_OPACITY } from "./constants";

interface Point {
  x: number;
  y: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const finite = (value: number | undefined, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

// One decimal keeps SVG path data compact across hundreds of edges while
// staying well below a pixel of rounding error.
const coord = (value: number) => Math.round(value * 10) / 10;

/**
 * Smooth, horizontal-tangent edge geometry in source (f) -> target (t) order,
 * so `orient="auto"` arrowheads always point into the target port.
 *
 * Forward edges use a single cubic S-curve with horizontal control handles
 * scaled by the horizontal span (and bezierWeight), eliminating the midpoint
 * kink of the two-quadratic chain so edges flow between field rows.
 *
 * Back edges leave the source port leftward and enter the target port from
 * the right via two C1-continuous cubics that arc vertically outward through
 * the gap between cards rather than cutting through card bodies.
 */
const buildEdgePath = (f: Point, t: Point, from: Point, to: Point): string => {
  const sx = finite(f.x, from.x);
  const sy = finite(f.y, from.y);
  const tx = finite(t.x, to.x);
  const ty = finite(t.y, to.y);

  const dx = tx - sx;
  const dy = ty - sy;
  const maxBezier = 600.0;
  const bezierWeight = clamp((maxBezier - Math.abs(dy)) / maxBezier, 0, 0.9);

  if (dx >= 0) {
    // Control-handle length is proportional to the horizontal span, clamped
    // to <= span so x stays monotonic (no S-curve self-overlap).
    const span = dx;
    const handle = Math.min(
      span,
      clamp(span * (0.35 + 0.15 * bezierWeight), 24, 240)
    );
    return `M ${coord(sx)} ${coord(sy)} C ${coord(sx + handle)} ${coord(sy)}, ${coord(tx - handle)} ${coord(ty)}, ${coord(tx)} ${coord(ty)}`;
  }

  const span = -dx;
  // Each segment's outer handle stays within its half of the gap.
  const handle = Math.min(span / 2, clamp(span * 0.35, 24, 120));
  const apexHandle = handle * 0.6;
  const apexX = (sx + tx) / 2;
  const avgY = (sy + ty) / 2;
  const above = avgY <= (from.y + to.y) / 2;
  const nodeExtent = above ? Math.min(from.y, to.y) : Math.max(from.y, to.y);
  const excursion = clamp(
    Math.abs(nodeExtent - avgY) + RELATION_EDGE.backEdgeClearance,
    RELATION_EDGE.backEdgeClearance,
    280
  );
  const apexY = avgY + (above ? -excursion : excursion);

  return `M ${coord(sx)} ${coord(sy)} C ${coord(sx - handle)} ${coord(sy)}, ${coord(apexX + apexHandle)} ${coord(apexY)}, ${coord(apexX)} ${coord(apexY)} C ${coord(apexX - apexHandle)} ${coord(apexY)}, ${coord(tx + handle)} ${coord(ty)}, ${coord(tx)} ${coord(ty)}`;
};

export const Draw = React.memo(
  ({
    from,
    to,
    fromPort,
    toPort,
    color,
    relationType,
    isPrintPreviewActive,
    optimized,
    strokeDasharray,
    markerEnd,
    layer,
    relationKey,
  }: {
    from?: { x: number; y: number; id: string };
    to?: { x: number; y: number; id: string };
    fromPort?: Point;
    toPort?: Point;
    color: string;
    relationType: FieldType;
    isPrintPreviewActive: boolean;
    optimized?: boolean;
    // Subtle dash pattern per relation kind, so kind is readable without
    // relying on hue alone (stroke width and colors are unchanged).
    strokeDasharray?: string;
    markerEnd?: string;
    layer: "decorative" | "hit";
    relationKey: string;
  }) => {
    const stroke = color;
    const theme = useEmotionTheme();
    const portRingColor = isLightTheme(theme)
      ? RELATION_EDGE.portRingColor.light
      : RELATION_EDGE.portRingColor.dark;
    const { isClick, mouseDown } = useClickDetector();
    const fac = useMemo(() => {
      if (
        relationType.type === Options.name &&
        relationType.name === "refInterface"
      ) {
        return 1;
      }
      if (relationType.type === Options.required) {
        return 2;
      }
      return 1;
    }, [relationType]);

    if (from && to) {
      const origin = {
        x: finite(from.x, 0),
        y: finite(from.y, 0),
      };
      const target = {
        x: finite(to.x, 0),
        y: finite(to.y, 0),
      };
      const f = {
        x: finite(fromPort?.x, origin.x),
        y: finite(fromPort?.y, origin.y),
      };
      const t = {
        x: finite(toPort?.x, target.x),
        y: finite(toPort?.y, target.y),
      };
      const PathComponent = optimized ? OptimizedPathG : PathG;
      const pathD = buildEdgePath(f, t, origin, target);
      const strokeWidth =
        fac === 2
          ? RELATION_EDGE.requiredStrokeWidth
          : RELATION_EDGE.strokeWidth;

      const groupClassName = `${DOMClassNames.nodeConnection} ${DOMClassNames.nodeInViewport}`;
      const groupProps = {
        "data-from": from.id,
        "data-to": to.id,
        "data-relation-key": relationKey,
        className: groupClassName,
      };
      const decorativeSelector = `[${RELATION_EDGE.decorativeLayerAttribute}] [${RELATION_EDGE.relationKeyAttribute}="${relationKey}"]`;

      if (layer === "hit") {
        return (
          <HitG {...groupProps} isPrintPreviewActive={isPrintPreviewActive}>
            <path
              className={RELATION_EDGE.hitClass}
              d={pathD}
              fill="none"
              stroke="transparent"
              strokeWidth={RELATION_EDGE.hitStrokeWidth}
              onMouseDown={mouseDown}
              onMouseEnter={(e) => {
                const root = e.currentTarget.ownerSVGElement?.parentElement;
                root
                  ?.querySelector(decorativeSelector)
                  ?.classList.add(RELATION_EDGE.hoverClass);
              }}
              onMouseLeave={(e) => {
                const root = e.currentTarget.ownerSVGElement?.parentElement;
                root
                  ?.querySelector(decorativeSelector)
                  ?.classList.remove(RELATION_EDGE.hoverClass);
              }}
              onClick={(e) => {
                if (!isClick(e)) return;
                e.stopPropagation();
                DOMEvents.selectNode.trigger(to.id);
              }}
            />
          </HitG>
        );
      }

      return (
        <PathComponent
          {...groupProps}
          isPrintPreviewActive={isPrintPreviewActive}
          $strokeWidth={strokeWidth}
        >
          <path
            className={RELATION_EDGE.pathClass}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={strokeDasharray}
            markerEnd={markerEnd}
            fill="none"
            d={pathD}
          />
          <circle
            className={RELATION_EDGE.portClass}
            cx={f.x}
            cy={f.y}
            r={RELATION_EDGE.portRadius}
            fill={stroke}
            stroke={portRingColor}
            strokeWidth={RELATION_EDGE.portRingWidth}
          />
          <circle
            className={RELATION_EDGE.portClass}
            cx={t.x}
            cy={t.y}
            r={RELATION_EDGE.portRadius}
            fill={stroke}
            stroke={portRingColor}
            strokeWidth={RELATION_EDGE.portRingWidth}
          />
        </PathComponent>
      );
    }
    return <></>;
  }
);

interface PathGProps {
  isPrintPreviewActive: boolean;
  $strokeWidth: number;
}

const edgeAppearanceStyles = ({
  $strokeWidth,
  isPrintPreviewActive,
}: PathGProps) => `
  .${RELATION_EDGE.pathClass} {
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-opacity: ${isPrintPreviewActive ? 1 : RELATION_EDGE.restOpacity};
    transition: stroke-opacity 0.18s ease-in-out, stroke-width 0.18s ease-in-out;
  }
  .${RELATION_EDGE.portClass} {
    opacity: ${isPrintPreviewActive ? 1 : RELATION_EDGE.portOpacity};
  }
  &.${DOMClassNames.nodeInViewport}.${RELATION_EDGE.hoverClass} .${RELATION_EDGE.pathClass} {
    stroke-width: ${$strokeWidth + RELATION_EDGE.hoverStrokeWidthIncrease}px;
    stroke-opacity: 1;
    filter: brightness(1.35);
  }
  &.${DOMClassNames.nodeInViewport}.${RELATION_EDGE.hoverClass} .${RELATION_EDGE.portClass} {
    opacity: 1;
    filter: brightness(1.35);
  }
  &.${DOMClassNames.nodeSelection}.${DOMClassNames.active} .${RELATION_EDGE.pathClass} {
    stroke-opacity: 1;
  }
  &.${DOMClassNames.nodeSelection}.${DOMClassNames.active} .${RELATION_EDGE.portClass} {
    opacity: 1;
  }
`;

const edgeHitStyles = ({
  isPrintPreviewActive,
}: Pick<PathGProps, "isPrintPreviewActive">) => `
  .${RELATION_EDGE.hitClass} {
    pointer-events: none;
    cursor: pointer;
  }
  &.${DOMClassNames.nodeInViewport} .${RELATION_EDGE.hitClass} {
    pointer-events: stroke;
  }
  ${
    isPrintPreviewActive
      ? ""
      : `&.${DOMClassNames.nodeInViewport}.${DOMClassNames.nodeSelection}:not(.${DOMClassNames.active}) .${RELATION_EDGE.hitClass} {
    pointer-events: none;
  }`
  }
`;

const PathG = styled.g<PathGProps>`
  opacity: ${({ isPrintPreviewActive }) => (isPrintPreviewActive ? 1 : 0)};
  transition: ${transition};
  &.inViewport {
    opacity: 1;
    &.compact {
      opacity: ${RELATION_EDGE_OPACITY.compact};
    }
    &.far {
      opacity: ${RELATION_EDGE_OPACITY.far};
    }
    &.selection {
      opacity: ${({ isPrintPreviewActive }) => (isPrintPreviewActive ? 1 : 0)};
    }
  }
  &.selection {
    &.${DOMClassNames.active} {
      opacity: 1;
    }
  }
  &.compact .${RELATION_EDGE.portClass}, &.far .${RELATION_EDGE.portClass} {
    display: none;
  }
  ${({ $strokeWidth, isPrintPreviewActive }) =>
    edgeAppearanceStyles({ $strokeWidth, isPrintPreviewActive })}
`;

const OptimizedPathG = styled.g<PathGProps>`
  visibility: ${({ isPrintPreviewActive }) =>
    isPrintPreviewActive ? "visible" : "hidden"};
  opacity: 1;
  transition: ${transition};
  &.inViewport {
    visibility: visible;
    &.compact {
      opacity: ${RELATION_EDGE_OPACITY.compact};
    }
    &.far {
      opacity: ${RELATION_EDGE_OPACITY.far};
    }
    &.selection {
      visibility: ${({ isPrintPreviewActive }) =>
        isPrintPreviewActive ? "visible" : "hidden"};
      opacity: ${({ isPrintPreviewActive }) => (isPrintPreviewActive ? 1 : 0)};
    }
  }
  &.selection {
    &.${DOMClassNames.active} {
      visibility: visible;
      opacity: 1;
    }
  }
  &.compact .${RELATION_EDGE.portClass}, &.far .${RELATION_EDGE.portClass} {
    display: none;
  }
  ${({ $strokeWidth, isPrintPreviewActive }) =>
    edgeAppearanceStyles({ $strokeWidth, isPrintPreviewActive })}
`;

const HitG = styled.g<Pick<PathGProps, "isPrintPreviewActive">>`
  ${({ isPrintPreviewActive }) => edgeHitStyles({ isPrintPreviewActive })}
`;
