import React, { useEffect, useRef, useState } from "react";
import styled from "@emotion/styled";
import { dataIt } from "@/Models";

const Main = styled.textarea`
  background: var(--node-card, ${({ theme }) => theme.neutrals.L6});
  color: ${({ theme }) => theme.text.default};
  padding: ${({ theme }) => theme.space.xs};
  width: 100%;
  border: 0;
  resize: none;
  box-sizing: border-box;
  min-height: ${({ theme }) => theme.space.xl};
  &:focus:not(:focus-visible) {
    outline: none;
  }
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.L2};
    outline-offset: 2px;
  }
  cursor: pointer;
  border-top-left-radius: ${({ theme }) => theme.border.primary.radius};
  border-top-right-radius: ${({ theme }) => theme.border.primary.radius};
  font-family: ${({ theme }) => theme.fontFamilySans};
  font-size: ${({ theme }) => theme.fontSize.caption};
  line-height: 24px;
  &:focus {
    cursor: auto;
  }
  &::placeholder {
    color: ${({ theme }) => theme.text.disabled};
  }
`;

const MainWrapper = styled.div`
  padding: ${({ theme }) => theme.space.xs};
  border: 0;
  border-bottom-color: ${({ theme }) => `${theme.divider.main}`};
  border-bottom-width: 1px;
  border-bottom-style: solid;
  display: flex;
  align-items: center;
`;
export const ActiveDescription: React.FC<{
  value: string;
  onChange: (changedValue: string) => void;
  isLocked?: boolean;
}> = ({ onChange, value, isLocked }) => {
  const [text, setText] = useState(value);
  const DescriptionRef = useRef<HTMLTextAreaElement>(null);
  const currentRef = useRef(value);
  const destroyRef = useRef(value);
  useEffect(() => {
    setText(value);
  }, [value]);

  useEffect(() => {
    return () => {
      if (currentRef.current !== destroyRef.current && !isLocked) {
        onChange(destroyRef.current);
      }
    };
    // reason: unmount-only cleanup — the description commit must fire exactly
    // once when the component leaves the tree. Adding `onChange`/`isLocked`
    // would re-run the cleanup and fire a spurious commit whenever the
    // callback identity or lock state changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <MainWrapper {...dataIt("nodeDescription")}>
      <Main
        rows={1}
        data-gramm_editor="false"
        ref={DescriptionRef}
        placeholder="Put your description here"
        onClick={(e) => e.stopPropagation()}
        onMouseMove={(e) => e.stopPropagation()}
        onFocus={(e) => {
          e.currentTarget.style.height = "auto";
          e.currentTarget.style.height = e.currentTarget.scrollHeight + "px";
        }}
        onBlur={(e) => {
          e.currentTarget.style.height = "auto";
          if (isLocked) return;
          if (
            DescriptionRef.current &&
            destroyRef.current !== currentRef.current
          ) {
            currentRef.current = destroyRef.current;
            onChange(destroyRef.current);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !isLocked) {
            e.preventDefault();
            e.stopPropagation();
            // Restore original text and keep both refs in sync so neither
            // the ensuing blur nor the unmount cleanup commits a change.
            setText(value);
            currentRef.current = value;
            destroyRef.current = value;
            DescriptionRef.current?.blur();
          }
        }}
        onChange={(e) => {
          if (isLocked) return;
          setText(e.target.value);
          destroyRef.current = e.target.value;
          e.currentTarget.style.height = "auto";
          e.currentTarget.style.height = e.currentTarget.scrollHeight + "px";
        }}
        value={text}
      />
    </MainWrapper>
  );
};
