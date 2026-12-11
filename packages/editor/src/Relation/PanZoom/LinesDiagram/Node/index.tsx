import { SelectedNodeId } from "@/state/containers/trees";
import { getTypeName, ParserField } from "graphql-js-tree";
import React, { useMemo, useRef } from "react";
import { transition } from "@/vars";
import styled from "@emotion/styled";
import { EditorTheme } from "@/gshared/theme/MainTheme";
import {
  Button,
  ChevronRightDouble,
  EagleEye,
  PenLine,
} from "@aexol-studio/styling-system";
import { ActiveType } from "@/Relation/PanZoom/LinesDiagram/Node/Field/ActiveType";
import { Field } from "@/Relation/PanZoom/LinesDiagram/Node/Field";
import { NumberNode } from "graphql-editor-worker";
import { DOMClassNames } from "@/shared/hooks/DOMClassNames";
import { useClickDetector } from "@/shared/hooks/useClickDetector";
import {
  PRINT_PREVIEW_RELATION_NODE_MAX_FIELDS,
  PRINT_PREVIEW_RELATION_NODE_MAX_WIDTH,
  RELATION_NODE_MAX_FIELDS,
  RELATION_NODE_MAX_WIDTH,
} from "@/Relation/shared/nodeLook";
import { dataIt } from "@/Models";
import { InteractiveButton } from "@/shared/components/Interactive";

type NodeTypes = keyof EditorTheme["colors"];

interface ContentProps {
  nodeType: NodeTypes;
  isLibrary?: boolean;
  readOnly?: boolean;
  width: number;
  printPreviewActive: boolean;
}

const Content = styled.div<ContentProps>`
  max-width: ${(p) =>
    p.printPreviewActive
      ? PRINT_PREVIEW_RELATION_NODE_MAX_WIDTH
      : RELATION_NODE_MAX_WIDTH}px;
  background-color: ${({ theme }) => `${theme.neutrals.L6}`};
  padding: ${({ theme }) => theme.space.md};
  position: relative;
  border-radius: ${(p) => p.theme.border.primary.radius};
  transition: 0.25s all ease-in-out;
  z-index: ${({ theme }) => theme.zIndex.base};
  flex: 1 0 auto;
  font-family: ${({ theme }) => theme.fontFamilySans};
  font-size: ${({ theme }) => theme.fontSize.body};
  max-width: 66vw;
  visibility: ${({ printPreviewActive }) =>
    printPreviewActive ? "visible" : "hidden"};
  cursor: pointer;
  border-width: 1px;
  border-style: ${({ isLibrary }) => (isLibrary ? "dashed" : "solid")};
  border-color: ${({ theme }) => `${theme.divider.main}88`};
  box-shadow: ${({ theme }) => theme.shadows.rest};
  &:hover {
    border-color: ${({ theme, nodeType }) =>
      theme.colors[nodeType] ? theme.colors[nodeType] : `${theme.accent.L1}00`};
    box-shadow: ${({ theme }) => theme.shadows.hover};
  }
  .graph-field {
    pointer-events: none;
  }
  &.inViewport {
    visibility: visible;
  }
  &.selection {
    // Softer de-emphasis while another node is selected: the context stays
    // legible instead of being dimmed to 0.3.
    opacity: ${({ printPreviewActive }) => (printPreviewActive ? "1" : "0.85")};
    &.active {
      opacity: 1;
      visibility: visible;
      cursor: auto;
      border-color: ${({ theme, nodeType }) =>
        theme.colors[nodeType]
          ? theme.colors[nodeType]
          : `${theme.divider.main}88`};
      // 2px selection ring (node type color, falling back to accent) plus
      // the strongest elevation of the rest/hover/selected recipe.
      box-shadow:
        0 0 0 2px
          ${({ theme, nodeType }) =>
            theme.colors[nodeType] ? theme.colors[nodeType] : theme.accent.L2},
        ${({ theme }) => theme.shadows.selected};
      .editNode {
        display: flex;
      }
      .graph-field {
        pointer-events: auto;
      }
      &.far {
        .graph-field {
          pointer-events: none;
        }
      }
    }
    &.related {
      visibility: visible;
      opacity: 1;
    }
  }
  .editNode {
    display: none;
  }
  &.far {
    width: ${(p) => p.width}px;
    border-width: 0;
    background-color: transparent;
    .graph-node-fields {
      opacity: 0;
      pointer-events: none;
    }
    .graph-node-title {
      transform: translate(-50%, -50%);
      flex-direction: column;
      padding: 1.5rem;
      font-size: ${({ theme }) => theme.fontSize.display};
      letter-spacing: 1px;
      top: 50%;
      left: 50%;
    }
    .editNode {
      scale: 2;
      transform: translate(0, -50%);
      font-size: ${({ theme }) => theme.fontSize.body};
    }
  }
`;

