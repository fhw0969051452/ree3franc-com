import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Placement = "bottom" | "top" | "left" | "right";

interface HelpBubbleProps {
  /** Texte principal de la bulle d'aide */
  label: string;
  /** Petite phrase secondaire optionnelle */
  hint?: string;
  children: ReactNode;
  placement?: Placement;
  /** Affiche automatiquement la bulle une seule fois (mémorisé sur l'appareil) */
  autoShowKey?: string;
  autoShowDelayMs?: number;
  autoShowDurationMs?: number;
  className?: string;
}

const seenKeyPrefix = "lovanet:help-bubble:";

const HelpBubble = ({
  label,
  hint,
  children,
  placement = "bottom",
  autoShowKey,
  autoShowDelayMs = 1500,
  autoShowDurationMs = 7000,
  className,
}: HelpBubbleProps) => {
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const hideTimer = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

  const measure = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const gap = 12;
    let top = rect.bottom + gap;
    let left = rect.left + rect.width / 2;
    if (placement === "top") top = rect.top - gap;
    if (placement === "left") {
      top = rect.top + rect.height / 2;
      left = rect.left - gap;
    }
    if (placement === "right") {
      top = rect.top + rect.height / 2;
      left = rect.right + gap;
    }
    setCoords({ top, left });
  }, [placement]);

  const show = useCallback(() => {
    measure();
    setOpen(true);
    if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setOpen(false), autoShowDurationMs);
  }, [measure, autoShowDurationMs]);

  const hide = useCallback(() => {
    if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    hideTimer.current = null;
    setOpen(false);
  }, []);

  useEffect(() => () => {
    if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && anchorRef.current?.contains(event.target)) return;
      hide();
    };
    window.addEventListener("scroll", hide, true);
    window.addEventListener("touchmove", hide, { passive: true });
    window.addEventListener("pointerdown", onOutsidePointer, true);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("touchmove", hide);
      window.removeEventListener("pointerdown", onOutsidePointer, true);
      window.removeEventListener("resize", measure);
    };
  }, [open, measure, hide]);

  useEffect(() => {
    if (!autoShowKey) return;
    if (typeof window === "undefined") return;
    const storageKey = `${seenKeyPrefix}${autoShowKey}`;
    try {
      if (window.localStorage.getItem(storageKey) === "1") return;
    } catch {
      return;
    }
    const openTimer = window.setTimeout(() => {
      show();
      try {
        window.localStorage.setItem(storageKey, "1");
      } catch {
        /* stockage indisponible */
      }
    }, autoShowDelayMs);
    const closeTimer = window.setTimeout(() => setOpen(false), autoShowDelayMs + autoShowDurationMs);
    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(closeTimer);
    };
  }, [autoShowKey, autoShowDelayMs, autoShowDurationMs, show]);

  return (
    <>
      <span
        ref={anchorRef}
        className={className ? `help-bubble-anchor ${className}` : "help-bubble-anchor"}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") show(); }}
        onPointerLeave={hide}
        onFocusCapture={(event) => { if (event.target.matches(":focus-visible")) show(); }}
        onBlurCapture={hide}
        onPointerDown={hide}
        onClickCapture={hide}
      >
        {children}
      </span>
      {open &&
        coords &&
        createPortal(
          <div
            className="help-bubble"
            data-placement={placement}
            data-testid="help-bubble"
            role="tooltip"
            style={{ top: coords.top, left: coords.left }}
          >
            <span className="help-bubble-label">{label}</span>
            {hint && hint.trim() !== label.trim() && <span className="help-bubble-hint">{hint}</span>}
          </div>,
          document.body,
        )}
    </>
  );
};

export default HelpBubble;
