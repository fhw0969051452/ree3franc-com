export function decayVelocity(velocity: number, seconds: number) {
  return velocity * Math.exp(-5.5 * Math.max(0, seconds));
}
export function normalizedWheel(delta: number, mode: number, height: number) {
  return Math.max(-240, Math.min(240, delta * (mode === 1 ? 16 : mode === 2 ? height : 1)));
}