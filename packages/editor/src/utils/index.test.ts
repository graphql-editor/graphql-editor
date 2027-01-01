import { describe, expect, it } from "@jest/globals";
import { FieldType, Options } from "graphql-js-tree";
import { changeTypeName } from "./index";

const named = (name: string): FieldType => ({
  type: Options.name,
  name,
});

describe("changeTypeName", () => {
  it("renames a plain named type", () => {
    const field = named("Old");
    expect(changeTypeName(field, "New")).toBe(field);
    expect(field).toEqual(named("New"));
  });

  it("unwraps arrays and required wrappers to reach the leaf name", () => {
    const field: FieldType = {
      type: Options.required,
      nest: {
        type: Options.array,
        nest: {
          type: Options.required,
          nest: named("Old"),
        },
      },
    };
    changeTypeName(field, "New");
    expect(field).toEqual({
      type: Options.required,
      nest: {
        type: Options.array,
        nest: {
          type: Options.required,
          nest: named("New"),
        },
      },
    });
  });
});