const NodeRelationFields = styled.div<
  Pick<ContentProps, "width" | "printPreviewActive">
>`
  width: calc(
    ${(p) =>
        Math.min(
          p.width,
          p.printPreviewActive
            ? PRINT_PREVIEW_RELATION_NODE_MAX_WIDTH
            : RELATION_NODE_MAX_WIDTH
        )}px -
      24px
  );
  transition: ${transition};
  position: relative;
  margin-top: 24px;
`;

const NodeTitle = styled.div`
  position: absolute;
  align-items: center;
  /* background-color: ${({ theme }) => `${theme.neutrals.L6}`}; */
  color: ${({ theme }) => theme.text.active};
  font-size: ${({ theme }) => theme.fontSize.body};
  font-weight: 500;
  padding: ${({ theme }) => theme.space.md};
  display: flex;
  left: 0;
  top: 0;
  right: 0;
`;
const NodeTitlePlaceholder = styled.div`
  align-items: center;
  font-size: ${({ theme }) => theme.fontSize.body};
  font-weight: 500;
  display: flex;
  pointer-events: none;
  visibility: hidden;
  height: 0;
`;
const EditNodeContainer = styled.div`
  position: absolute;
  right: 0;
  display: flex;
  gap: 0.25rem;
  top: 0;
  transform: translateY(calc(-100% - 0.5rem));
`;
const SmallClickableButton = styled(Button)`
  font-size: ${({ theme }) => theme.fontSize.body};
  text-transform: none;
  padding: 0.25rem 0.5rem;

  & > svg {
    width: 16px;
    height: 16px;
  }
`;

const NameInRelation = styled.span`
  margin-right: 5px;
  color: ${({ theme }) => theme.text.active};
  padding: 0;
  font-family: ${({ theme }) => theme.fontFamilySans};
`;

const EditToSeeWhole = styled(InteractiveButton)`
  padding: 1rem;
  position: absolute;
  z-index: ${({ theme }) => theme.zIndex.top};
  color: ${(p) => p.theme.text.default};
  margin: ${({ theme }) => theme.space.lg} -${({ theme }) => theme.space.md};
  background: ${(p) => p.theme.neutrals.L5};
  width: calc(100% + 26px);
  border-bottom-left-radius: ${(p) => p.theme.border.primary.radius};
  border-bottom-right-radius: ${(p) => p.theme.border.primary.radius};
  display: flex;
  align-items: center;
  justify-content: center;
  transition: ${transition};
  :hover {
    background: ${(p) => p.theme.neutrals.L4};
    color: ${(p) => p.theme.text.active};
  }
`;

interface NodeProps {
  numberNode: NumberNode;
  isLibrary?: boolean;
  isReadOnly?: boolean;
  optimized?: boolean;
  // Everything the node needs from the trees/relations containers is passed
  // in as (reference-stable) props instead of read from context. Reading it
  // from context forced EVERY canvas node to re-render whenever ANY state in
  // those containers changed (tree edit, selection change, theme change).
  // With stable props + React.memo, a selection change only re-renders the
  // nodes whose own props actually changed.
  focusMode?: string;
  printPreviewActive: boolean;
  setEditMode: (id: string) => void;
  setSelectedNodeId: (v: SelectedNodeId) => void;
  focusNode: (n: ParserField) => void;
  exitFocus: () => void;
  parentTypes: Record<string, string>;
  setSelectedNodeIdThatWillBeAdded: (v: SelectedNodeId) => void;
  getParentOfField: (f: ParserField) => ParserField | undefined;
  setTypeRelatedNodesToFocusedNode: (n: ParserField) => void;
  filteredFocusedNodes?: ParserField[];
  filteredTypeRelatedToFocusedNode: ParserField[];
}

