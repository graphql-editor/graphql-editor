import { describe, expect, it, jest } from "@jest/globals";
import { GraphQLError } from "graphql";
import { EditorTheme } from "@/gshared/theme/MainTheme";
import { mapEditorErrorToMonacoDecoration } from "./errors";

const mockTheme = {
  error: { light: "#ff0000" },
} as unknown as EditorTheme;

const mockMonaco = {
  Range: jest.fn(
    (
      startLine: number,
      startColumn: number,
      endLine: number,
      endColumn: number
    ) => ({
      startLine,
      startColumn,
      endLine,
      endColumn,
    })
  ),
};

describe("mapEditorErrorToMonacoDecoration", () => {
  const mapError = mapEditorErrorToMonacoDecoration(mockTheme)(
    mockMonaco as never
  );

  it("maps every location of a local GraphQL error to a decoration", () => {
    const error = {
      message: "Unknown type",
      locations: [
        { line: 2, column: 3 },
        { line: 5, column: 8 },
      ],
    } as unknown as GraphQLError;
    const decorations = mapError({ __typename: "local", error });

    expect(decorations).toHaveLength(2);
    expect(decorations[0]).toMatchObject({
      range: { startLine: 2, startColumn: 3, endLine: 2, endColumn: 1000 },
      options: {
        className: "monacoError",
        isWholeLine: true,
        minimap: { color: "#ff0000", position: 1 },
        hoverMessage: [{ value: "Unknown type" }],
        glyphMarginClassName: "monacoMarginError",
      },
    });
  });

  it("returns an empty list for local errors without locations", () => {
    const error = { message: "No location" } as unknown as GraphQLError;
    expect(mapError({ __typename: "local", error })).toEqual([]);
  });

  it("maps global errors to the first line", () => {
    const decorations = mapError({
      __typename: "global",
      text: "Schema conflict",
    });
    expect(decorations).toHaveLength(1);
    expect(decorations[0]).toMatchObject({
      range: { startLine: 1, startColumn: 1, endLine: 1, endColumn: 1000 },
      options: {
        hoverMessage: [{ value: "Schema conflict" }],
        glyphMarginHoverMessage: { value: "Schema conflict" },
      },
    });
  });
});
