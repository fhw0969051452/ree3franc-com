import { describe, it, expect } from "vitest";
import { clampNavFloat, resizeNavFloat } from "@/lib/navFloat";
import { vi } from "vitest";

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

describe("phone menu size", () => {
  it("can shrink below desktop width and height without leaving the phone viewport", () => {
    vi.stubGlobal("innerWidth", 390);
    vi.stubGlobal("innerHeight", 844);
    try {
      const next = resizeNavFloat({ x: 4, y: 8, width: 382, height: 102 }, "se", -120, -30);
      expect(next.width).toBe(262);
      expect(next.height).toBe(72);
      expect(next.x + next.width).toBeLessThanOrEqual(386);
      expect(clampNavFloat({ x: 0, y: 0, width: 100, height: 20 })).toEqual({ x: 4, y: 4, width: 240, height: 64 });
    } finally { vi.unstubAllGlobals(); }
  });
});