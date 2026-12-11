import React from "react";
import { SelectedNodeId } from "@/state/containers/trees";
import { FieldProps as GrafFieldProps } from "@/Graf/Node/models";
import styled from "@emotion/styled";
import { ParserField, TypeSystemDefinition } from "graphql-js-tree";
import {
  RELATION_CONSTANTS,
  PRINT_PREVIEW_FIELD_HEIGHT,
} from "@/Relation/PanZoom/LinesDiagram/Lines/constants";
import { ActiveFieldName } from "@/Relation/PanZoom/LinesDiagram/Node/Field/ActiveFieldName";
import { ActiveType } from "@/Relation/PanZoom/LinesDiagram/Node/Field/ActiveType";
import { DOMClassNames } from "@/shared/hooks/DOMClassNames";
import { Link } from "@aexol-studio/styling-system";
import { InteractiveButton } from "@/shared/components/Interactive";

const Main = styled(InteractiveButton)<{ printPreviewActive: boolean }>`
  position: relative;
  display: flex;
  gap: 0.5rem;
  align-items: center;
  height: ${({ printPreviewActive }) =>
    printPreviewActive
      ? PRINT_PREVIEW_FIELD_HEIGHT
      : RELATION_CONSTANTS.FIELD_HEIGHT}px;
  padding: 0 12px;
  color: ${({ theme }) => theme.text.disabled};
  margin: ${({ printPreviewActive }) =>
    printPreviewActive ? "5px -12px" : "0 -12px"};
  width: calc(100% + 24px);
  transition: background-color 0.25s ease-in-out;
  &:hover {
    background-color: ${({ theme }) => theme.neutrals.L5};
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
  return (
    <Main
      className={DOMClassNames.nodeField}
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
