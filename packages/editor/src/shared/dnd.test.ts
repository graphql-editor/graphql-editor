import { describe, expect, it, jest } from "@jest/globals";
import { DragEvent } from "react";
import { dragLeaveHandler, dragOverHandler, dragStartHandler } from "./dnd";

describe("drag handlers", () => {
  it("writes the start node name on drag start", () => {
    const setData = jest.fn();
    dragStartHandler(
      { dataTransfer: { setData } } as unknown as DragEvent,
      "User"
    );
    expect(setData).toHaveBeenCalledWith("startName", "User");
  });

  it("stops propagation and prevents default on drag over and leave", () => {
    const stopPropagation = jest.fn();
    const preventDefault = jest.fn();
    const event = {
      stopPropagation,
      preventDefault,
    } as unknown as DragEvent;

    dragOverHandler(event);
    dragLeaveHandler(event);

    expect(stopPropagation).toHaveBeenCalledTimes(2);
    expect(preventDefault).toHaveBeenCalledTimes(2);
  });
});
