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
  }, [measure]);

  const hide = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => measure();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open, measure]);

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
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocusCapture={show}
        onBlurCapture={hide}
        onPointerDown={hide}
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
