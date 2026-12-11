import React, { useEffect, useRef } from "react";
import styled from "@emotion/styled";

const Main = styled.div`
  color: ${({ theme }) => theme.text.default};
  max-height: 200px;
  overflow-y: auto;
  padding: 0.5rem 0.5rem 0.5rem 0.5rem;
  scroll-snap-type: y mandatory;
`;

interface MenuScrollingAreaProps extends React.DetailedHTMLProps<
  React.HTMLAttributes<HTMLDivElement>,
  HTMLDivElement
> {
  controls?: {
    arrowDown?: () => void;
    arrowUp?: () => void;
  };
}

export const MenuScrollingArea: React.FC<MenuScrollingAreaProps> = ({
  children,
  controls,
  ...props
}) => {
  // Callers pass an inline `controls` object, so its identity churns every
  // render. Mirroring it into a ref keeps the mount-only keydown listener
  // reading the LATEST controls — the listener previously captured the
  // first render's (stale) filtered list, so arrow keys could navigate a
  // stale menu.
  const controlsRef = useRef(controls);
  controlsRef.current = controls;
  useEffect(() => {
    function downHandler(e: KeyboardEvent) {
      const { key } = e;
      if (key === "ArrowDown") {
        e.preventDefault();
        controlsRef.current?.arrowDown?.();
      }
      if (key === "ArrowUp") {
        e.preventDefault();
        controlsRef.current?.arrowUp?.();
      }
    }
    window.addEventListener("keydown", downHandler);
    // Remove event listeners on cleanup
    return () => {
      window.removeEventListener("keydown", downHandler);
    };
  }, []);
  return <Main {...props}>{children}</Main>;
};