const NodeInner = (props: NodeProps) => {
  const {
    numberNode,
    isLibrary,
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
  } = props;
  const { parserField: field } = numberNode;
  const { isClick, mouseDown } = useClickDetector();
  const nodeRef = useRef<HTMLDivElement>(null);
  // Extracted from the dep arrays (static checkability). Tree nodes can be
  // mutated in place, so the serialized content — not just the object
  // identity — must invalidate these memos; `field` is listed alongside it.
  const fieldJson = JSON.stringify(field);

  const isFieldFocused = useMemo(() => {
    return focusMode === field.id;
  }, [field, focusMode]);

  const RelationFields = useMemo(
    () => {
      const maxFields = printPreviewActive
        ? PRINT_PREVIEW_RELATION_NODE_MAX_FIELDS
        : RELATION_NODE_MAX_FIELDS;
      return (
        <NodeRelationFields
          printPreviewActive={printPreviewActive}
          width={numberNode.width}
          className={`${DOMClassNames.nodeFields}`}
        >
          {field.args.slice(0, maxFields).map((a) => (
            <Field
              key={a.id}
              node={a}
              parentTypes={parentTypes}
              setSelectedNodeId={setSelectedNodeId}
              setSelectedNodeIdThatWillBeAdded={
                setSelectedNodeIdThatWillBeAdded
              }
              getParentOfField={getParentOfField}
              focusMode={focusMode}
              printPreviewActive={printPreviewActive}
              setTypeRelatedNodesToFocusedNode={
                setTypeRelatedNodesToFocusedNode
              }
              filteredFocusedNodes={filteredFocusedNodes}
              filteredTypeRelatedToFocusedNode={
                filteredTypeRelatedToFocusedNode
              }
            />
          ))}
          {field.args.length > maxFields && (
            <EditToSeeWhole
              onClick={(e) => {
                e.stopPropagation();
                setSelectedNodeId({
                  value: {
                    id: field.id,
                    name: field.name,
                  },
                  source: "relation",
                });
                setEditMode(field.id);
              }}
            >
              <span>
                Open to see {field.args.length - maxFields} more fields
              </span>
              <ChevronRightDouble />
            </EditToSeeWhole>
          )}
        </NodeRelationFields>
      );
    },
    // reason: fieldJson (serialized content) is kept NEXT TO `field` on
    // purpose — tree nodes are mutated in place (description/args/directive
    // edits), so identity alone would miss content changes. The linter
    // treats the JSON.stringify-derived dep as redundant; it is not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      field,
      fieldJson,
      numberNode.width,
      printPreviewActive,
      parentTypes,
      setSelectedNodeId,
      setSelectedNodeIdThatWillBeAdded,
      getParentOfField,
      focusMode,
      setTypeRelatedNodesToFocusedNode,
      filteredFocusedNodes,
      filteredTypeRelatedToFocusedNode,
      setEditMode,
    ]
  );

  const NodeContent = useMemo(
    () => (
      <>
        <NodeTitlePlaceholder>
          <NameInRelation>{field.name}</NameInRelation>
          <ActiveType type={field.type} />
        </NodeTitlePlaceholder>
        <NodeTitle className={`${DOMClassNames.nodeTitle}`}>
          <NameInRelation>{field.name}</NameInRelation>
          <ActiveType type={field.type} />
          {!printPreviewActive && (
            <EditNodeContainer className="editNode">
              <SmallClickableButton
                variant="neutral"
                {...dataIt("nodeFocus")}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isFieldFocused) {
                    exitFocus();
                  } else {
                    focusNode(field);
                  }
                }}
              >
                <span>{isFieldFocused ? "Unfocus" : "Focus"}</span>
                <EagleEye width={16} height={16} />
              </SmallClickableButton>
              <SmallClickableButton
                variant="neutral"
                {...dataIt("nodeEditExpand")}
                onClick={(e) => {
                  e.stopPropagation();
                  setEditMode(field.id);
                }}
              >
                <span>{isReadOnly ? "Expand" : "Edit"}</span>
                {isReadOnly ? (
                  <ChevronRightDouble width={16} height={16} />
                ) : (
                  <PenLine width={16} height={16} />
                )}
              </SmallClickableButton>
            </EditNodeContainer>
          )}
        </NodeTitle>
      </>
    ),
    // reason: see RelationFields above — content-based invalidation is
    // deliberate for in-place tree-node mutations.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      field,
      fieldJson,
      printPreviewActive,
      isFieldFocused,
      isReadOnly,
      focusNode,
      exitFocus,
      setEditMode,
    ]
  );

  return (
    <Content
      {...dataIt("graphNode")}
      width={numberNode.width}
      className={`${DOMClassNames.node} inViewport`}
      id={`node-${field.id}`}
      ref={nodeRef}
      isLibrary={isLibrary}
      nodeType={getTypeName(field.type.fieldType) as NodeTypes}
      onMouseDown={mouseDown}
      onClick={(e) => {
        if (!isClick(e)) {
          return;
        }
        e.stopPropagation();
        if (nodeRef.current?.classList.contains("active")) return;
        setSelectedNodeId({
          value: {
            id: field.id,
            name: field.name,
          },
          source: "relation",
        });
      }}
      printPreviewActive={printPreviewActive}
    >
      {NodeContent}
      {RelationFields}
    </Content>
  );
};

NodeInner.displayName = "Node";

export const Node = React.memo(NodeInner);
