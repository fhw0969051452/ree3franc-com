import type { Dispatch, PointerEvent as ReactPointerEvent, SetStateAction } from "react";

export type FloatingVideoFrame = { x: number; y: number; w: number };

const RATIO = 16 / 9;
const EDGE_GAP = 12;

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(Math.max(value, minimum), maximum);

export function startFloatingVideoResize(
  event: ReactPointerEvent,
  frame: FloatingVideoFrame | null,
  setFrame: Dispatch<SetStateAction<FloatingVideoFrame | null>>,
) {
  if (!frame) return;
  event.preventDefault();
  event.stopPropagation();

  const startX = event.clientX;
  const startY = event.clientY;
  const origin = frame;
  const minWidth = Math.min(320, Math.max(220, window.innerWidth - EDGE_GAP * 2));

  const move = (pointer: PointerEvent) => {
    const horizontalDelta = pointer.clientX - startX;
    const verticalDelta = (pointer.clientY - startY) * RATIO;
    const delta = Math.abs(horizontalDelta) >= Math.abs(verticalDelta) ? horizontalDelta : verticalDelta;
    const maxWidth = Math.max(
      minWidth,
      Math.min(
        window.innerWidth - origin.x - EDGE_GAP,
        (window.innerHeight - origin.y - EDGE_GAP) * RATIO,
      ),
    );
    setFrame({ ...origin, w: clamp(origin.w + delta, minWidth, maxWidth) });
  };

  const finish = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", finish);
    window.removeEventListener("pointercancel", finish);
  };

  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", finish);
  window.addEventListener("pointercancel", finish);
}