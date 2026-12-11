import styled from "@emotion/styled";

import React, { useEffect, useRef } from "react";
import { KeyboardActions, useIO } from "@/shared/hooks/io";

const TopBarComponent = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: flex-end;
  align-items: center;
  padding: ${({ theme }) => theme.space.lg};
  height: 60px;
  position: absolute;
  z-index: ${({ theme }) => theme.zIndex.raised};
  width: 100%;
  background-color: ${({ theme }) => theme.neutrals.L6}ee;
`;

export const TopBar: React.FC<{
  children?: React.ReactNode;
}> = ({ children }) => {
  const { mount } = useIO();

  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const mounted = mount({
      [KeyboardActions.FindRelation]: () => {
        ref.current?.focus();
      },
    });
    return mounted.dispose;
  }, [mount]);
  return <TopBarComponent>{children}</TopBarComponent>;
};
