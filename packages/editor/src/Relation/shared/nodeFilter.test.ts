import { describe, expect, it } from "@jest/globals";
import {
  Options,
  ParserField,
  TypeDefinition,
  TypeExtension,
  ValueDefinition,
} from "graphql-js-tree";
import { nodeFilter } from "./nodeFilter";

const fieldArg = (
  name: string,
  typeName: string,
  fromLibrary = false
): ParserField => ({
  id: name,
  name,
  data: { type: ValueDefinition.InputValueDefinition },
  type: { fieldType: { type: Options.name, name: typeName } },
  args: [],
  interfaces: [],
  directives: [],
  fromLibrary,
});

const rootField = (
  name: string,
  type: ParserField["data"]["type"],
  extra: Partial<ParserField> = {}
): ParserField => ({
  id: name,
  name,
  data: { type },
  type: { fieldType: { type: Options.name, name } },
  args: [],
  interfaces: [],
  directives: [],
  ...extra,
});

describe("nodeFilter", () => {
  const nodes: ParserField[] = [
    rootField("User", TypeDefinition.ObjectTypeDefinition, {
      args: [
        fieldArg("id", "ID"),
        fieldArg("name", "String"),
        fieldArg("createdAt", "Date"),
        fieldArg("author", "User"),
        fieldArg("libraryArg", "Int", true),
      ],
    }),
    rootField("Date", TypeDefinition.ScalarTypeDefinition),
    rootField("User", TypeExtension.ObjectTypeExtension),
    rootField("LibType", TypeDefinition.ObjectTypeDefinition, {
      fromLibrary: true,
      args: [fieldArg("libOnly", "String", true)],
    }),
  ];

  it("returns all nodes untouched when no options are set", () => {
    expect(
      nodeFilter(nodes, { baseTypesOn: true, libraryNodesOn: true })
    ).toEqual(nodes);
  });

  it("omits configured definition types and their matching extensions", () => {
    const result = nodeFilter(nodes, {
      omitNodes: { [TypeDefinition.ObjectTypeDefinition]: true },
    });
    expect(result.map((n) => `${n.name}:${n.data.type}`)).toEqual([
      "Date:ScalarTypeDefinition",
    ]);
  });

  it("strips scalar args by default and keeps them when baseTypesOn is true", () => {
    const withScalars = nodeFilter(nodes, {});
    expect(withScalars[0].args?.map((a) => a.name)).toEqual(["author"]);

    const withoutScalars = nodeFilter(nodes, { baseTypesOn: true });
    expect(withoutScalars[0].args?.map((a) => a.name)).toEqual([
      "id",
      "name",
      "createdAt",
      "author",
    ]);
    expect(nodes[0].args?.map((a) => a.name)).toEqual([
      "id",
      "name",
      "createdAt",
      "author",
      "libraryArg",
    ]);
  });

  it("removes library nodes and library args unless libraryNodesOn is true", () => {
    const result = nodeFilter(nodes, {});
    expect(result.map((n) => n.name)).toEqual(["User", "Date", "User"]);
    expect(result[0].args?.some((a) => a.fromLibrary)).toBe(false);

    expect(
      nodeFilter(nodes, { libraryNodesOn: true }).map((n) => n.name)
    ).toEqual(["User", "Date", "User", "LibType"]);
  });

  it("combines all options", () => {
    const result = nodeFilter(nodes, {
      baseTypesOn: true,
      libraryNodesOn: false,
      omitNodes: { [TypeDefinition.ScalarTypeDefinition]: true },
    });
    expect(result.map((n) => n.data.type)).toEqual([
      TypeDefinition.ObjectTypeDefinition,
      TypeExtension.ObjectTypeExtension,
    ]);
    expect(result[0].args?.map((a) => a.name)).toEqual([
      "id",
      "name",
      "createdAt",
      "author",
    ]);
  });
});
