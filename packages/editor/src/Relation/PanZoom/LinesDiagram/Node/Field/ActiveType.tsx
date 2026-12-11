import React, { useMemo } from "react";
import { ParserField } from "graphql-js-tree";
import { compileScalarTypes, compileTypeOptions } from "@/GraphQL/Compile";
import styled from "@emotion/styled";
export const ActiveType: React.FC<
  Pick<ParserField, "type"> & {
    parentTypes?: Record<string, string>;
    onClick?: () => void;
  }
> = ({ type, parentTypes, onClick }) => {
  // Extracted from the dep arrays (static checkability). Tree nodes can be
  // mutated in place, so the serialized content — not just the object
  // identity — must invalidate these memos; `type` is listed alongside it.
  const typeJson = JSON.stringify(type);
  const compiledType = useMemo(
    () => compileTypeOptions({ type }),
    // reason: typeJson (serialized content) is kept NEXT TO `type` on
    // purpose — callers mutate `type.fieldType` in place (TopNodeMenu), so
    // identity alone would miss content changes. The linter treats the
    // JSON.stringify-derived dep as redundant; it is not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [type, typeJson]
  );
  const sType = useMemo(
    () => compileScalarTypes(type),
    // reason: see above — content-based invalidation is deliberate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [type, typeJson]
  );
  const color = parentTypes?.[sType] ? parentTypes[sType] : sType;
  const isClickable = !!parentTypes?.[sType];
  return (
    <AType
      onClick={(e) => {
        if (onClick && isClickable) {
          e.stopPropagation();
          onClick?.();
        }
      }}
      color={color}
      clickable={isClickable}
    >
      {compiledType}
    </AType>
  );
};

const AType = styled.a<{ clickable?: boolean; color?: string }>`
  color: ${({ color, theme }) =>
    color
      ? theme.colors[color as keyof typeof theme.colors]
        ? theme.colors[color as keyof typeof theme.colors]
        : theme.text.default
      : theme.text.default};
  :hover {
    color: ${({ color, theme, clickable }) => {
      if (!clickable) {
        return color
          ? theme.colors[color as keyof typeof theme.colors]
            ? theme.colors[color as keyof typeof theme.colors]
            : theme.text.default
          : theme.text.default;
      }
      return theme.accent.L1;
    }};
  }
`;
