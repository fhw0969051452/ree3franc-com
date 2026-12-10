import { useEffect, useRef, type ReactNode } from "react";

/** Horizontal rail of small cards that scrolls by itself, loops, and pauses on hover/touch. */
export default function AutoRail({ children, className = "", speed = 0.5, testId }: { children: ReactNode; className?: string; speed?: number; testId?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let paused = false, raf = 0, last = performance.now(), pos = el.scrollLeft;
    const pause = () => { paused = true; };
    const resume = () => { paused = false; pos = el.scrollLeft; };
    const tick = (now: number) => {
      const dt = Math.min(64, now - last); last = now;
      if (!paused && !document.hidden && el.scrollWidth > el.clientWidth + 4) {
        pos += speed * dt * 0.06;
        const half = el.scrollWidth / 2;
        if (pos >= half) pos -= half;
        el.scrollLeft = pos;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    el.addEventListener("pointerenter", pause); el.addEventListener("pointerleave", resume);
    el.addEventListener("touchstart", pause, { passive: true }); el.addEventListener("touchend", resume);
    el.addEventListener("focusin", pause); el.addEventListener("focusout", resume);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointerenter", pause); el.removeEventListener("pointerleave", resume); el.removeEventListener("touchstart", pause); el.removeEventListener("touchend", resume); el.removeEventListener("focusin", pause); el.removeEventListener("focusout", resume); };
  }, [speed]);
  // Content is rendered twice so the loop is seamless.
  return (
    <div ref={ref} className={`news-auto-rail news-compact-grid ${className}`} data-testid={testId}>
      {children}
      <div className="contents" aria-hidden="true">{children}</div>
    </div>
  );
}
