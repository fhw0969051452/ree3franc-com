export const MIN_ROTATION_SECONDS = 5;
export const MAX_ROTATION_SECONDS = 3600;

export function readRotationDuration(key: string, fallback: number): number {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const seconds = Number(raw);
    return Number.isInteger(seconds) && seconds >= MIN_ROTATION_SECONDS && seconds <= MAX_ROTATION_SECONDS ? seconds * 1000 : fallback;
  } catch {
    return fallback;
  }
}

export function saveRotationDuration(key: string, seconds: number, event: string): void {
  if (!Number.isInteger(seconds) || seconds < MIN_ROTATION_SECONDS || seconds > MAX_ROTATION_SECONDS) {
    throw new RangeError("Durée invalide");
  }
  localStorage.setItem(key, String(seconds));
  window.dispatchEvent(new Event(event));
}
