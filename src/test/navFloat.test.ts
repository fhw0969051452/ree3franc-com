import { describe, it, expect } from "vitest";
import { resizeNavFloat } from "@/lib/navFloat";

describe("menu resizes like the floating banner", () => {
  const start = { x: 100, y: 100, width: 600, height: 102 };
  it("enlarges width and height from the lower right corner", () => {
    expect(resizeNavFloat(start, "se", 60, 40)).toEqual({ x: 100, y: 100, width: 660, height: 142 });
  });
  it("reduces width and height from the upper left while keeping the opposite corner", () => {
    expect(resizeNavFloat(start, "nw", 40, 10)).toEqual({ x: 140, y: 110, width: 560, height: 92 });
  });
  it("adjusts height alone from the bottom edge", () => {
    expect(resizeNavFloat(start, "s", 80, 30)).toEqual({ x: 100, y: 100, width: 600, height: 132 });
  });
});