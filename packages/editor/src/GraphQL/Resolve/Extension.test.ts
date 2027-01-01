import { describe, expect, it } from "@jest/globals";
import { TypeDefinition, TypeExtension } from "graphql-js-tree";
import { ResolveExtension, isExtensionNode } from "./Extension";

describe("ResolveExtension", () => {
  it("maps each type definition to its extension counterpart", () => {
    expect(ResolveExtension(TypeDefinition.ObjectTypeDefinition)).toBe(
      TypeExtension.ObjectTypeExtension
    );
    expect(ResolveExtension(TypeDefinition.InterfaceTypeDefinition)).toBe(
      TypeExtension.InterfaceTypeExtension
    );
    expect(ResolveExtension(TypeDefinition.UnionTypeDefinition)).toBe(
      TypeExtension.UnionTypeExtension
    );
    expect(ResolveExtension(TypeDefinition.EnumTypeDefinition)).toBe(
      TypeExtension.EnumTypeExtension
    );
    expect(ResolveExtension(TypeDefinition.InputObjectTypeDefinition)).toBe(
      TypeExtension.InputObjectTypeExtension
    );
    expect(ResolveExtension(TypeDefinition.ScalarTypeDefinition)).toBe(
      TypeExtension.ScalarTypeExtension
    );
  });

  it("throws for a type without an extension", () => {
    expect(() =>
      ResolveExtension(
        (TypeDefinition.ScalarTypeDefinition + "Invalid") as never
      )
    ).toThrow("Invalid extension node");
  });
});

describe("isExtensionNode", () => {
  it("recognizes all extension types", () => {
    for (const ext of Object.values(TypeExtension)) {
      expect(isExtensionNode(ext)).toBe(true);
    }
  });

  it("rejects base definitions", () => {
    expect(isExtensionNode(TypeDefinition.ObjectTypeDefinition)).toBe(false);
    expect(isExtensionNode(TypeDefinition.EnumTypeDefinition)).toBe(false);
  });
});
