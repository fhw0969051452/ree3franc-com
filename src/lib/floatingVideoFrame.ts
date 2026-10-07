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
  const handle = event.currentTarget;
  const pointerId = event.pointerId;
  handle.setPointerCapture(pointerId);
  document.body.dataset.videoResizing = "true";

  const move = (pointer: PointerEvent) => {
    const horizontalDelta = pointer.clientX - startX;
    const verticalDelta = (pointer.clientY - startY) * RATIO;
    const delta = Math.abs(horizontalDelta) >= Math.abs(verticalDelta) ? horizontalDelta : verticalDelta;
    const maxWidth = Math.max(
      minWidth,
      Math.min(
        window.innerWidth - EDGE_GAP * 2,
        (window.innerHeight - 64 - EDGE_GAP) * RATIO,
      ),
    );
    const w = clamp(origin.w + delta, minWidth, maxWidth);
    setFrame({ w,
      x: clamp(origin.x, EDGE_GAP, window.innerWidth - w - EDGE_GAP),
      y: clamp(origin.y, 64, window.innerHeight - w / RATIO - EDGE_GAP),
    });
  };

  const finish = () => {
    if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
    delete document.body.dataset.videoResizing;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", finish);
    window.removeEventListener("pointercancel", finish);
  };

  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", finish);
  window.addEventListener("pointercancel", finish);
}