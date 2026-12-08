import { describe, expect, it } from "vitest";
import { bannerAboveProjections, bannerMultiLayout, bannerProjectionCount } from "@/lib/bannerMultiLayout";

describe("projected banner videos", () => {
  it("limits projections to two and reserves the currently playing video", () => {
    expect(bannerProjectionCount(100)).toBe(2);
    expect(bannerProjectionCount(3)).toBe(2);
    expect(bannerProjectionCount(2)).toBe(1);
    expect(bannerProjectionCount(1)).toBe(0);
    expect(bannerProjectionCount(0)).toBe(0);
  });
  it.each([[390, 844, 450], [320, 740, 350], [320, 568, 700]])("keeps the phone banner above the videos at %ipx", (width, height, bannerHeight) => {
    const banner = bannerAboveProjections(width, height, 2, bannerHeight, height - bannerHeight - 100);
    const row = bannerMultiLayout(width, 2, 0);
    expect(height - row.bottom - row.height - banner.top - banner.height).toBeGreaterThanOrEqual(16);
    expect(banner.top).toBeGreaterThanOrEqual(8);
  });
  it("restores the chosen geometry when projections close", () => {
    expect(bannerAboveProjections(390, 844, 0, 450, 294)).toEqual({ height: 450, top: 294 });
  });
  it.each([320, 360, 390, 430, 768, 1280])("keeps players separated inside a %ipx viewport", viewport => {
    const count = viewport < 768 ? 2 : 4;
    const players = Array.from({ length: count }, (_, index) => bannerMultiLayout(viewport, count, index));
    expect(players[0].left).toBeGreaterThanOrEqual(12);
    for (let i = 1; i < count; i++) {
      expect(players[i].left - (players[i - 1].left + players[i - 1].width)).toBe(16);
    }
    const last = players[count - 1];
    expect(last.left + last.width).toBeLessThanOrEqual(viewport - 12);
  });
});
import { bannerScatterLayout as scatter } from "@/lib/bannerMultiLayout";
describe("bannerScatterLayout", () => {
  for (const shape of ["circle", "rectangle", "triangle"] as const) {
    it(`keeps phone players apart in ${shape}`, () => {
      const boxes = [0, 1, 2, 3].map((i) => scatter(390, 844, 4, i, shape));
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
        const A = boxes[a], B = boxes[b];
        const overlapX = A.left < B.left + B.width + 8 && B.left < A.left + A.width + 8;
        const overlapY = A.bottom < B.bottom + B.height + 8 && B.bottom < A.bottom + A.height + 8;
        expect(overlapX && overlapY).toBe(false);
      }
    });
  }
});

import { bannerVariedLayout as varied } from "@/lib/bannerMultiLayout";
describe("bannerVariedLayout", () => {
  for (const [vw, vh] of [[390, 844], [1280, 800]]) {
    it(`keeps 3 varied players inside margins and apart at ${vw}px`, () => {
      const b = [0, 1, 2].map((i) => varied(vw, vh, 3, i));
      expect(b.map((x) => x.shape)).toEqual(["rect", "circle", "square"]);
      expect(b[1].width).toBeGreaterThan(b[2].width);
      for (const x of b) { expect(x.left).toBeGreaterThanOrEqual(16); expect(x.left + x.width).toBeLessThanOrEqual(vw - 16); expect(x.top + x.height).toBeLessThanOrEqual(vh - 50); }
      for (let a = 0; a < 3; a++) for (let c = a + 1; c < 3; c++) {
        const A = b[a], B = b[c];
        expect(A.left < B.left + B.width + 8 && B.left < A.left + A.width + 8 && A.top < B.top + B.height + 8 && B.top < A.top + A.height + 8).toBe(false);
      }
    });
  }
});
