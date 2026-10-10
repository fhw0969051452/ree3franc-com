import { beforeEach, describe, expect, it } from 'vitest';
import { decayVelocity, normalizedWheel } from '@/lib/carouselMotion';
import { getMediaPreferences, saveMediaPreferences, saveMediaFocal } from '@/lib/premiumMediaPrefs';

describe('device-local media preferences', () => {
  beforeEach(() => localStorage.clear());
  it('defaults to active playback and fade', () => {
    expect(getMediaPreferences()).toEqual({ tranquil: false, transition: 'fade', focal: {} });
  });
  it('persists quiet reading independently of focal points', () => {
    saveMediaFocal('one', { x: 150, y: -50 });
    saveMediaPreferences({ tranquil: true, transition: 'slide' });
    saveMediaFocal('two', { x: NaN, y: 70 });
    expect(getMediaPreferences()).toEqual({ tranquil: true, transition: 'slide', focal: { one: { x: 100, y: 0 }, two: { x: 50, y: 70 } } });
  });
  it('recovers from corrupt storage', () => {
    localStorage.setItem('central20158.media-preferences.v1', '{');
    expect(getMediaPreferences().transition).toBe('fade');
  });
});
describe('carousel inertia', () => {
  it('normalizes wheel units and bounds large movement', () => {
    expect(normalizedWheel(2, 1, 400)).toBe(32);
    expect(normalizedWheel(-2, 2, 400)).toBe(-240);
  });
  it('damps both directions independently of frame rate', () => {
    expect(decayVelocity(-100, .1)).toBeGreaterThan(-100);
    expect(decayVelocity(decayVelocity(100, .05), .05)).toBeCloseTo(decayVelocity(100, .1));
  });
});