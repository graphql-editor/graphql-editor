import React, { useState } from "react";
import styled from "@emotion/styled";
import {
  ContextMenu,
  NodeDirectiveOptionsMenu,
} from "@/shared/components/ContextMenu";
import { ParserField } from "graphql-js-tree";
import { transition } from "@/vars";
import { InteractiveButton } from "@/shared/components/Interactive";
import { getNodePillColors } from "@/gshared/theme/MainTheme";

interface NodeDirectiveProps {
  onDelete: () => void;
  isLocked?: boolean;
  children?: React.ReactNode;
}

const PillKind = styled.span`
  font-family: ${({ theme }) => theme.fontFamily};
  font-size: ${({ theme }) => theme.fontSize.caption};
  font-weight: 600;
  line-height: 16px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: inherit;
`;

const NodeDirectiveBlock = styled(InteractiveButton)`
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
  min-height: ${({ theme }) => theme.space.xl};
  padding: ${({ theme }) => theme.space.xxs} ${({ theme }) => theme.space.xs};
  color: ${({ theme }) =>
    getNodePillColors(theme, "directive", 0.16).foreground};
  font-family: ${({ theme }) => theme.fontFamilySans};
  font-size: ${({ theme }) => theme.fontSize.caption};
  font-weight: 500;
  line-height: 16px;
  border-radius: ${({ theme }) => theme.border.primary.radius};
  transition: ${transition};
  border: 1px solid
    ${({ theme }) => getNodePillColors(theme, "directive", 0.16).border};
  background-color: ${({ theme }) =>
    getNodePillColors(theme, "directive", 0.16).tint};
  &:hover {
    border-color: ${({ theme }) =>
      getNodePillColors(theme, "directive", 0.16).accent};
  }
`;

export const DirectivePlacement: React.FC<NodeDirectiveProps> = ({
  onDelete,
  children,
  isLocked,
}) => {
  return (
    <NodeDirectiveBlock
      onClick={(e) => {
        if (isLocked) {
          return;
        }
        e.stopPropagation();
        onDelete();
      }}
    >
      <PillKind>DIR</PillKind>
      {children}
    </NodeDirectiveBlock>
  );
};

interface CreateNodeDirectiveProps {
  isLocked?: boolean;
  node: ParserField;
}
const CreateDirectiveBlock = styled(InteractiveButton)`
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
  min-height: ${({ theme }) => theme.space.xl};
  padding: ${({ theme }) => theme.space.xxs} ${({ theme }) => theme.space.xs};
  font-family: ${({ theme }) => theme.fontFamilySans};
  font-size: ${({ theme }) => theme.fontSize.caption};
  font-weight: 500;
  line-height: 16px;
  color: ${({ theme }) =>
    getNodePillColors(theme, "directive", 0.16).foreground};
  border-radius: ${({ theme }) => theme.border.primary.radius};
  border: 1px solid
    ${({ theme }) => getNodePillColors(theme, "directive", 0.16).border};
  background-color: ${({ theme }) =>
    getNodePillColors(theme, "directive", 0.16).tint};
  transition: ${transition};
  &:hover {
    border-color: ${({ theme }) =>
      getNodePillColors(theme, "directive", 0.16).accent};
  }
`;

export const CreateNodeDirective: React.FC<CreateNodeDirectiveProps> = ({
  node,
  isLocked,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <ContextMenu
      isOpen={menuOpen}
      close={() => setMenuOpen(false)}
      Trigger={({ triggerProps }) => (
        <CreateDirectiveBlock
          {...triggerProps}
          onClick={(e) => {
            if (isLocked) {
              return;
            }
            e.stopPropagation();
            setMenuOpen(true);
          }}
        >
          <PillKind>+</PillKind>
          <span>Add placement</span>
        </CreateDirectiveBlock>
      )}
    >
      {({ layerProps }) => {
        return (
          <NodeDirectiveOptionsMenu
            {...layerProps}
            node={node}
            hideMenu={() => setMenuOpen(false)}
          />
        );
      }}
    </ContextMenu>
  );
};
