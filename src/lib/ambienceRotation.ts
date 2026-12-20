import { applyLegacyAmbience, SITE_AMBIENCES } from "@/lib/siteAmbiences";
import { readRotationDuration, saveRotationDuration } from "@/lib/rotationDuration";

export const AMBIENCE_ROTATION_KEY = "gtgwhte.ambience-rotation";
export const AMBIENCE_ROTATION_EVENT = "gtgwhte:ambience-rotation";
export const AMBIENCE_ROTATION_INTERVAL = 84_000;
const DURATION_KEY = "gtgwhte.ambience-rotation-seconds";
export const readAmbienceDuration = () => readRotationDuration(DURATION_KEY, AMBIENCE_ROTATION_INTERVAL);
export const saveAmbienceDuration = (seconds: number) => saveRotationDuration(DURATION_KEY, seconds, AMBIENCE_ROTATION_EVENT);

export function readAmbienceRotation(): boolean {
  try {
    return localStorage.getItem(AMBIENCE_ROTATION_KEY) !== "0";
  } catch {
    return true;
  }
}

export function saveAmbienceRotation(enabled: boolean): boolean {
  try {
    localStorage.setItem(AMBIENCE_ROTATION_KEY, enabled ? "1" : "0");
    window.dispatchEvent(new Event(AMBIENCE_ROTATION_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function rotateAmbience() {
  if (!SITE_AMBIENCES.length) return;
  const current = localStorage.getItem("lovanet.theme");
  const next = (SITE_AMBIENCES.findIndex((theme) => theme.id === current) + 1) % SITE_AMBIENCES.length;
  applyLegacyAmbience(SITE_AMBIENCES[next]);
}
