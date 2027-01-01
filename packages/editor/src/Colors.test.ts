import { describe, expect, it } from "@jest/globals";
import { Colors, fade, mix } from "./Colors";

describe("Colors", () => {
  it("exposes the expected brand palette", () => {
    expect(Colors.main).toBe("#d966ff");
    expect(Colors.grey).toBe("#F3F3F4");
    expect(Colors.red).toBe("#de3c4b");
  });
});

describe("fade", () => {
  it("appends a two-digit lowercase hex alpha channel", () => {
    expect(fade("#ffffff", 1)).toBe("#ffffffff");
    expect(fade("#d966ff", 0)).toBe("#d966ff00");
    expect(fade("#d966ff", 0.5)).toBe("#d966ff80");
  });

  it("rounds alpha to the nearest byte", () => {
    expect(fade("#000000", 0.1)).toBe("#0000001a");
    expect(fade("#000000", 0.133)).toBe("#00000022");
  });
});

describe("mix", () => {
  it("returns the first color at weight 100 and the second at weight 0", () => {
    expect(mix("#ff0000", "#0000ff", 100)).toBe("#ff0000");
    expect(mix("#ff0000", "#0000ff", 0)).toBe("#0000ff");
  });

  it("blends channels with the default weight of 50", () => {
    expect(mix("#ff0000", "#0000ff")).toBe("#7f007f");
    expect(mix("#000000", "#ffffff")).toBe("#7f7f7f");
  });

  it("pads single-digit hex channels", () => {
    expect(mix("#ff0000", "#0000ff", 1)).toBe("#0200fc");
  });

  it("rejects invalid hexadecimal input", () => {
    expect(() => mix("#fff", "#0000ff")).toThrow(
      "Pass Hexadecimal values only"
    );
    expect(() => mix("#ff0000", "0000ff")).toThrow(
      "Pass Hexadecimal values only"
    );
  });
});
