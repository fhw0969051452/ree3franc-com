import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";

type Item = { to: string; label: string; icon: LucideIcon };

/** Free two-way draggable 3D ring of rubrics (like the Monde video carousel). */
export function Rubrics3DCarousel({ items, onPick, isActive }: { items: Item[]; onPick: () => void; isActive: (to: string) => boolean }) {
  const [angle, setAngle] = useState(0);
  const [tilt, setTilt] = useState(-22);
  const drag = useRef<{ x: number; y: number; a: number; t: number; moved: boolean; v: number; last: number } | null>(null);
  const raf = useRef(0);
  const step = 360 / Math.max(items.length, 1);
  const radius = Math.max(140, Math.round((items.length * 92) / (2 * Math.PI)));

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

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
      className="rubrics-3d-stage"
      onPointerDown={(e) => { cancelAnimationFrame(raf.current); drag.current = { x: e.clientX, y: e.clientY, a: angle, t: tilt, moved: false, v: 0, last: e.clientX }; }}
      onPointerMove={(e) => {
        const d = drag.current; if (!d) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
        d.v = (e.clientX - d.last) * 0.5; d.last = e.clientX;
        setAngle(d.a + dx * 0.5);
        setTilt(Math.max(-35, Math.min(25, d.t - dy * 0.25)));
      }}
      onPointerUp={() => { const d = drag.current; drag.current = null; if (d?.moved) glide(d.v); }}
      onPointerLeave={() => { const d = drag.current; drag.current = null; if (d?.moved) glide(d.v); }}
      onClickCapture={(e) => { if (drag.current?.moved) e.preventDefault(); }}
      data-testid="rubrics-3d-carousel"
    >
      <div className="rubrics-3d-ring" style={{ transform: `scale(0.78) translateZ(-${radius}px) rotateX(${tilt}deg) rotateY(${angle}deg)` }}>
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
