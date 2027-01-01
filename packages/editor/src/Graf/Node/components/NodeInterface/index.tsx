import React, { useState } from "react";
import styled from "@emotion/styled";
import {
  ContextMenu,
  NodeImplementInterfacesMenu,
} from "@/shared/components/ContextMenu";
import { ParserField } from "graphql-js-tree";
import { transition } from "@/vars";
import {
  DetailMenuItem,
  Menu,
  MenuScrollingArea,
} from "@/Graf/Node/components/Menu";
import { dataIt } from "@/Models";
import { InteractiveButton } from "@/shared/components/Interactive";
import { getNodePillColors } from "@/gshared/theme/MainTheme";

interface NodeInterfaceProps {
  onDelete: () => void;
  onDetach: () => void;
  children?: React.ReactNode;
  isLocked?: boolean;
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

const NodeInterfaceBlock = styled(InteractiveButton)`
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
  min-height: ${({ theme }) => theme.space.xl};
  padding: ${({ theme }) => theme.space.xxs} ${({ theme }) => theme.space.xs};
  color: ${({ theme }) =>
    getNodePillColors(theme, "interface", 0.16).foreground};
  font-family: ${({ theme }) => theme.fontFamilySans};
  font-size: ${({ theme }) => theme.fontSize.caption};
  font-weight: 500;
  line-height: 16px;
  border-radius: ${({ theme }) => theme.border.primary.radius};
  border: 1px solid
    ${({ theme }) => getNodePillColors(theme, "interface", 0.16).border};
  background-color: ${({ theme }) =>
    getNodePillColors(theme, "interface", 0.16).tint};
  transition: ${transition};
  &:hover {
    border-color: ${({ theme }) =>
      getNodePillColors(theme, "interface", 0.16).accent};
  }
`;

export const NodeInterface: React.FC<NodeInterfaceProps> = ({
  onDelete,
  onDetach,
  children,
  isLocked,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [, setSelectedIndex] = useState(0);
  return (
    <ContextMenu
      isOpen={menuOpen}
      close={() => setMenuOpen(false)}
      Trigger={({ triggerProps }) => (
        <NodeInterfaceBlock
          {...triggerProps}
          title="Click to remove"
          onClick={(e) => {
            if (isLocked) {
              return;
            }
            e.stopPropagation();
            setMenuOpen(true);
          }}
        >
          <PillKind>IF</PillKind>
          {children}
        </NodeInterfaceBlock>
      )}
    >
      {({ layerProps }) => (
        <Menu
          {...layerProps}
          menuName={"Detach interface"}
          onScroll={(e) => e.stopPropagation()}
          hideMenu={() => setMenuOpen(false)}
        >
          <MenuScrollingArea
            controls={{
              arrowDown: () => setSelectedIndex((s) => (s + 1) % 2),
              arrowUp: () => setSelectedIndex((s) => (s - 1) % 2),
            }}
          >
            <DetailMenuItem onClick={onDetach}>Detach interface</DetailMenuItem>
            <DetailMenuItem onClick={onDelete}>
              Detach interface and remove fields
            </DetailMenuItem>
          </MenuScrollingArea>
        </Menu>
      )}
    </ContextMenu>
  );
};

interface CreateNodeInterfaceProps {
  isLocked?: boolean;
  node: ParserField;
}
const CreateNodeInterfaceBlock = styled(InteractiveButton)`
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
    getNodePillColors(theme, "interface", 0.16).foreground};
  border-radius: ${({ theme }) => theme.border.primary.radius};
  border: 1px solid
    ${({ theme }) => getNodePillColors(theme, "interface", 0.16).border};
  background-color: ${({ theme }) =>
    getNodePillColors(theme, "interface", 0.16).tint};
  transition: ${transition};
  &:hover {
    border-color: ${({ theme }) =>
      getNodePillColors(theme, "interface", 0.16).accent};
  }
`;

export const CreateNodeInterface: React.FC<CreateNodeInterfaceProps> = ({
  node,
  isLocked,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <ContextMenu
      isOpen={menuOpen}
      close={() => setMenuOpen(false)}
      Trigger={({ triggerProps }) => (
        <CreateNodeInterfaceBlock
          {...dataIt("implementInterface")}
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
          <span>Implement interface</span>
        </CreateNodeInterfaceBlock>
      )}
    >
      {({ layerProps }) => (
        <NodeImplementInterfacesMenu
          {...layerProps}
          node={node}
          hideMenu={() => setMenuOpen(false)}
        />
      )}
    </ContextMenu>
  );
};
