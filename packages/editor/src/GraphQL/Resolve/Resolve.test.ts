import { describe, expect, it } from "@jest/globals";
import {
  Directive,
  Instances,
  Options,
  ParserField,
  ScalarTypes,
  TypeDefinition,
  TypeSystemDefinition,
  Value,
  ValueDefinition,
} from "graphql-js-tree";
import {
  ResolveCreateField,
  ResolveDirectives,
  ResolveImplementInterface,
  ResolvePossibleOperationTypes,
  isArrayType,
  isBaseScalar,
  isScalarArgument,
} from "./Resolve";

const field = (
  name: string,
  type: ParserField["data"]["type"],
  extra: Partial<ParserField> = {}
): ParserField => ({
  id: name,
  name,
  data: { type },
  type: {
    fieldType: { type: Options.name, name },
  },
  args: [],
  interfaces: [],
  directives: [],
  ...extra,
});

describe("isBaseScalar", () => {
  it("recognizes all five built-in GraphQL scalars", () => {
    for (const scalar of Object.values(ScalarTypes)) {
      expect(isBaseScalar(scalar)).toBe(true);
    }
  });

  it("rejects custom scalars and object types", () => {
    expect(isBaseScalar("Date")).toBe(false);
    expect(isBaseScalar("Query")).toBe(false);
    expect(isBaseScalar("")).toBe(false);
  });
});

describe("isScalarArgument", () => {
  it("accepts built-in scalars without custom scalar list", () => {
    expect(
      isScalarArgument(
        field("String", ValueDefinition.InputValueDefinition),
        []
      )
    ).toBe(true);
  });

  it("accepts custom scalars only when listed", () => {
    const custom = field("Date", ValueDefinition.InputValueDefinition);
    expect(isScalarArgument(custom, [])).toBe(false);
    expect(isScalarArgument(custom, ["Date"])).toBe(true);
  });

  it("unwraps non-null and list type wrappers", () => {
    const wrapped = field("Int", ValueDefinition.InputValueDefinition, {
      type: {
        fieldType: {
          type: Options.array,
          nest: {
            type: Options.required,
            nest: { type: Options.name, name: "Int" },
          },
        },
      },
    });
    expect(isScalarArgument(wrapped, [])).toBe(true);
  });
});

describe("isArrayType", () => {
  it("detects direct arrays", () => {
    expect(
      isArrayType({
        type: Options.array,
        nest: { type: Options.name, name: "String" },
      })
    ).toBe(true);
  });

  it("detects required arrays", () => {
    expect(
      isArrayType({
        type: Options.required,
        nest: {
          type: Options.array,
          nest: { type: Options.name, name: "String" },
        },
      })
    ).toBe(true);
  });

  it("rejects plain named and required named types", () => {
    expect(isArrayType({ type: Options.name, name: "String" })).toBe(false);
    expect(
      isArrayType({
        type: Options.required,
        nest: { type: Options.name, name: "String" },
      })
    ).toBe(false);
  });
});

