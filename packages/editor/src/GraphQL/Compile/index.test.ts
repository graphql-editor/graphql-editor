import { describe, expect, it } from "@jest/globals";
import {
  Options,
  ParserField,
  TypeDefinitionDisplayMap,
  TypeDefinition,
} from "graphql-js-tree";
import { compileScalarTypes, compileTypeOptions } from "./index";

const asField = (fieldType: ParserField["type"]["fieldType"]) =>
  ({ type: { fieldType } }) as Pick<ParserField, "type">;

describe("compileTypeOptions", () => {
  it("compiles plain named types", () => {
    expect(
      compileTypeOptions(asField({ type: Options.name, name: "String" }))
    ).toBe("String");
  });

  it("compiles nested array and required wrappers", () => {
    expect(
      compileTypeOptions(
        asField({
          type: Options.required,
          nest: {
            type: Options.array,
            nest: {
              type: Options.required,
              nest: { type: Options.name, name: "User" },
            },
          },
        })
      )
    ).toBe("[User!]!");
  });
});

describe("compileScalarTypes", () => {
  it("returns the scalar display label for built-in scalars", () => {
    for (const scalar of ["String", "Boolean", "Float", "ID", "Int"]) {
      expect(
        compileScalarTypes(asField({ type: Options.name, name: scalar }).type)
      ).toBe(TypeDefinitionDisplayMap[TypeDefinition.ScalarTypeDefinition]);
    }
  });

  it("returns the underlying type name for custom scalars and wrapped scalars", () => {
    expect(
      compileScalarTypes(asField({ type: Options.name, name: "Date" }).type)
    ).toBe("Date");
    expect(
      compileScalarTypes(
        asField({
          type: Options.array,
          nest: { type: Options.name, name: "Date" },
        }).type
      )
    ).toBe("Date");
    expect(
      compileScalarTypes(
        asField({
          type: Options.array,
          nest: { type: Options.name, name: "Int" },
        }).type
      )
    ).toBe(TypeDefinitionDisplayMap[TypeDefinition.ScalarTypeDefinition]);
  });
});
