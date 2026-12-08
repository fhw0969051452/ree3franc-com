export const MAX_BANNER_PROJECTIONS = 2;

export function bannerProjectionCount(availableVideos: number) {
  return Math.min(MAX_BANNER_PROJECTIONS, Math.max(0, Math.floor(availableVideos) - 1));
}

/** Fit the entire row before positioning players; never clamp cards independently. */
export function bannerMultiLayout(viewportWidth: number, count: number, index: number) {
  const gap = 16;
  const margin = 12;
  const total = Math.max(1, count);
  const width = Math.max(1, Math.min(340, Math.floor((viewportWidth - margin * 2 - (total - 1) * gap) / total)));
  const rowWidth = total * width + (total - 1) * gap;
  return {
    width,
    height: Math.round(width * 9 / 16),
    left: Math.round((viewportWidth - rowWidth) / 2) + index * (width + gap),
    bottom: viewportWidth < 768 ? 112 : 24,
  };
}

/** Reserve a clear strip below the floating banner while phone projections are open. */
export function bannerAboveProjections(viewportWidth: number, viewportHeight: number, count: number, bannerHeight: number, bannerTop: number) {
  if (viewportWidth >= 768 || count === 0) return { height: bannerHeight, top: bannerTop };
  const row = bannerMultiLayout(viewportWidth, count, 0);
  const bottomLimit = viewportHeight - row.bottom - row.height - 16;
  const height = Math.min(bannerHeight, Math.max(1, bottomLimit - 8));
  return { height, top: Math.max(8, Math.min(bannerTop, bottomLimit - height)) };
}
export type BannerScatterShape = "row" | "circle" | "rectangle" | "triangle";
export const BANNER_SCATTER_SHAPES: BannerScatterShape[] = ["row", "circle", "rectangle", "triangle"];

/** Point at fraction t (0..1) on a closed polygon perimeter. */
function onPolygon(points: Array<[number, number]>, t: number): [number, number] {
  const segs = points.map((p, i) => [p, points[(i + 1) % points.length]] as const);
  const lens = segs.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]));
  let d = (((t % 1) + 1) % 1) * lens.reduce((s, l) => s + l, 0);
  for (let i = 0; i < segs.length; i++) {
    if (d <= lens[i]) { const [a, b] = segs[i]; const k = lens[i] ? d / lens[i] : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
    d -= lens[i];
  }
  return points[0];
}

/** Spread players around the screen centre along a shape so neighbours never touch. */
export function bannerScatterLayout(vw: number, vh: number, count: number, index: number, shape: BannerScatterShape) {
  if (shape === "row") return bannerMultiLayout(vw, count, index);
  const margin = 12;
  const total = Math.max(1, count);
  const width = Math.round(Math.max(96, Math.min(240, vw * (vw < 768 ? 0.4 : 0.2), (vh * 0.3) * 16 / 9)));
  const height = Math.round(width * 9 / 16);
  const cx = vw / 2, cy = vh / 2;
  const rx = Math.max(0, cx - width / 2 - margin), ry = Math.max(0, cy - height / 2 - margin - (vw < 768 ? 56 : 0));
  const t = index / total;
  let x: number, y: number;
  if (shape === "circle") {
    const a = -Math.PI / 2 + t * Math.PI * 2;
    x = cx + rx * Math.cos(a); y = cy + ry * Math.sin(a);
  } else if (shape === "rectangle") {
    [x, y] = onPolygon([[cx - rx, cy - ry], [cx + rx, cy - ry], [cx + rx, cy + ry], [cx - rx, cy + ry]], t + 0.5 / total);
  } else {
    [x, y] = onPolygon([[cx, cy - ry], [cx + rx, cy + ry], [cx - rx, cy + ry]], index < 3 ? index / 3 : ((index - 3) * 2 + 1) / Math.max(2, (total - 3) * 2) / 3 + Math.floor(((index - 3) * 3) / Math.max(1, total - 3)) / 3);
  }
  return { width, height, left: Math.round(x - width / 2), bottom: Math.round(vh - y - height / 2) };
}

export type BannerVariedShape = "rect" | "circle" | "square";
const VARIED: Array<{ shape: BannerVariedShape; w: number; h: number }> = [
  { shape: "rect", w: 1, h: 9 / 16 },
  { shape: "circle", w: 0.8, h: 0.8 },
  { shape: "square", w: 0.42, h: 0.42 },
];

/** Centred cluster of varied shapes (medium rectangle, larger circle, smaller square) with safe side/bottom margins. */
export function bannerVariedLayout(vw: number, vh: number, count: number, index: number) {
  const phone = vw < 768;
  const side = phone ? 20 : 48, bottom = phone ? 120 : 56, top = phone ? 80 : 72, gap = phone ? 16 : 28;
  const items = Array.from({ length: Math.max(1, count) }, (_, i) => VARIED[i % VARIED.length]);
  const availW = vw - side * 2, availH = vh - top - bottom;
  // Row on desktop, column on phones; one unit scale fits the whole cluster.
  const along = items.reduce((s, it) => s + (phone ? it.h : it.w), 0);
  const across = Math.max(...items.map((it) => (phone ? it.w : it.h)));
  const gaps = gap * (items.length - 1);
  const unit = Math.max(40, Math.min(phone ? 240 : 360, phone ? (availH - gaps) / along : (availW - gaps) / along, (phone ? availW : availH) / across));
  let cursor = (phone ? top + (availH - (along * unit + gaps)) / 2 : side + (availW - (along * unit + gaps)) / 2);
  for (let i = 0; i < index; i++) cursor += (phone ? items[i].h : items[i].w) * unit + gap;
  const it = items[index] ?? items[0];
  const width = Math.round(it.w * unit), height = Math.round(it.h * unit);
  return phone
    ? { shape: it.shape, width, height, left: Math.round((vw - width) / 2), top: Math.round(cursor) }
    : { shape: it.shape, width, height, left: Math.round(cursor), top: Math.round(top + (availH - height) / 2) };
}