describe("ResolveCreateField", () => {
  it("offers built-in scalars plus valid output types for object fields", () => {
    const parent = field("User", TypeDefinition.ObjectTypeDefinition);
    const types = [
      field("Post", TypeDefinition.ObjectTypeDefinition),
      field("Role", TypeDefinition.EnumTypeDefinition),
      field("Filter", TypeDefinition.InputObjectTypeDefinition),
    ];
    const result = ResolveCreateField(parent, types);
    const names = result?.map((r) => r.name);

    expect(names).toContain("String");
    expect(names).toContain("Post");
    expect(names).toContain("Role");
    expect(names).not.toContain("Filter");
    expect(
      result?.every((r) => r.data.type === TypeSystemDefinition.FieldDefinition)
    ).toBe(true);
  });

  it("offers input-compatible types plus built-in scalars for input objects", () => {
    const parent = field("Filter", TypeDefinition.InputObjectTypeDefinition);
    const types = [
      field("User", TypeDefinition.ObjectTypeDefinition),
      field("Role", TypeDefinition.EnumTypeDefinition),
      field("Nested", TypeDefinition.InputObjectTypeDefinition),
    ];
    const result = ResolveCreateField(parent, types);
    const names = result?.map((r) => r.name);

    expect(names).toContain("ID");
    expect(names).toContain("Role");
    expect(names).toContain("Nested");
    expect(names).not.toContain("User");
    expect(
      result?.every((r) => r.data.type === ValueDefinition.InputValueDefinition)
    ).toBe(true);
  });

  it("returns a blank enum value for enum definitions", () => {
    const result = ResolveCreateField(
      field("Role", TypeDefinition.EnumTypeDefinition),
      []
    );
    expect(result).toHaveLength(1);
    expect(result?.[0].name).toBe("");
    expect(result?.[0].data.type).toBe(ValueDefinition.EnumValueDefinition);
  });

  it("returns only object types as union members", () => {
    const result = ResolveCreateField(
      field("Search", TypeDefinition.UnionTypeDefinition),
      [
        field("User", TypeDefinition.ObjectTypeDefinition),
        field("Role", TypeDefinition.EnumTypeDefinition),
      ]
    );
    expect(result?.map((r) => r.name)).toEqual(["User"]);
    expect(result?.[0].data.type).toBe(
      TypeSystemDefinition.UnionMemberDefinition
    );
  });

  it("returns undefined for scalar and union member definitions", () => {
    expect(
      ResolveCreateField(field("Date", TypeDefinition.ScalarTypeDefinition), [])
    ).toBeUndefined();
    expect(
      ResolveCreateField(
        field("User", TypeSystemDefinition.UnionMemberDefinition),
        []
      )
    ).toBeUndefined();
  });

  it("builds missing directive arguments with inferred default values", () => {
    const directive = field("auth", TypeSystemDefinition.DirectiveDefinition, {
      args: [
        field("role", ValueDefinition.InputValueDefinition, {
          type: { fieldType: { type: Options.name, name: "String" } },
        }),
        field("active", ValueDefinition.InputValueDefinition, {
          type: { fieldType: { type: Options.name, name: "Boolean" } },
        }),
        field("existing", ValueDefinition.InputValueDefinition, {
          type: { fieldType: { type: Options.name, name: "Int" } },
        }),
      ],
    });
    const instance = field("auth", Instances.Directive, {
      args: [field("existing", Instances.Argument)],
    });

    const result = ResolveCreateField(instance, [directive]);
    expect(result?.map((a) => a.name)).toEqual(["role", "active"]);
    expect(result?.[0].data.type).toBe(Instances.Argument);
    expect(result?.[0].value).toEqual({ type: Value.StringValue, value: "" });
    expect(result?.[1].value).toEqual({ type: Value.BooleanValue, value: "" });
  });
});

describe("ResolvePossibleOperationTypes", () => {
  it("returns only object type definitions", () => {
    const nodes = [
      field("Query", TypeDefinition.ObjectTypeDefinition),
      field("Role", TypeDefinition.EnumTypeDefinition),
      field("Mutation", TypeDefinition.ObjectTypeDefinition),
    ];
    expect(ResolvePossibleOperationTypes(nodes).map((n) => n.name)).toEqual([
      "Query",
      "Mutation",
    ]);
  });
});

describe("ResolveImplementInterface", () => {
  it("returns interfaces excluding the node itself", () => {
    const node = field("Node", TypeDefinition.InterfaceTypeDefinition);
    const all = [
      node,
      field("Entity", TypeDefinition.InterfaceTypeDefinition),
      field("User", TypeDefinition.ObjectTypeDefinition),
    ];
    expect(ResolveImplementInterface(node, all)?.map((n) => n.name)).toEqual([
      "Entity",
    ]);
  });

  it("returns an empty list for non-object/interface definitions", () => {
    expect(
      ResolveImplementInterface(
        field("Date", TypeDefinition.ScalarTypeDefinition),
        [field("Node", TypeDefinition.InterfaceTypeDefinition)]
      )
    ).toEqual([]);
  });
});

describe("ResolveDirectives", () => {
  it("filters directives by accepted locations", () => {
    const directives = [
      field("onObject", TypeSystemDefinition.DirectiveDefinition, {
        type: {
          fieldType: { type: Options.name, name: "onObject" },
          directiveOptions: [Directive.OBJECT],
        },
      }),
      field("onField", TypeSystemDefinition.DirectiveDefinition, {
        type: {
          fieldType: { type: Options.name, name: "onField" },
          directiveOptions: [Directive.FIELD_DEFINITION],
        },
      }),
      field("onEverything", TypeSystemDefinition.DirectiveDefinition, {
        type: {
          fieldType: { type: Options.name, name: "onEverything" },
          directiveOptions: [Directive.OBJECT, Directive.FIELD_DEFINITION],
        },
      }),
    ];
    const result = ResolveDirectives(
      field("User", TypeDefinition.ObjectTypeDefinition),
      directives
    );
    expect(result.map((d) => d.name)).toEqual(["onObject", "onEverything"]);
  });
});
