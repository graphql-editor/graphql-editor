import { ChevronLeftDouble } from "@aexol-studio/styling-system";
import styled from "@emotion/styled";
import React from "react";
import { InteractiveButton } from "@/shared/components/Interactive";

const Container = styled(InteractiveButton)<{
  isCollapsed?: boolean;
  isRight?: true;
}>`
  display: flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  width: 20px;
  border-radius: ${(p) => p.theme.border.primary.radius};
  background-color: ${({ theme }) => theme.neutrals.L6};
  position: absolute;
  z-index: ${({ theme }) => theme.zIndex.raised};
  top: 50%;
  right: ${({ isRight }) => (isRight ? "unset" : 0)};
  left: ${({ isRight }) => (isRight ? 0 : "unset")};
  translate: ${({ isRight }) => (isRight ? "-50% -50%" : "50% -50%")};
  color: ${({ theme }) => theme.text.default};
  transition: color 0.25s ease;
  background-color: ${(p) => p.theme.neutrals.L4};

  &:hover {
    color: ${({ theme }) => theme.accent.L2};
  }

  svg {
    transform: ${({ isCollapsed, isRight }) => {
      if (isRight) return isCollapsed ? "rotate(0deg)" : "rotate(180deg)";
      return isCollapsed ? "rotate(180deg)" : "rotate(0deg)";
    }};
  }
`;

interface CollapseArrowProps {
  isCollapsed?: boolean;
  toggle: () => void;
  isRight?: true;
}

export const CollapseArrow: React.FC<CollapseArrowProps> = ({
  isCollapsed,
  toggle,
  isRight,
}) => {
  return (
    <Container
      isRight={isRight}
      isCollapsed={isCollapsed}
      aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      onClick={() => toggle()}
    >
      <ChevronLeftDouble height={16} />
    </Container>
  );
};
