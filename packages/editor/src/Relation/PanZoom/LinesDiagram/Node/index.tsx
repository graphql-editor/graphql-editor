import { SelectedNodeId } from "@/state/containers/trees";
import {
  getTypeName,
  Instances,
  ParserField,
  TypeDefinition,
  TypeDefinitionDisplayStrings,
  TypeExtension,
  TypeSystemDefinition,
  TypeSystemExtension,
  ValueDefinition,
} from "graphql-js-tree";
import React, { useCallback, useMemo, useRef } from "react";
import { transition } from "@/vars";
import styled from "@emotion/styled";
import { getNodeSurfaceTokens, nodeSurface } from "@/gshared/theme/MainTheme";
import {
  AtSign,
  BracketCurly,
  BracketsCurly,
  Button,
  ChevronRightDouble,
  CodeBranch,
  EagleEye,
  ListUlAlt,
  ObjectsColumn,
  PenLine,
  Tag,
  Tags,
  Tooltip,
} from "@aexol-studio/styling-system";
import { RELATION_CONSTANTS } from "@/Relation/PanZoom/LinesDiagram/Lines/constants";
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
import {
  InteractiveButton,
  useButtonA11y,
} from "@/shared/components/Interactive";

/** Semantic GraphQL kind of a canvas node, from its real definition kind. */
type NodeKind =
  | "type"
  | "union"
  | "input"
  | "scalar"
  | "interface"
  | "enum"
  | "directive"
  | "extend"
  | "definition";

const NODE_KIND_BY_DATA_TYPE: Record<string, NodeKind> = {
  [TypeDefinition.ObjectTypeDefinition]: "type",
  [TypeDefinition.InputObjectTypeDefinition]: "input",
  [TypeDefinition.ScalarTypeDefinition]: "scalar",
  [TypeDefinition.EnumTypeDefinition]: "enum",
  [TypeDefinition.InterfaceTypeDefinition]: "interface",
  [TypeDefinition.UnionTypeDefinition]: "union",
  [TypeSystemDefinition.DirectiveDefinition]: "directive",
  [Instances.Directive]: "directive",
  [TypeDefinitionDisplayStrings.type]: "type",
  [TypeDefinitionDisplayStrings.input]: "input",
  [TypeDefinitionDisplayStrings.scalar]: "scalar",
  [TypeDefinitionDisplayStrings.enum]: "enum",
  [TypeDefinitionDisplayStrings.interface]: "interface",
  [TypeDefinitionDisplayStrings.union]: "union",
  [TypeDefinitionDisplayStrings.directive]: "directive",
  [TypeExtension.ObjectTypeExtension]: "extend",
  [TypeExtension.InputObjectTypeExtension]: "extend",
  [TypeExtension.ScalarTypeExtension]: "extend",
  [TypeExtension.EnumTypeExtension]: "extend",
  [TypeExtension.InterfaceTypeExtension]: "extend",
  [TypeExtension.UnionTypeExtension]: "extend",
  [TypeSystemExtension.TypeExtension]: "extend",
  [TypeSystemExtension.SchemaExtension]: "extend",
  [TypeSystemDefinition.SchemaDefinition]: "definition",
  [TypeSystemDefinition.FieldDefinition]: "definition",
  [TypeSystemDefinition.UnionMemberDefinition]: "definition",
  [ValueDefinition.InputValueDefinition]: "definition",
  [ValueDefinition.EnumValueDefinition]: "definition",
  [Instances.Argument]: "definition",
  [Instances.Implement]: "definition",
};

const getNodeKind = (dataType?: string): NodeKind =>
  dataType &&
  Object.prototype.hasOwnProperty.call(NODE_KIND_BY_DATA_TYPE, dataType)
    ? NODE_KIND_BY_DATA_TYPE[dataType]
    : "definition";

const NODE_KIND_ICONS: Record<
  NodeKind,
  React.ComponentType<React.SVGProps<SVGSVGElement>>
> = {
  type: BracketCurly,
  union: ObjectsColumn,
  input: Tags,
  scalar: Tag,
  interface: BracketsCurly,
  enum: ListUlAlt,
  directive: AtSign,
  extend: CodeBranch,
  definition: BracketCurly,
};

/** Functional, color-coded kind label replacing the decorative header stripe. */
const NODE_KIND_LABELS: Record<NodeKind, string> = {
  type: "TYPE",
  union: "UNION",
  input: "INPUT",
  scalar: "SCALAR",
  interface: "INTERFACE",
  enum: "ENUM",
  directive: "DIRECTIVE",
  extend: "EXTEND",
  definition: "NODE",
};

interface ContentProps {
  nodeType: string;
  isLibrary?: boolean;
  readOnly?: boolean;
  width: number;
  printPreviewActive: boolean;
}

