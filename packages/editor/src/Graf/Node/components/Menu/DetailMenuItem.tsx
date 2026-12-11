import React from "react";
import styled from "@emotion/styled";
import { InteractiveButton } from "@/shared/components/Interactive";

interface MenuItemProps {
  onClick?: () => void;
  children?: React.ReactNode;
}

const Main = styled(InteractiveButton)`
  display: flex;
  padding: 6px 12px;
  font-size: ${({ theme }) => theme.fontSize.body};
  width: 100%;
  scroll-snap-align: end;
`;

const MenuItemText = styled.span`
  transition: color 0.25s ease-in-out;
  color: ${({ theme }) => theme.text.active};
  width: 100%;

  &:hover {
    color: ${({ theme }) => theme.accent.L2};
  }
`;

export const DetailMenuItem: React.FC<MenuItemProps> = ({
  children,
  onClick,
}) => {
  return (
    <Main onClick={onClick}>
      <MenuItemText>{children}</MenuItemText>
    </Main>
  );
};
