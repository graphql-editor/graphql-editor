import React, { useMemo } from "react";
import { ParserField } from "graphql-js-tree";
import { compileScalarTypes, compileTypeOptions } from "@/GraphQL/Compile";
import styled from "@emotion/styled";
import { dataIt } from "@/Models";
export const ActiveGrafType = React.forwardRef<
  HTMLAnchorElement,
  Pick<ParserField, "type"> & {
    parentTypes?: Record<string, string>;
    onClick?: () => void;
    children?: React.ReactNode;
  }
>(({ type, parentTypes, onClick, children }, ref) => {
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

  return (
    <Type
      {...dataIt("fieldType")}
      ref={ref}
      color={color}
      cursor={onClick ? "pointer" : "default"}
      onClick={onClick}
    >
      <span>{compiledType}</span>
      {children}
    </Type>
  );
});

const Type = styled.a<{ color: string; cursor: "pointer" | "default" }>`
  color: ${({ color, theme }) =>
    color
      ? theme.colors[color as keyof typeof theme.colors]
        ? theme.colors[color as keyof typeof theme.colors]
        : theme.text.default
      : theme.text.default};
  cursor: ${({ cursor }) => cursor};
  font-size: ${({ theme }) => theme.fontSize.bodyLarge};
  position: relative;
`;
