import { describe, expect, it } from "@jest/globals";
import { Options, ParserField, TypeDefinition } from "graphql-js-tree";
import { sortNodes } from "./sort";

const field = (
  name: string,
  type: ParserField["data"]["type"] = TypeDefinition.ObjectTypeDefinition
): ParserField => ({
  id: name,
  name,
  data: { type },
  type: { fieldType: { type: Options.name, name } },
  args: [],
  interfaces: [],
  directives: [],
});

describe("sortNodes", () => {
  const fields = [
    field("User"),
    field("Post"),
    field("String", TypeDefinition.ScalarTypeDefinition),
    field("Int", TypeDefinition.ScalarTypeDefinition),
    field("Boolean", TypeDefinition.ScalarTypeDefinition),
    field("ID", TypeDefinition.ScalarTypeDefinition),
    field("Float", TypeDefinition.ScalarTypeDefinition),
  ];

  it("puts exact/strong field matches before built-in scalars and weak matches", () => {
    const result = sortNodes("User", fields);
    expect(result[0].name).toBe("User");
    expect(
      result
        .slice(1, 6)
        .map((f) => f.name)
        .sort()
    ).toEqual(["Boolean", "Float", "ID", "Int", "String"]);
    expect(result[result.length - 1].name).toBe("Post");
    expect(result).toHaveLength(fields.length);
  });

  it("orders matching built-in scalars by prefix when searching for a scalar", () => {
    const result = sortNodes("St", fields);
    expect(result[0].name).toBe("String");
    expect(result).toHaveLength(fields.length);
  });

  it("supports searching by type suffix in the query string", () => {
    const result = sortNodes("User Object", fields);
    expect(result).toHaveLength(fields.length);
    expect(new Set(result.map((f) => f.name))).toEqual(
      new Set(fields.map((f) => f.name))
    );
  });

  it("does not lose fields on an empty search", () => {
    const result = sortNodes("", fields);
    expect(result).toHaveLength(fields.length);
    expect(new Set(result.map((f) => f.name))).toEqual(
      new Set(fields.map((f) => f.name))
    );
  });
});
