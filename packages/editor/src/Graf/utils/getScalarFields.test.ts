import { describe, expect, it } from "@jest/globals";
import {
  Options,
  ParserField,
  TypeSystemDefinition,
  Value,
  ValueDefinition,
} from "graphql-js-tree";
import { getScalarFields } from "./getScalarFields";

const arg = (
  name: string,
  typeName: string,
  args: ParserField[] = []
): ParserField => ({
  id: name,
  name,
  data: { type: ValueDefinition.InputValueDefinition },
  type: { fieldType: { type: Options.name, name: typeName } },
  args,
  interfaces: [],
  directives: [],
  value: { type: Value.StringValue, value: "hello" },
});

const node = (args: ParserField[]): ParserField => ({
  id: "node",
  name: "node",
  data: { type: TypeSystemDefinition.FieldDefinition },
  type: { fieldType: { type: Options.name, name: "String" } },
  args,
  interfaces: [],
  directives: [],
});

describe("getScalarFields", () => {
  it("returns only scalar args without nested args, normalized as ParserFields", () => {
    const result = getScalarFields(
      node([
        arg("title", "String"),
        arg("count", "Int"),
        arg("filter", "Filter"),
      ]),
      ["String", "Int"]
    );

    expect(result.map((r) => r.name)).toEqual(["title", "count"]);
    expect(result[0]).toEqual({
      args: [],
      data: { type: ValueDefinition.InputValueDefinition },
      id: "title",
      name: "title",
      type: { fieldType: { type: Options.name, name: "String" } },
      value: { type: "StringValue", value: "hello" },
      directives: [],
      interfaces: [],
    });
  });

  it("excludes scalar args that themselves have arguments", () => {
    const nested = arg("nested", "String", [arg("inner", "String")]);
    expect(getScalarFields(node([nested]), ["String"])).toEqual([]);
  });

  it("handles nodes with no args or no valid scalars", () => {
    expect(getScalarFields(node([]), ["String"])).toEqual([]);
    expect(getScalarFields(node([arg("title", "String")]), [])).toEqual([]);
  });
});
