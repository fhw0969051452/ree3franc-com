import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FOREGROUND_AUTO_HIDE_MS,
  FOREGROUND_WIDTH_MAX,
  FOREGROUND_WIDTH_MIN,
  cancelForegroundAutoHide,
  getForegroundBannerOffset,
  getForegroundBannerWidth,
  getForegroundCursor,
  getForegroundResumeIndex,
  getForegroundTakeoverStart,
  hideForegroundBanner,
  isForegroundBannerHidden,
  keepForegroundBanner,
  resetForegroundBannerSession,
  scheduleForegroundAutoHide,
  setForegroundBannerLayout,
  setForegroundBannerWidth,
  setForegroundCursor,
  showForegroundBanner,
} from "@/lib/foregroundBanner";

describe("bannière d'avant-plan", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    resetForegroundBannerSession();
  });
  afterEach(() => vi.useRealTimers());

  it("se masque seule après 10 secondes", () => {
    scheduleForegroundAutoHide();
    vi.advanceTimersByTime(FOREGROUND_AUTO_HIDE_MS - 1);
    expect(isForegroundBannerHidden()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(isForegroundBannerHidden()).toBe(true);
  });

  it("ne mémorise pas le masquage automatique d'une visite à l'autre", () => {
    scheduleForegroundAutoHide();
    vi.advanceTimersByTime(FOREGROUND_AUTO_HIDE_MS);
    expect(localStorage.getItem("central:foreground-banner:hidden:v1")).toBeNull();
  });

  it("annule le masquage quand on quitte l'accueil puis le relance au retour", () => {
    scheduleForegroundAutoHide();
    vi.advanceTimersByTime(4000);
    cancelForegroundAutoHide();
    vi.advanceTimersByTime(FOREGROUND_AUTO_HIDE_MS);
    expect(isForegroundBannerHidden()).toBe(false);
    scheduleForegroundAutoHide();
    vi.advanceTimersByTime(FOREGROUND_AUTO_HIDE_MS);
    expect(isForegroundBannerHidden()).toBe(true);
  });

  it("garde la fermeture manuelle et le retour rapide", () => {
    hideForegroundBanner();
    expect(isForegroundBannerHidden()).toBe(true);
    expect(localStorage.getItem("central:foreground-banner:hidden:v1")).toBe("1");
    showForegroundBanner();
    expect(isForegroundBannerHidden()).toBe(false);
  });

  it("ne remasque plus après un retour manuel", () => {
    showForegroundBanner();
    scheduleForegroundAutoHide();
    vi.advanceTimersByTime(FOREGROUND_AUTO_HIDE_MS * 2);
    expect(isForegroundBannerHidden()).toBe(false);
  });

  it("borne la largeur réglée et permet de revenir à la taille d'origine", () => {
    expect(getForegroundBannerWidth()).toBeNull();
    setForegroundBannerWidth(5);
    expect(getForegroundBannerWidth()).toBe(FOREGROUND_WIDTH_MIN);
    setForegroundBannerWidth(500);
    expect(getForegroundBannerWidth()).toBe(FOREGROUND_WIDTH_MAX);
    setForegroundBannerWidth(null);
    expect(getForegroundBannerWidth()).toBeNull();
  });

  it("transmet la position de lecture entre la bannière et le ruban", () => {
    setForegroundCursor(7);
    expect(getForegroundCursor()).toBe(7);
    setForegroundCursor(-3);
    expect(getForegroundCursor()).toBe(0);
  });

  it("le ruban démarre après la vidéo que la bannière affichait", () => {
    setForegroundCursor(4, "banner");
    expect(getForegroundTakeoverStart()).toBe(5);
  });

  it("la bannière reprend après la vidéo lue en fond, sinon là où elle s'était arrêtée", () => {
    setForegroundCursor(4, "banner");
    expect(getForegroundResumeIndex()).toBe(4);
    setForegroundCursor(9, "ribbon");
    expect(getForegroundResumeIndex()).toBe(10);
  });

  it("ne mémorise la taille et la place qu'au relâchement", () => {
    setForegroundBannerLayout({ width: 60, offset: { x: 40, y: -20 } }, false);
    expect(getForegroundBannerWidth()).toBe(60);
    expect(getForegroundBannerOffset()).toEqual({ x: 40, y: -20 });
    expect(localStorage.getItem("central:foreground-banner:width:v1")).toBeNull();
    setForegroundBannerLayout({ width: 60, offset: { x: 40, y: -20 } }, true);
    expect(localStorage.getItem("central:foreground-banner:width:v1")).toBe("60");
    expect(JSON.parse(localStorage.getItem("central:foreground-banner:offset:v1") || "null")).toEqual({ x: 40, y: -20 });
  });

  it("borne la largeur pendant le glissement", () => {
    setForegroundBannerLayout({ width: 500 }, false);
    expect(getForegroundBannerWidth()).toBe(FOREGROUND_WIDTH_MAX);
    setForegroundBannerLayout({ width: 1 }, false);
    expect(getForegroundBannerWidth()).toBe(FOREGROUND_WIDTH_MIN);
  });

  it("revient au centre quand la place enregistrée est illisible", () => {
    localStorage.setItem("central:foreground-banner:offset:v1", "pas du json");
    expect(getForegroundBannerOffset()).toEqual({ x: 0, y: 0 });
  });

  it("n'efface pas la bannière en plein geste", () => {
    scheduleForegroundAutoHide();
    vi.advanceTimersByTime(4000);
    keepForegroundBanner();
    vi.advanceTimersByTime(FOREGROUND_AUTO_HIDE_MS * 2);
    expect(isForegroundBannerHidden()).toBe(false);
  });
});
