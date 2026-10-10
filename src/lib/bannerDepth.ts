/** Shared banner relief; CSS individual rotation preserves positioning transforms. */
export const BANNER_DEPTH_SELECTOR = '[data-banner-depth], .hero-capture-banner, .root-hero-banner, .hero-banner-3d, .trailer-inline-player';

export function bannerFlex(clientX: number, clientY: number, rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>, touch = false) {
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  const x = clamp(((clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2);
  const y = clamp(((clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2);
  return { axisX: -y, axisY: x, angle: Math.hypot(x, y) * (touch ? 3 : 7) };
}

let initialized = false;
export function initBannerDepth() {
  if (initialized) return;
  initialized = true;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active: HTMLElement | null = null;
  let frame = 0;
  let point: { x: number; y: number; touch: boolean } | null = null;
  const reset = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    active?.removeAttribute('data-banner-flexing');
    active?.style.removeProperty('--banner-flex-angle');
    active = null;
  };
  const find = (target: EventTarget | null) => target instanceof Element ? target.closest<HTMLElement>(BANNER_DEPTH_SELECTOR) : null;
  const apply = () => {
    frame = 0;
    if (!active || !point) return;
    const flex = bannerFlex(point.x, point.y, active.getBoundingClientRect(), point.touch);
    active.style.setProperty('--banner-flex-axis-x', `${flex.axisX}`);
    active.style.setProperty('--banner-flex-axis-y', `${flex.axisY || 0.001}`);
    active.style.setProperty('--banner-flex-angle', `${flex.angle}deg`);
    active.dataset.bannerFlexing = 'true';
  };
  const move = (event: PointerEvent) => {
    if (motion.matches || (event.buttons && event.type !== 'pointerdown') || (event.pointerType === 'touch' && event.type !== 'pointerdown')) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('button, a, input, select, textarea, [data-resize-handle], .trailer-resize')) { reset(); return; }
    const banner = find(target);
    if (banner !== active) { reset(); active = banner; }
    if (!active) return;
    point = { x: event.clientX, y: event.clientY, touch: event.pointerType === 'touch' };
    if (!frame) frame = requestAnimationFrame(apply);
  };
  document.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerdown', event => {
    // Never compete with the draggable/resizable floating shell.
    if (find(event.target)?.closest('[data-testid="footer-draggable-video"]')) { reset(); return; }
    if (event.pointerType === 'touch') move(event);
    else reset();
  }, { passive: true });
  document.addEventListener('pointerout', event => {
    if (active && event.target instanceof Node && active.contains(event.target) && (!(event.relatedTarget instanceof Node) || !active.contains(event.relatedTarget))) reset();
  }, { passive: true });
  document.addEventListener('pointerup', reset, { passive: true });
  document.addEventListener('pointercancel', reset, { passive: true });
  window.addEventListener('blur', reset);
  motion.addEventListener('change', reset);
}