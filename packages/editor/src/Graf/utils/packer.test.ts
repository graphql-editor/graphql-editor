import { describe, expect, it } from "@jest/globals";
import { IndexedDimensions, packBoxes, whitespace } from "./packer";

describe("packBoxes", () => {
  it("returns an empty list for empty input", () => {
    expect(packBoxes([])).toEqual([]);
  });

  it("places a single box at the origin", () => {
    expect(packBoxes([{ index: 7, dimensions: [10, 20] }])).toEqual([
      { index: 0, box: { size: [10, 20], position: [0, 0] } },
    ]);
  });

  it("packs boxes without overlapping and preserves index mapping", () => {
    const sizes: IndexedDimensions[] = [
      { index: 0, dimensions: [10, 10] },
      { index: 1, dimensions: [20, 10] },
      { index: 2, dimensions: [10, 20] },
    ];
    const result = packBoxes(sizes, true);

    expect(result).toHaveLength(3);
    expect(result.map((r) => r.index).sort()).toEqual([0, 1, 2]);

    const boxes = result.map((r) => r.box);
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlaps =
          a.position[0] < b.position[0] + b.size[0] &&
          a.position[0] + a.size[0] > b.position[0] &&
          a.position[1] < b.position[1] + b.size[1] &&
          a.position[1] + a.size[1] > b.position[1];
        expect(overlaps).toBe(false);
      }
    }
  });

  it("gives identical placements with and without sorting when sizes are equal", () => {
    const sizes: IndexedDimensions[] = [
      { index: 0, dimensions: [10, 10] },
      { index: 1, dimensions: [10, 10] },
      { index: 2, dimensions: [10, 10] },
    ];
    expect(packBoxes(sizes, true)).toEqual(packBoxes(sizes, false));
  });
});

describe("whitespace", () => {
  it("computes unused area in the bounding layout", () => {
    expect(
      whitespace({
        size: [10, 10],
        boxes: [{ size: [4, 5], position: [0, 0] }],
      })
    ).toBe(80);
  });

  it("returns zero when boxes fill the bounding layout", () => {
    expect(
      whitespace({
        size: [10, 10],
        boxes: [{ size: [10, 10], position: [0, 0] }],
      })
    ).toBe(0);
  });
});
