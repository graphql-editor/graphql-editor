import React, { useState } from "react";
import {
  createParserField,
  TypeDefinition,
  Options,
  TypeDefinitionDisplayMap,
  TypeSystemDefinition,
  TypeSystemDefinitionDisplayMap,
  Directive,
} from "graphql-js-tree";
import { useTreesState } from "@/state/containers/trees";
import { Menu } from "@/Graf/Node/components";
import styled from "@emotion/styled";
import { transition } from "@/vars";
import { Plus, Stack, useToasts } from "@aexol-studio/styling-system";
import { useRelationsState } from "@/state/containers";
import { InteractiveButton } from "@/shared/components/Interactive";

interface NodeChangeFieldTypeMenuProps {
  hideMenu: () => void;
}

export const NewNodeMenu = React.forwardRef<
  HTMLDivElement,
  NodeChangeFieldTypeMenuProps
>(({ hideMenu, ...props }, ref) => {
  const { createToast } = useToasts();
  const { setTree, tree, setSelectedNodeId, idempotentOperationAssign } =
    useTreesState();
  const { setEditMode } = useRelationsState();
  const [nodeName, setNodeName] = useState("");
  const [creating, setCreating] = useState<
    TypeDefinition | TypeSystemDefinition
  >();

  const nodeTypes = [
    TypeDefinition.ObjectTypeDefinition,
    TypeDefinition.InterfaceTypeDefinition,
    TypeDefinition.UnionTypeDefinition,
    TypeDefinition.InputObjectTypeDefinition,
    TypeDefinition.EnumTypeDefinition,
    TypeDefinition.ScalarTypeDefinition,
  ];

  const allTypes = [
    ...nodeTypes.map((nt) => ({
      data: nt,
      type: TypeDefinitionDisplayMap[nt],
    })),
    {
      data: TypeSystemDefinition.DirectiveDefinition,
      type: TypeSystemDefinitionDisplayMap[
        TypeSystemDefinition.DirectiveDefinition
      ],
    },
  ];

  const createNode = (
    data: TypeDefinition | TypeSystemDefinition,
    type: string
  ) => {
    if (!nodeName) {
      createToast({
        message: "Cannot create node without name.",
        variant: "error",
      });
      return;
    }
    const doesNodeAlreadyExist = tree.nodes.find(
      (node) =>
        node.name.toLowerCase() === nodeName.toLowerCase() &&
        node.data.type === data
    );
    if (doesNodeAlreadyExist) {
      setNodeName("");
      createToast({
        message: "Node creation failed. Node already exists.",
        variant: "error",
      });
    } else {
      const node = createParserField({
        data: {
          type: data,
        },
        name: nodeName,
        type: {
          fieldType: {
            name: type,
            type: Options.name,
          },
          ...(data === TypeSystemDefinition.DirectiveDefinition
            ? {
                directiveOptions: [Directive.OBJECT],
              }
            : {}),
        },
      });
      idempotentOperationAssign(node);

      tree.nodes.push(node);
      setTree({ ...tree });
      setSelectedNodeId({
        source: "relation",
        value: {
          id: node.id,
          name: node.name,
        },
        justCreated: true,
      });
      setEditMode(node.id);
      hideMenu();
    }
  };

  return (
    <Menu
      {...props}
      ref={ref}
      onScroll={(e) => e.stopPropagation()}
      hideMenu={hideMenu}
    >
      <PaddingContainer direction="column" gap="0.25rem">
        {allTypes.map((nt) => (
          <React.Fragment key={nt.type}>
            {creating === nt.data && (
              <CreationInput
                autoFocus
                value={nodeName}
                placeholder={`Create ${nt.type}`}
                type={nt.type}
                onChange={(e) => {
                  setNodeName(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    createNode(nt.data, nt.type);
                  }
                  if (e.key === "Escape") {
                    setCreating(undefined);
                    setNodeName("");
                  }
                }}
                onBlur={() => {
                  setCreating(undefined);
                  setNodeName("");
                }}
              />
            )}
            {creating !== nt.data && (
              <CreateNodeItem
                $type={nt.type}
                key={nt.type}
                onClick={() => {
                  setCreating(nt.data);
                }}
              >
                <CreateNodeName>{nt.type}</CreateNodeName>
                <Plus />
              </CreateNodeItem>
            )}
          </React.Fragment>
        ))}
      </PaddingContainer>
    </Menu>
  );
});
NewNodeMenu.displayName = "NewNodeMenu";
const CreateNodeItem = styled(InteractiveButton)<{ $type: string }>`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 1rem;
  height: 3rem;
  font-size: ${({ theme }) => theme.fontSize.bodyLarge};
  width: 100%;
  svg {
    color: ${({ theme }) => theme.text.default};
  }

  background-color: ${({ theme }) => theme.neutrals.L6};
  border-left: 1px solid
    ${({ $type, theme }) => theme.colors[$type as keyof typeof theme.colors]};
  transition: ${transition};
  border-radius: ${(p) => p.theme.border.primary.radius};
  :hover {
    background-color: ${({ theme }) => theme.neutrals.L7};
  }
`;
const CreateNodeName = styled.div`
  color: ${({ theme }) => theme.text.default};
  font-size: ${({ theme }) => theme.fontSize.bodyLarge};
`;

const CreationInput = styled.input<{ type: string }>`
  border: 0;
  width: 100%;
  height: 3rem;
  color: ${({ theme }) => theme.text.active};
  border-left: 1px solid
    ${({ type, theme }) => theme.colors[type as keyof typeof theme.colors]};
  font-size: ${({ theme }) => theme.fontSize.bodyLarge};
  &:focus:not(:focus-visible) {
    outline: none;
  }
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.L2};
    outline-offset: 2px;
  }
  background-color: ${({ theme }) => theme.neutrals.L7};
  border-radius: ${(p) => p.theme.border.primary.radius};
  padding: 1rem;
`;

const PaddingContainer = styled(Stack)`
  padding: 1rem;
`;