const Content = styled.div<ContentProps>`
  max-width: min(
    66vw,
    ${(p) =>
      p.printPreviewActive
        ? PRINT_PREVIEW_RELATION_NODE_MAX_WIDTH
        : RELATION_NODE_MAX_WIDTH}px
  );
  ${({ theme, nodeType, isLibrary }) =>
    nodeSurface({ theme, nodeType, isLibrary })}
  position: relative;
  border-radius: ${(p) => p.theme.border.primary.radius};
  // Only fade colors/opacity between LoD tiers — never animate geometry,
  // transforms or box dimensions that could desync SVG edge anchors.
  transition:
    opacity 0.18s ease,
    background-color 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
  z-index: ${({ theme }) => theme.zIndex.base};
  flex: 1 0 auto;
  visibility: ${({ printPreviewActive }) =>
    printPreviewActive ? "visible" : "hidden"};
  cursor: pointer;
  &:hover {
    border-color: var(--node-accent);
    box-shadow: var(--node-shadow-hover);
  }
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.L2};
    outline-offset: 2px;
    border-radius: ${({ theme }) => theme.border.primary.radius};
  }
  &:focus:not(:focus-visible) {
    outline: none;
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
      border-color: var(--node-accent);
      // 2px selection ring (node type color, falling back to accent) plus
      // the strongest elevation of the rest/hover/selected recipe.
      box-shadow:
        0 0 0 2px var(--node-accent),
        var(--node-shadow-selected);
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
  // Middle LoD tier: keep the card surface, header band, kind label and
  // kind icon, but fade out field rows without collapsing their box so
  // the node height (and SVG edge anchors) stays stable.
  &.compact {
    .graph-node-fields {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition:
        opacity 0.18s ease,
        visibility 0.18s ease;
    }
  }
  // Lowest LoD tier: keep the same node footprint and centered title position,
  // but render a compact chip with a surface/border so the title stays legible.
  &.far {
    width: ${(p) => p.width}px;
    border-width: 0;
    background-color: transparent;
    box-shadow: none;
    .graph-node-fields {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition:
        opacity 0.18s ease,
        visibility 0.18s ease;
    }
    .graph-node-title {
      position: absolute;
      height: auto;
      box-sizing: border-box;
      background: var(
        --node-card,
        ${({ theme }) => getNodeSurfaceTokens(theme).card}
      );
      border: 1px solid
        var(--node-border, ${({ theme }) => getNodeSurfaceTokens(theme).border});
      border-radius: ${({ theme }) => theme.border.primary.radius};
      box-shadow: var(--node-shadow-rest);
      max-width: 100%;
      transition:
        background-color 0.18s ease,
        border-color 0.18s ease,
        box-shadow 0.18s ease;
      // Inverse-scale the chip against the canvas zoom so far-away labels
      // stay ~11px on screen instead of shrinking to 2-3px illegible text.
      transform: translate(-50%, -50%) scale(var(--node-inverse-scale, 2.5));
      flex-direction: column;
      padding: 0.25rem 0.5rem;
      font-size: 11px;
      letter-spacing: 0.3px;
      white-space: nowrap;
      text-overflow: ellipsis;
      overflow: hidden;
      top: 50%;
      left: 50%;
    }
    .graph-node-title-content {
      flex-direction: column;
      align-items: center;
      gap: 0;
    }
    .node-kind-icon {
      display: none;
    }
    .editNode {
      display: none;
    }
    &:hover .graph-node-title {
      border-color: var(--node-accent);
      box-shadow: var(--node-shadow-hover);
    }
    &.selection.active {
      box-shadow: none;
      .editNode {
        display: none;
      }
      .graph-node-title {
        border-color: var(--node-accent);
        box-shadow:
          0 0 0 2px var(--node-accent),
          var(--node-shadow-selected);
      }
    }
  }
`;

const NodeRelationFields = styled.div<
  Pick<ContentProps, "width" | "printPreviewActive">
>`
  width: ${(p) =>
    Math.min(
      p.width,
      p.printPreviewActive
        ? PRINT_PREVIEW_RELATION_NODE_MAX_WIDTH
        : RELATION_NODE_MAX_WIDTH
    )}px;
  transition: ${transition};
  position: relative;
  padding: ${({ theme }) => theme.space.xs} 0;
`;

const NodeTitle = styled.div`
  position: relative;
  box-sizing: border-box;
  height: ${RELATION_CONSTANTS.TOP_HEIGHT}px;
  align-items: center;
  display: flex;
  gap: ${({ theme }) => theme.space.xs};
  padding: 0 ${({ theme }) => theme.space.md};
  min-width: 0;
  background-color: var(
    --node-header,
    ${({ theme }) => getNodeSurfaceTokens(theme).header}
  );
  border-bottom: 1px solid
    var(--node-border, ${({ theme }) => getNodeSurfaceTokens(theme).border});
  border-top-left-radius: ${({ theme }) => theme.border.primary.radius};
  border-top-right-radius: ${({ theme }) => theme.border.primary.radius};
  color: ${({ theme }) => theme.text.active};
  font-size: ${({ theme }) => theme.fontSize.body};
  font-weight: 500;
  user-select: none;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
`;
const NodeTitleContent = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
  flex: 1;
  min-width: 0;
  overflow: hidden;
`;
const NodeKindIcon = styled.span`
  display: inline-flex;
  align-items: center;
  color: var(--node-accent);
  flex-shrink: 0;
  svg {
    width: 14px;
    height: 14px;
  }
