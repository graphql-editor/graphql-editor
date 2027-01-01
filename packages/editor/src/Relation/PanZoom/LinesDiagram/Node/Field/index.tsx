import React from "react";
import { SelectedNodeId } from "@/state/containers/trees";
import { FieldProps as GrafFieldProps } from "@/Graf/Node/models";
import styled from "@emotion/styled";
import { ParserField, TypeSystemDefinition } from "graphql-js-tree";
import { compileTypeOptions } from "@/GraphQL/Compile";
import {
  RELATION_CONSTANTS,
  PRINT_PREVIEW_FIELD_HEIGHT,
} from "@/Relation/PanZoom/LinesDiagram/Lines/constants";
import { ActiveFieldName } from "@/Relation/PanZoom/LinesDiagram/Node/Field/ActiveFieldName";
import { ActiveType } from "@/Relation/PanZoom/LinesDiagram/Node/Field/ActiveType";
import { DOMClassNames } from "@/shared/hooks/DOMClassNames";
import { getNodeSurfaceTokens } from "@/gshared/theme/MainTheme";
import { Link } from "@aexol-studio/styling-system";
import { InteractiveButton } from "@/shared/components/Interactive";

const Main = styled(InteractiveButton)<{ printPreviewActive: boolean }>`
  position: relative;
  display: flex;
  gap: ${({ theme }) => theme.space.xs};
  align-items: center;
  height: ${({ printPreviewActive }) =>
    printPreviewActive
      ? PRINT_PREVIEW_FIELD_HEIGHT
      : RELATION_CONSTANTS.FIELD_HEIGHT}px;
  padding: 0 ${({ theme }) => theme.space.md};
  color: ${({ theme }) => theme.text.default};
  margin: ${({ printPreviewActive }) => (printPreviewActive ? "5px 0" : "0")};
  width: 100%;
  min-width: 0;
  transition: background-color 0.25s ease-in-out;
  &:hover {
    background-color: var(
      --node-header,
      ${({ theme }) => getNodeSurfaceTokens(theme).header}
    );
  }
`;

type FieldProps = Pick<GrafFieldProps, "node"> & {
  showArgs?: boolean;
  // All of these were previously read from the trees/relations/relationNodes
  // containers via context. Reading them from context forced EVERY Field to
  // re-render whenever ANY container state changed (including selection).
  // They are now passed as (reference-stable) props so React.memo can bail
  // out when nothing this Field depends on has changed.
  parentTypes: Record<string, string>;
  setSelectedNodeId: (v: SelectedNodeId) => void;
  setSelectedNodeIdThatWillBeAdded: (v: SelectedNodeId) => void;
  getParentOfField: (f: ParserField) => ParserField | undefined;
  focusMode?: string;
  printPreviewActive: boolean;
  setTypeRelatedNodesToFocusedNode: (n: ParserField) => void;
  filteredFocusedNodes?: ParserField[];
  filteredTypeRelatedToFocusedNode: ParserField[];
};

const FieldInner = (props: FieldProps) => {
  const {
    node,
    parentTypes,
    setSelectedNodeId,
    setSelectedNodeIdThatWillBeAdded,
    getParentOfField,
    focusMode,
    printPreviewActive,
    setTypeRelatedNodesToFocusedNode,
    filteredFocusedNodes,
    filteredTypeRelatedToFocusedNode,
  } = props;
  const nodeClick = (n: ParserField) => {
    const parent = getParentOfField(n);
    if (parent) {
      const isFocus = !!(focusMode && filteredFocusedNodes);
      if (isFocus) {
        setTypeRelatedNodesToFocusedNode(parent);
        if (
          !filteredFocusedNodes
            .concat(filteredTypeRelatedToFocusedNode)
            .find((ffn) => ffn.id === parent.id)
        ) {
          setSelectedNodeIdThatWillBeAdded({
            source: "relation",
            value: {
              id: parent.id,
              name: parent.name,
            },
          });
          return;
        }
      }
      setSelectedNodeId({
        source: "relation",
        value: {
          id: parent.id,
          name: parent.name,
        },
      });
    }
  };
  // Native title keeps the memoized field row lightweight (no Tooltip state,
  // framer-motion wrapper or extra DOM elements that could shift node
  // geometry and SVG edge anchors).
  const argsLabel = node.args?.length
    ? `(${node.args
        .map((a) => `${a.name}: ${compileTypeOptions({ type: a.type })}`)
        .join(", ")})`
    : "";
  const description = node.description?.trim();
  const fieldTooltip = [
    `${node.name}${argsLabel}: ${compileTypeOptions({ type: node.type })}`,
    description,
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <Main
      className={DOMClassNames.nodeField}
      title={fieldTooltip}
      onClick={(e) => {
        e.stopPropagation();
        nodeClick(node);
      }}
      printPreviewActive={printPreviewActive}
    >
      <ActiveFieldName
        name={
          node.data.type !== TypeSystemDefinition.UnionMemberDefinition
            ? node.name
            : ""
        }
        args={node.args}
        parentTypes={parentTypes}
        onClick={(n) => {
          nodeClick(n);
        }}
        printPreviewActive={printPreviewActive}
      />
      <ActiveType
        type={node.type}
        parentTypes={parentTypes}
        onClick={() => nodeClick(node)}
      />
      {node.fromLibrary && <Link />}
    </Main>
  );
};

FieldInner.displayName = "Field";

export const Field = React.memo(FieldInner);
