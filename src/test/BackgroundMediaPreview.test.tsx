import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import BackgroundMediaPreview from '@/components/BackgroundMediaPreview';
let visibility: (entries: { isIntersecting: boolean }[]) => void;
vi.stubGlobal('IntersectionObserver', class {
  constructor(callback: typeof visibility) { visibility = callback; }
  observe() {}
  disconnect() {}
});
afterEach(cleanup);
describe('on-demand background previews', () => {
  it('does not create a decoder before a requested preview and releases it offscreen', () => {
    const result = render(<BackgroundMediaPreview url="/preview.mp4" />);
    act(() => visibility([{ isIntersecting: true }]));
    expect(result.container.querySelector('video')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Lire l’aperçu' }));
    expect(result.container.querySelector('video')?.getAttribute('src')).toBe('/preview.mp4');
    act(() => visibility([{ isIntersecting: false }]));
    expect(result.container.querySelector('video')).toBeNull();
  });
});
