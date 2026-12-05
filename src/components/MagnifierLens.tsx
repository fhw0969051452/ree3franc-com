import { useEffect, useRef, useState } from "react";

/**
 * Loupe ronde : suit le curseur au-dessus des cartes de bandes-annonces,
 * du carrousel et des textes. La roulette de la souris ajuste le grossissement
 * (zoom exponentiel borné, ancré sous le curseur). Double-clic : réinitialiser.
 * Préference persistante dans le navigateur (aucun service).
 */

const PREF_KEY = "magnifier-enabled";
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

const TARGET_SELECTOR = [
  "[data-magnify]",
  ".trailer-card",
  ".catalog-card",
  ".trailer-gallery-main",
  ".trailer-gallery-strip",
  "[class*='carousel'] img",
  "[class*='card'] img",
  "article",
  "img",
  "p",
  "h1",
  "h2",
  "h3",
].join(",");

const EXCLUDE_SELECTOR = [
  "#unpainted-media-control",
  "[data-rgb-exclude='true']",
  ".magnifier-lens",
  ".border-background-image",
  "input",
  "select",
  "textarea",
].join(",");

export const isMagnifierEnabled = () => {
  try {
    return localStorage.getItem(PREF_KEY) !== "off";
  } catch {
    return true;
  }
};

export const setMagnifierEnabled = (on: boolean) => {
  try {
    localStorage.setItem(PREF_KEY, on ? "on" : "off");
  } catch {
    /* stockage indisponible */
  }
  window.dispatchEvent(new CustomEvent("magnifier-toggle", { detail: on }));
};

const MagnifierLens = () => {
  const [enabled, setEnabled] = useState(isMagnifierEnabled);
  const lensRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef<HTMLElement | null>(null);
  const zoomRef = useRef(1);

  useEffect(() => {
    const onToggle = (e: Event) => setEnabled((e as CustomEvent<boolean>).detail !== false);
    window.addEventListener("magnifier-toggle", onToggle);
    return () => window.removeEventListener("magnifier-toggle", onToggle);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!fine) return; // loupe réservée à la souris

    const lens = lensRef.current;
    if (!lens) return;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let original: { scale: string; origin: string; zIndex: string } | null = null;
    const hideLens = () => {
      clearTimeout(hideTimer);
      lens.style.opacity = "0";
    };

    const applyZoom = () => {
      const el = targetRef.current;
      if (!el) return;
      el.style.transformOrigin = `${zoomRef.current === 1 ? "50% 50%" : el.dataset.magOrigin || "50% 50%"}`;
      el.style.scale = zoomRef.current === 1 ? original?.scale || "" : `${zoomRef.current}`;
      el.style.zIndex = zoomRef.current === 1 ? original?.zIndex || "" : "30";
    };

    const resetTarget = () => {
      const el = targetRef.current;
      if (el) {
        el.style.scale = original?.scale || "";
        el.style.transformOrigin = original?.origin || "";
        el.style.zIndex = original?.zIndex || "";
        delete el.dataset.magOrigin;
      }
      targetRef.current = null;
      zoomRef.current = 1;
      original = null;
      hideLens();
    };

    const onMove = (e: MouseEvent) => {
      lens.style.left = `${e.clientX}px`;
      lens.style.top = `${e.clientY}px`;

      const node = (e.target as HTMLElement | null)?.closest?.(TARGET_SELECTOR) as HTMLElement | null;
      const excluded = (e.target as HTMLElement | null)?.closest?.(EXCLUDE_SELECTOR);
      const posterMenu = document.documentElement.dataset.menuBarPosters === "on"
        && (e.target as HTMLElement | null)?.closest?.(".site-navbar");
      const next = node && !excluded && !posterMenu ? node : null;

      if (next !== targetRef.current) {
        resetTarget();
        targetRef.current = next;
        if (next) original = { scale: next.style.scale, origin: next.style.transformOrigin, zIndex: next.style.zIndex };
        lens.classList.toggle("magnifier-lens--active", Boolean(next));
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (document.documentElement.dataset.menuBarPosters === "on"
        && (e.target as HTMLElement | null)?.closest?.(".site-navbar")) return;
      const el = targetRef.current;
      if (!el) return;
      e.preventDefault();
      e.stopPropagation(); // Zoom must not also scroll the carousel underneath.
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoomRef.current * Math.exp(-dy * 0.0015)));
      zoomRef.current = next;
      const rect = el.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
      el.dataset.magOrigin = `${px}% ${py}%`;
      applyZoom();
      lens.style.setProperty("--magnifier-zoom", `"${next.toFixed(2)}"`);
      lens.style.opacity = "1";
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hideLens, 650);
    };

    const onDblClick = () => {
      resetTarget();
      lens.classList.remove("magnifier-lens--active");
    };

    const onLeave = () => {
      lens.style.opacity = "0";
      resetTarget();
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    window.addEventListener("dblclick", onDblClick);
    document.documentElement.addEventListener("mouseleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("wheel", onWheel, true);
      window.removeEventListener("dblclick", onDblClick);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("blur", onLeave);
      resetTarget();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={lensRef}
      className="magnifier-lens"
      aria-hidden="true"
      data-rgb-exclude="true"
    />
  );
};

export default MagnifierLens;
