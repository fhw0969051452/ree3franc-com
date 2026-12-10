// Delegated pointer tilt for Actus glass cards: one listener, CSS variables only.
const SEL = ".news-compact-grid > a > .theme-panel-surface, .news-compact-grid > .contents > a > .theme-panel-surface, .news-compact-grid article.news-publication-card";
let installed = false;
export function installNewsCardTilt() {
  if (installed || typeof document === "undefined") return;
  installed = true;
  let current: HTMLElement | null = null;
  const reset = (el: HTMLElement) => { el.style.removeProperty("--tilt-x"); el.style.removeProperty("--tilt-y"); el.style.removeProperty("--glare-x"); el.style.removeProperty("--glare-y"); };
  document.addEventListener("pointermove", (e) => {
    const el = (e.target as Element | null)?.closest?.(SEL) as HTMLElement | null;
    if (current && current !== el) reset(current);
    current = el;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--tilt-x", `${(0.5 - y) * 14}deg`);
    el.style.setProperty("--tilt-y", `${(x - 0.5) * 14}deg`);
    el.style.setProperty("--glare-x", `${x * 100}%`);
    el.style.setProperty("--glare-y", `${y * 100}%`);
  }, { passive: true });
}
