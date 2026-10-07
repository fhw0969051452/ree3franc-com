import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";

type Item = { to: string; label: string; icon: LucideIcon };

/** Free two-way draggable 3D ring of rubrics (like the Monde video carousel). */
export function Rubrics3DCarousel({ items, onPick, isActive }: { items: Item[]; onPick: () => void; isActive: (to: string) => boolean }) {
  const [angle, setAngle] = useState(0);
  const [tilt, setTilt] = useState(-22);
  const [stageWidth, setStageWidth] = useState(420);
  const stageRef = useRef<HTMLDivElement>(null);
  const suppressClick = useRef(false);
  const drag = useRef<{ x: number; y: number; a: number; t: number; moved: boolean; v: number; last: number } | null>(null);
  const raf = useRef(0);
  const step = 360 / Math.max(items.length, 1);
  const baseRadius = Math.max(220, Math.round((items.length * 190) / (2 * Math.PI)));
  const radius = Math.max(baseRadius, stageWidth * 0.44);
  const scale = Math.min(1.2, Math.max(0.86, stageWidth / 780));

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => setStageWidth(entry.contentRect.width));
    observer.observe(stage);
    return () => { observer.disconnect(); cancelAnimationFrame(raf.current); };
  }, []);

  const glide = (v: number) => {
    cancelAnimationFrame(raf.current);
    const tick = () => {
      v *= 0.94;
      if (Math.abs(v) < 0.05) { setAngle((a) => Math.round(a / step) * step); return; }
      setAngle((a) => a + v);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };

  return (
    <div
      ref={stageRef}
      className="rubrics-3d-stage"
      onWheel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
        setAngle((current) => current - Math.sign(delta) * step * Math.min(2.2, Math.max(0.3, Math.abs(delta) / 80)));
      }}
      onPointerDown={(e) => { cancelAnimationFrame(raf.current); drag.current = { x: e.clientX, y: e.clientY, a: angle, t: tilt, moved: false, v: 0, last: e.clientX }; }}
      onPointerMove={(e) => {
        const d = drag.current; if (!d) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
        if (d.moved && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
        d.v = (e.clientX - d.last) * 0.5; d.last = e.clientX;
        setAngle(d.a + dx * 0.5);
        setTilt(Math.max(-35, Math.min(25, d.t - dy * 0.25)));
      }}
      onPointerUp={() => { const d = drag.current; drag.current = null; suppressClick.current = Boolean(d?.moved); if (d?.moved) glide(d.v); }}
      onPointerCancel={() => { drag.current = null; suppressClick.current = true; }}
      onPointerLeave={() => { const d = drag.current; drag.current = null; suppressClick.current = Boolean(d?.moved); if (d?.moved) glide(d.v); }}
      onClickCapture={(e) => { if (suppressClick.current) { e.preventDefault(); e.stopPropagation(); suppressClick.current = false; } }}
      data-testid="rubrics-3d-carousel"
    >
      <div className="rubrics-3d-ring" style={{ transform: `scale(${scale}) translateZ(-${radius}px) rotateX(${tilt}deg) rotateY(${angle}deg)` }}>
        {items.map((item, i) => {
          const Icon = item.icon;
          return (
            item.to.endsWith(".html") ? (
              <a key={item.to} href={item.to} draggable={false} onClick={onPick} className="rubrics-3d-card capture-pill" style={{ transform: `rotateY(${i * step}deg) translateZ(${radius}px)` }}>
                <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span className="capture-pill-text">{item.label}</span>
              </a>
            ) : (
            <Link
              key={item.to}
              to={item.to}
              draggable={false}
              onClick={onPick}
              aria-current={isActive(item.to) ? "page" : undefined}
              className="rubrics-3d-card capture-pill"
              style={{ transform: `rotateY(${i * step}deg) translateZ(${radius}px)` }}
            >
              <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
              <span className="capture-pill-text">{item.label}</span>
            </Link>
            )
          );
        })}
      </div>
    </div>
  );
}
