import React from "react";
import { ParserField } from "graphql-js-tree";
import styled from "@emotion/styled";

const Main = styled.div`
  display: flex;
  flex-flow: row wrap;
  font-size: ${({ theme }) => theme.fontSize.bodyLarge};
  gap: 0.1rem;
  color: ${({ theme }) => theme.text.default};
`;

export const ActiveDirectiveName: React.FC<Pick<ParserField, "name"> & {}> = ({
  name,
}) => {
  return <Main>@{name}</Main>;
};
