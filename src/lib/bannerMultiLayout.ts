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