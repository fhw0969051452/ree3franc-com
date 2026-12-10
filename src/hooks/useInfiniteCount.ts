import { useEffect, useRef, useState } from "react";

/** Grows a visible count by `step` whenever the sentinel nears the viewport, up to `total`. */
export function useInfiniteCount(total: number, step = 48, resetKey: unknown = null) {
  const [count, setCount] = useState(step);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { setCount(step); }, [resetKey, step]);
  useEffect(() => {
    const el = ref.current;
    if (!el || count >= total) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setCount((c) => Math.min(total, c + step));
    }, { rootMargin: "1200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [count, total, step]);
  return [Math.min(count, total), ref] as const;
}
