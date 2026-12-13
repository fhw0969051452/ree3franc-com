import { afterEach, describe, expect, it } from 'vitest';
import { readStudioPalette } from '@/components/bots/studioPalette';
afterEach(() => { document.body.innerHTML = ''; });
describe('Studio initial palette', () => {
  it('starts white with valid scene colours before the page mounts', () => {
    const palette = readStudioPalette();
    expect(palette.white).toBe('#ffffff');
    expect(Object.values(palette).every(value => /^#[0-9a-f]{6}$/i.test(value))).toBe(true);
  });
  it('preserves configured scene colours once the page mounts', () => {
    const element = document.createElement('section');
    element.className = 'ai-hub-page';
    element.style.setProperty('--studio-white', '#fafafa');
    element.style.setProperty('--studio-cyan', '#123456');
    document.body.appendChild(element);
    expect(readStudioPalette().white).toBe('#fafafa');
    expect(readStudioPalette().cyan).toBe('#123456');
  });
});
