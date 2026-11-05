import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SOUND_PRIORITY,
  getSiteSoundEnabled,
  registerSiteVideo,
  setSiteSoundEnabled,
  unlockSiteSound,
} from "@/lib/siteSound";

const makeVideo = () => {
  const video = document.createElement("video");
  document.body.appendChild(video);
  video.muted = true;
  Object.defineProperty(video, "paused", { configurable: true, value: false });
  return video;
};

describe("son des vidéos du site", () => {
  const cleanups: Array<() => void> = [];
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    unlockSiteSound();
  });
  afterEach(() => {
    cleanups.splice(0).forEach((fn) => fn());
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("est actif par défaut", () => {
    expect(getSiteSoundEnabled()).toBe(true);
    const video = makeVideo();
    cleanups.push(registerSiteVideo(video, SOUND_PRIORITY.ribbon));
    expect(video.muted).toBe(false);
  });

  it("ne rend audible qu'une seule vidéo, la plus prioritaire", () => {
    const ribbon = makeVideo();
    const floating = makeVideo();
    const foreground = makeVideo();
    cleanups.push(registerSiteVideo(ribbon, SOUND_PRIORITY.ribbon));
    cleanups.push(registerSiteVideo(floating, SOUND_PRIORITY.floatingBanner));
    cleanups.push(registerSiteVideo(foreground, SOUND_PRIORITY.foregroundBanner));
    expect([ribbon.muted, floating.muted, foreground.muted]).toEqual([true, true, false]);
  });

  it("redonne le son à la vidéo suivante quand la prioritaire disparaît", () => {
    const ribbon = makeVideo();
    const foreground = makeVideo();
    cleanups.push(registerSiteVideo(ribbon, SOUND_PRIORITY.ribbon));
    const stop = registerSiteVideo(foreground, SOUND_PRIORITY.foregroundBanner);
    expect(ribbon.muted).toBe(true);
    stop();
    expect(ribbon.muted).toBe(false);
  });

  it("coupe et rétablit rapidement le son, réglage mémorisé", () => {
    const video = makeVideo();
    cleanups.push(registerSiteVideo(video, SOUND_PRIORITY.ribbon));
    setSiteSoundEnabled(false);
    expect(video.muted).toBe(true);
    expect(localStorage.getItem("central:site-sound:v1")).toBe("0");
    setSiteSoundEnabled(true);
    expect(video.muted).toBe(false);
  });

  it("rend audible le nouveau fond plutôt que les bannières sans mélanger les pistes", () => {
    const floating = makeVideo();
    const background = makeVideo();
    cleanups.push(registerSiteVideo(floating, SOUND_PRIORITY.floatingBanner));
    cleanups.push(registerSiteVideo(background, SOUND_PRIORITY.background));
    expect(background.muted).toBe(false);
    expect(background.volume).toBe(1);
    expect(floating.muted).toBe(true);
    setSiteSoundEnabled(false);
    expect(background.muted).toBe(true);
  });

  it("repasse en muet si le navigateur refuse le son", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValueOnce(new Error("blocked")).mockResolvedValue(undefined);
    const video = makeVideo();
    cleanups.push(registerSiteVideo(video, SOUND_PRIORITY.ribbon));
    await Promise.resolve();
    await Promise.resolve();
    expect(video.muted).toBe(true);
  });
});
