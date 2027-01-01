import React, { useEffect, useRef, useState } from "react";
import styled from "@emotion/styled";
import { useDraggable } from "@/Graf/state/draggable";
import { Tooltip } from "@aexol-studio/styling-system";

const Input = styled.input<{ isError?: boolean; isEditable?: boolean }>`
  border: 0;
  background-color: transparent;
  min-width: auto;
  padding: 0;
  font-family: ${({ theme }) => theme.fontFamilySans};
  font-size: inherit;
  font-weight: inherit;
  line-height: inherit;
  color: inherit;
`;

export const EditableText: React.FC<{
  value: string;
  onChange?: (value: string) => void;
  style?: React.CSSProperties;
  exclude?: string[];
}> = ({ value, onChange, style = {}, exclude = [] }) => {
  const [editedValue, setEditedValue] = useState(value);
  const { setDraggable } = useDraggable();
  const [isError, setIsError] = useState(false);
  const spanRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const constantValueRef = useRef<string>(value);
  const valueRef = useRef<string>(value);
  const genericId = useRef(Math.random().toString(16));
  const checkEdit = () => {
    // Read the latest typed value from the ref so an Escape cancel (which
    // resets the ref synchronously before blurring) cannot be committed by
    // the resulting blur event.
    const currentValue = valueRef.current;
    constantValueRef.current = currentValue;
    inputRef.current?.blur();
    setDraggable(true);
    if (isError) {
      valueRef.current = value;
      constantValueRef.current = value;
      setEditedValue(value);
      return;
    }
    if (currentValue && onChange) {
      if (currentValue !== value) {
        onChange(currentValue);
      }
    } else {
      valueRef.current = value;
      constantValueRef.current = value;
      setEditedValue(value);
    }
  };
  useEffect(() => {
    return () => {
      if (constantValueRef.current !== valueRef.current && onChange) {
        //value was not edited on blur
        onChange(valueRef.current);
      }
    };
    // reason: unmount-only cleanup — the notification must fire exactly once
    // when the component leaves the tree. Adding `onChange` would re-run the
    // cleanup (firing a spurious change notification) whenever the callback
    // identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setEditedValue(value);
    valueRef.current = value;
    constantValueRef.current = value;
  }, [value]);

  useEffect(() => {
    setIsError(exclude.includes(editedValue));
  }, [editedValue, exclude]);

  useEffect(() => {
    if (spanRef.current?.offsetWidth && inputRef.current) {
      inputRef.current.style.width = spanRef.current.offsetWidth + "px";
    }
  });
  return (
    <>
      {onChange ? (
        <>
          <Tooltip title={isError ? "Name already exists" : "rename"}>
            <Input
              id={genericId.current}
              ref={inputRef}
              isError={isError}
              value={editedValue}
              pattern="[_A-Za-z][_0-9A-Za-z]*"
              style={{ ...style }}
              onFocus={() => setDraggable(false)}
              onMouseDown={() => setDraggable(false)}
              onBlur={() => {
                checkEdit();
              }}
              onClick={(e) => (e.target as any).focus()}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  inputRef?.current?.blur();
                }
                if (e.key === "Escape") {
                  e.preventDefault();
                  e.stopPropagation();
                  valueRef.current = value;
                  constantValueRef.current = value;
                  setEditedValue(value);
                  setDraggable(true);
                  inputRef.current?.blur();
                }
              }}
              onChange={(e) => {
                setEditedValue(e.target.value);
                valueRef.current = e.target.value;
              }}
            />
          </Tooltip>
          <HiddenSpan style={{ ...style }} ref={spanRef}>
            {editedValue}
          </HiddenSpan>
        </>
      ) : (
        <ReadOnlyText style={{ ...style }}>{editedValue}</ReadOnlyText>
      )}
    </>
  );
};

const ReadOnlyText = styled.span`
  font-size: inherit;
  font-weight: inherit;
  line-height: inherit;
`;

const HiddenSpan = styled.span`
  visibility: hidden;
  padding: 0;
  font-family: ${({ theme }) => theme.fontFamilySans};
  left: 0;
  position: absolute;
  pointer-events: none;
  font-size: inherit;
  font-weight: inherit;
  line-height: inherit;
`;
