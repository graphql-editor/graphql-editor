import React, { useState } from "react";
import { transition } from "@/vars";
import styled from "@emotion/styled";

const Input = styled.input`
  border: 0;
  background: ${({ theme }) => theme.neutrals.L6}00;
  color: ${({ theme }) => theme.text.default};
  min-width: 18ch;
  font-family: ${({ theme }) => theme.fontFamilySans};
  font-size: ${({ theme }) => theme.fontSize.caption};
  text-align: left;
  padding: 0.25rem 1rem;
  &:focus:not(:focus-visible) {
    outline: none;
  }
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.L2};
    outline-offset: 2px;
  }
  transition: ${transition};
  border-bottom: 1px solid ${({ theme }) => theme.accent.L2}00;
  :focus {
    border-bottom: 1px solid ${({ theme }) => theme.accent.L2};
  }
`;

interface EditableDefaultValueProps {
  value: string;
  onChange?: (value: string) => void;
  style?: React.CSSProperties;
}
export const EditableDefaultValue: React.FC<EditableDefaultValueProps> = ({
  value,
  onChange,
  style = {},
}) => {
  const [editedValue, setEditedValue] = useState(value);
  const checkEdit = () => {
    if (onChange) {
      if (editedValue !== value) {
        onChange(editedValue);
      }
    }
  };
  return (
    <>
      <Input
        disabled={!onChange}
        value={editedValue}
        style={{ width: `${editedValue.length + 5}ch`, ...style }}
        onBlur={checkEdit}
        placeholder="Default value"
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            checkEdit();
          }
        }}
        onChange={(e) => setEditedValue(e.target.value)}
      />
    </>
  );
};
