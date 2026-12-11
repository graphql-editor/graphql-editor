import styled from "@emotion/styled";
import React from "react";
import { InteractiveButton } from "@/shared/components/Interactive";

interface FieldPortProps {
  onClick: () => void;
  open?: boolean;
  /** Accessible name for the icon-only button (tooltips are not names). */
  ariaLabel?: string;
  icons: {
    closed: React.ReactNode;
    open: React.ReactNode;
  };
  children?: React.ReactNode;
}

const Main = styled(InteractiveButton)`
  position: relative;
  padding: 0.25rem;
  transition: all 0.25s ease-in-out;
  pointer-events: all;
`;

export const FieldPort = React.forwardRef<HTMLButtonElement, FieldPortProps>(
  ({ onClick, open, icons, ariaLabel }, ref) => {
    const OpenComponent = icons.open;
    const ClosedComponent = icons.closed;
    return (
      <Main
        ref={ref}
        className="node-field-port"
        aria-label={ariaLabel}
        onClick={onClick}
      >
        <OpenerComponent className="opener-icon">
          {open && OpenComponent}
          {!open && ClosedComponent}
        </OpenerComponent>
      </Main>
    );
  }
);

const OpenerComponent = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
`;
