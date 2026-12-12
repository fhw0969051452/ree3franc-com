import { describe, expect, it } from 'vitest';
import { bannerFlex } from '@/lib/bannerDepth';
import { clampFooterBannerBox, FOOTER_BANNER_BOX_KEY, FOOTER_BANNER_SIZE_KEY, footerBannerPreset, getFooterBannerSize, setFooterBannerSize } from '@/lib/footerBannerPrefs';

describe('banner relief', () => {
  const rect = { left: 0, top: 0, width: 400, height: 200 };
  it('rests at the centre and flexes both directions', () => {
    expect(bannerFlex(200, 100, rect).angle).toBe(0);
    expect(bannerFlex(400, 0, rect).axisY).toBe(1);
    expect(bannerFlex(0, 200, rect).axisY).toBe(-1);
  });
  it('bounds motion and softens touch', () => {
    expect(bannerFlex(9999, 9999, rect).angle).toBeLessThan(10);
    expect(bannerFlex(400, 0, rect, true).angle).toBeLessThan(5);
  });
  it('reduces the mobile preset and preserves manual resizing', () => {
    const original = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    expect(footerBannerPreset('normal').width).toBe(320);
    expect(footerBannerPreset('compact').width).toBe(280);
    expect(clampFooterBannerBox({ width: 360, height: 230 }).width).toBe(360);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: original });
  });
  it('defaults to the compact player but preserves a saved normal size', () => {
    localStorage.removeItem(FOOTER_BANNER_SIZE_KEY);
    localStorage.removeItem(FOOTER_BANNER_BOX_KEY);
    expect(getFooterBannerSize()).toBe('compact');
    localStorage.setItem(FOOTER_BANNER_SIZE_KEY, 'normal');
    expect(getFooterBannerSize()).toBe('compact');
    setFooterBannerSize('normal');
    expect(getFooterBannerSize()).toBe('normal');
  });
});