import { Draw } from "./Draw";
import { getTypeName, Options, ParserField } from "graphql-js-tree";
import React, { useId, useMemo } from "react";
import { useTheme } from "@/state/containers";
import styled from "@emotion/styled";
import { NumberNode, RelativeNumberConnection } from "graphql-editor-worker";
import { RELATION_EDGE, relationKey, relationMarkerId } from "./constants";
import { getNodeTypeAccent } from "@/gshared/theme/MainTheme";

const svgContainerStyles = `
  width: 100%;
  height: 100%;
  position: absolute;
  transform: translatez(0);
  margin: -20px;
  overflow: visible;
`;

const RelationsContainer = styled.svg`
  ${svgContainerStyles}
  // Above NodePane (z-index.base = 1) so port dots and arrowheads are not
  // hidden behind node cards. Purely decorative: no element here may receive
  // pointer events (hits live in the separate HitRelationsContainer below).
  z-index: ${({ theme }) => theme.zIndex.raised};
  pointer-events: none;
  & * {
    pointer-events: none;
  }
  stroke: ${({ theme }) => theme.neutrals.L5};
  fill: transparent;
  stroke-width: ${RELATION_EDGE.strokeWidth}px;
  stroke-linecap: round;
  stroke-linejoin: round;
`;

const HitRelationsContainer = styled.svg`
  ${svgContainerStyles}
  // Below NodePane (z-index.base = 1) so any card (or its buttons) sitting
  // over an edge wins the click; hit paths remain clickable on exposed
  // segments between cards.
  z-index: 0;
  pointer-events: none;
`;

export interface RelationPath {
  field: NumberNode;
  index: number;
  connectingField: ParserField;
}
interface LinesProps {
  relations: RelativeNumberConnection[] | undefined;
  isPrintPreviewActive: boolean;
}

const resolveRelationColor = (
  r: RelativeNumberConnection,
  theme: ReturnType<typeof useTheme>["theme"]
) => {
  const relationType = r.target?.parserField.type.fieldType || {
    type: Options.name,
    name: "",
  };
  // Use the same luminance-aware palette as node accents so edges match their
  // cards in both dark and light themes (custom names are hashed deterministically).
  return getNodeTypeAccent(
    theme,
    r.connectionType || getTypeName(relationType)
  );
};

export const Lines: React.FC<LinesProps> = ({
  relations,
  isPrintPreviewActive,
}) => {
  const { theme } = useTheme();
  const markerNamespace = useId();
  const relationCount = relations?.length || 0;
  const optimized = relationCount > 200;
  const markerIdForColor = (color: string) =>
    relationMarkerId(color, markerNamespace);
  // One marker per distinct color (typically <= 8), shared by all edges of
  // that color rather than defined inside each edge. Namespacing by instance
  // avoids duplicate ids when focus mode mounts two Lines SVGs at once.
  // userSpaceOnUse keeps the arrow size stable on hover; with viewBox 0..10
  // scaled to 7 user units (0.7x), refX=13.1 places the arrow tip
  // (9 - 13.1) * 0.7 ≈ -2.9 user units before the path endpoint, so it meets
  // the target port's outer rim (r=2.4 + 0.5px ring) without covering the dot.
  const markerColors = useMemo(() => {
    const colors = new Set<string>();
    relations?.forEach((r) => colors.add(resolveRelationColor(r, theme)));
    return Array.from(colors);
  }, [relations, theme]);
  const renderEdges = (layer: "decorative" | "hit") =>
    relations?.map((r, index) => {
      const color = resolveRelationColor(r, theme);
      return (
        <Draw
          optimized={optimized}
          layer={layer}
          relationKey={relationKey(index, markerNamespace)}
          relationType={
            r.target?.parserField.type.fieldType || {
              type: Options.name,
              name: "",
            }
          }
          color={color}
          markerEnd={`url(#${markerIdForColor(color)})`}
          strokeDasharray={
            r.connectionType === "interface"
              ? "6 4"
              : r.connectionType === "extend"
                ? "2 4"
                : undefined
          }
          key={`${layer}-${index}-${r.source?.parserField.name}-${r.target?.parserField.name}`}
          from={r.source}
          to={r.target}
          fromPort={r.sourcePort}
          toPort={r.targetPort}
          isPrintPreviewActive={isPrintPreviewActive}
        />
      );
    });
  return (
    <>
      <RelationsContainer
        {...{ [RELATION_EDGE.decorativeLayerAttribute]: "true" }}
      >
        {markerColors.length > 0 && (
          <defs>
            {markerColors.map((color) => {
              const id = markerIdForColor(color);
              return (
                <marker
                  key={id}
                  id={id}
                  viewBox="0 0 10 10"
                  refX="13.1"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  markerUnits="userSpaceOnUse"
                  orient="auto"
                >
                  <path d="M 0 2 L 9 5 L 0 8 z" fill={color} stroke="none" />
                </marker>
              );
            })}
          </defs>
        )}
        {renderEdges("decorative")}
      </RelationsContainer>
      <HitRelationsContainer>{renderEdges("hit")}</HitRelationsContainer>
    </>
  );
};
