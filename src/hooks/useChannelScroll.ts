import { useEffect, useRef } from 'react';

/** Native touch momentum, wheel navigation and mouse dragging without a scrollbar. */
export function useChannelScroll(axis: 'horizontal' | 'vertical') {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const horizontal = axis === 'horizontal';
    let start: number | null = null;
    let origin = 0;
    let dragged = false;
    const position = (event: PointerEvent) => horizontal ? event.clientX : event.clientY;
    const down = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      start = position(event);
      origin = horizontal ? element.scrollLeft : element.scrollTop;
      dragged = false;
    };
    const move = (event: PointerEvent) => {
      if (start === null) return;
      const distance = position(event) - start;
      if (!dragged && Math.abs(distance) < 6) return;
      dragged = true;
      element.setPointerCapture(event.pointerId);
      if (horizontal) element.scrollLeft = origin - distance;
      else element.scrollTop = origin - distance;
    };
    const up = (event: PointerEvent) => {
      start = null;
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    };
    const click = (event: MouseEvent) => {
      if (!dragged) return;
      event.preventDefault();
      event.stopPropagation();
      dragged = false;
    };
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      const maximum = horizontal ? element.scrollWidth - element.clientWidth : element.scrollHeight - element.clientHeight;
      if (maximum <= 0) return;
      const raw = horizontal && Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const delta = raw * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1);
      event.preventDefault();
      event.stopPropagation();
      if (horizontal) element.scrollLeft += delta;
      else element.scrollTop += delta;
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('click', click, true);
    element.addEventListener('wheel', wheel, { passive: false });
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('click', click, true);
      element.removeEventListener('wheel', wheel);
    };
  }, [axis]);
  return ref;
}