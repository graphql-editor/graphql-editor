import React from "react";
import { ParserField } from "graphql-js-tree";
import styled from "@emotion/styled";
import { ActiveType } from "@/Relation/PanZoom/LinesDiagram/Node/Field/ActiveType";
import { Stack } from "@aexol-studio/styling-system";

const Main = styled.div<{ printPreviewActive: boolean }>`
  display: flex;
  flex-flow: ${({ printPreviewActive }) =>
    printPreviewActive ? "row wrap" : "row nowrap"};
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: ${({ printPreviewActive }) =>
    printPreviewActive ? "unset" : "auto"};
  overflow-y: ${({ printPreviewActive }) =>
    printPreviewActive ? "visible" : "hidden"};
  white-space: nowrap;
  text-overflow: ellipsis;
`;

const Name = styled.div`
  font-size: ${({ theme }) => theme.fontSize.body};
  font-weight: 500;
  color: ${({ theme }) => theme.text.default};
  margin-right: 2px;
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Comma = styled.span`
  padding: 0 2px;
`;

export const ActiveFieldName: React.FC<
  Pick<ParserField, "name" | "args"> & {
    printPreviewActive: boolean;
    parentTypes?: Record<string, string>;
    onClick?: (n: ParserField) => void;
  }
> = ({ args, name, parentTypes, onClick, printPreviewActive }) => {
  if (args && args.length > 0) {
    return (
      <Main printPreviewActive={printPreviewActive}>
        <Name>{name}</Name>
        {args && (
          <>
            {"("}
            {args.map((a, i) => (
              <Stack key={a.name}>
                <span>{a.name}</span>
                :
                <ActiveType
                  onClick={onClick ? () => onClick(a) : undefined}
                  type={a.type}
                  parentTypes={parentTypes}
                />
                {i < args.length - 1 && <Comma>,</Comma>}
              </Stack>
            ))}
            {")"}
          </>
        )}
      </Main>
    );
  }
  return <Name>{name}</Name>;
};
