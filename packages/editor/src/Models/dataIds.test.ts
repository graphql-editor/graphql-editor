import { describe, expect, it } from "@jest/globals";
import { DataIds, dataIt } from "./dataIds";

describe("dataIt", () => {
  it("maps known keys to their data-id attribute", () => {
    expect(dataIt("search")).toEqual({ "data-id": "search" });
    expect(dataIt("activeNode")).toEqual({ "data-id": "active-node" });
    expect(dataIt("menuCode")).toEqual({ "data-id": DataIds.menuCode });
  });
});
