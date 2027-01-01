import { describe, expect, it } from "@jest/globals";
import { EditorTheme } from "@/gshared/theme/MainTheme";
import { theme } from "./theme";

const mockTheme = {
  text: { active: "#111111", default: "#222222", contrast: "#333333" },
  accent: { L1: "#a1a1a1", L2: "#a2a2a2", L3: "#a3a3a3", L5: "#a5a5a5" },
  neutrals: { L6: "#060606" },
  alert: { error: { L3: "#e3e3e3" } },
  colors: { scalar: "#4ABB8B" },
} as unknown as EditorTheme;

describe("monaco theme", () => {
  it("derives Monaco token rules from the editor theme", () => {
    const result = theme(mockTheme);
    expect(result.base).toBe("vs-dark");
    expect(result.inherit).toBe(true);
    expect(result.rules).toEqual(
      expect.arrayContaining([
        { token: "keyword.gql", foreground: "#a1a1a1" },
        { token: "type.identifier.gql", foreground: "#a2a2a2" },
        { token: "number.gql", foreground: "#333333" },
        { token: "keyword.md", foreground: "#a1a1a1", fontStyle: "bold" },
      ])
    );
  });

  it("maps editor colors including alpha-suffixed diff backgrounds", () => {
    const result = theme(mockTheme);
    expect(result.colors).toEqual({
      "editor.foreground": "#111111",
      "editor.background": "#060606",
      "minimap.background": "#060606",
      "diffEditor.insertedTextBackground": "#4ABB8B22",
      "diffEditor.removedTextBackground": "#e3e3e322",
    });
  });
});