`;
const NodeKindLabel = styled.span`
  font-family: ${({ theme }) => theme.fontFamily};
  font-size: ${({ theme }) => theme.fontSize.caption};
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1;
  text-transform: uppercase;
  color: var(--node-accent);
  flex-shrink: 0;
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
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const EditToSeeWhole = styled(InteractiveButton)`
  padding: 1rem;
  position: absolute;
  z-index: ${({ theme }) => theme.zIndex.top};
  color: ${(p) => p.theme.text.default};
  margin: ${({ theme }) => theme.space.lg} 0;
  background: ${(p) => p.theme.neutrals.L5};
  width: 100%;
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
  const nodeTypeName = getTypeName(field.type.fieldType);
  const nodeKind = getNodeKind(field.data.type);
  const { isClick, mouseDown } = useClickDetector();
  const nodeRef = useRef<HTMLDivElement>(null);
  const selectNode = useCallback(() => {
    // Focus the card on selection so F2/Enter work immediately after a click.
    nodeRef.current?.focus({ preventScroll: true });
    setSelectedNodeId({
      value: {
        id: field.id,
        name: field.name,
      },
      source: "relation",
    });
  }, [field.id, field.name, setSelectedNodeId]);
  const canEditNode = () =>
    !isReadOnly &&
    !printPreviewActive &&
    !!nodeRef.current &&
    !nodeRef.current.classList.contains("compact") &&
    !nodeRef.current.classList.contains("far");
  const activateNode = useCallback(() => {
    if (nodeRef.current?.classList.contains("active")) {
      // Restore keyboard focus without re-triggering selection/zoom.
      nodeRef.current?.focus({ preventScroll: true });
      return;
    }
    selectNode();
  }, [selectNode]);
  const a11y = useButtonA11y(activateNode);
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
    () => {
      const NodeKindIconComponent = NODE_KIND_ICONS[nodeKind];
      return (
        <>
          <NodeTitlePlaceholder>
            <NameInRelation>{field.name}</NameInRelation>
            <ActiveType type={field.type} />
          </NodeTitlePlaceholder>
          <NodeTitle className={`${DOMClassNames.nodeTitle}`}>
            <NodeTitleContent className="graph-node-title-content">
              <NodeKindIcon className="node-kind-icon">
                <NodeKindIconComponent aria-hidden="true" />
              </NodeKindIcon>
              <NodeKindLabel>{NODE_KIND_LABELS[nodeKind]}</NodeKindLabel>
              <NameInRelation>{field.name}</NameInRelation>
              <ActiveType type={field.type} />
            </NodeTitleContent>
            {!printPreviewActive && (
              <EditNodeContainer className="editNode">
                <Tooltip
                  title={
                    isFieldFocused ? "Exit focus mode" : "Focus related nodes"
                  }
                  position="bottom-center"
                >
                  <SmallClickableButton
                    variant="neutral"
                    {...dataIt("nodeFocus")}
                    aria-label={
                      isFieldFocused ? "Exit focus mode" : "Focus related nodes"
                    }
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
                </Tooltip>
                <Tooltip
                  title={isReadOnly ? "Expand node" : "Edit node"}
                  position="bottom-center"
                >
                  <SmallClickableButton
                    variant="neutral"
                    {...dataIt("nodeEditExpand")}
                    aria-label={isReadOnly ? "Expand node" : "Edit node"}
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
                </Tooltip>
              </EditNodeContainer>
            )}
          </NodeTitle>
        </>
      );
    },
    // reason: see RelationFields above — content-based invalidation is
    // deliberate for in-place tree-node mutations.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      field,
      fieldJson,
      nodeKind,
      printPreviewActive,
      isFieldFocused,
      isReadOnly,
      focusNode,
      exitFocus,
      setEditMode,
      selectNode,
    ]
  );

  return (
    <Content
      {...a11y}
      aria-label={`${field.name} ${nodeTypeName} node`}
      {...dataIt("graphNode")}
      width={numberNode.width}
      className={`${DOMClassNames.node} inViewport`}
      id={`node-${field.id}`}
      ref={nodeRef}
      isLibrary={isLibrary}
      nodeType={nodeTypeName}
      onMouseDown={mouseDown}
      onClick={(e) => {
        if (!isClick(e)) {
          return;
        }
        e.stopPropagation();
        if (nodeRef.current?.classList.contains("active")) {
          // Restore keyboard focus without re-triggering selection/zoom.
          nodeRef.current?.focus({ preventScroll: true });
          return;
        }
        selectNode();
      }}
      onDoubleClick={(e) => {
        if (!isClick(e) || !canEditNode()) return;
        if ((e.target as HTMLElement).closest(".editNode")) return;
        e.stopPropagation();
        selectNode();
        setEditMode(field.id);
      }}
      onKeyDown={(e) => {
        a11y.onKeyDown(e);
        if (e.target !== e.currentTarget || !canEditNode()) return;
        if (e.key === "Enter" || e.key === "F2") {
          e.preventDefault();
          e.stopPropagation();
          if (e.key === "F2") activateNode();
          setEditMode(field.id);
        }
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
