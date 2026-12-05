import { describe, expect, it } from "vitest";
import { moveBlock, sanitizeLayout, defaultStoreLayout } from "@/lib/storeLayout";

describe("storeLayout", () => {
  it("moves a block up and keeps the others", () => {
    const b = defaultStoreLayout("amazon").blocks;
    const moved = moveBlock(b, 1, -1);
    expect(moved[0].id).toBe(b[1].id);
    expect(moved[1].id).toBe(b[0].id);
  });
  it("ignores moves past the edges", () => {
    const b = defaultStoreLayout("amazon").blocks;
    expect(moveBlock(b, 0, -1)).toBe(b);
  });
  it("falls back to defaults for an invalid published layout", () => {
    expect(sanitizeLayout("fnac", { blocks: [{ id: "x", type: "evil" }] }).blocks.length).toBe(defaultStoreLayout("fnac").blocks.length);
  });
});
