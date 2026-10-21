import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { CrossfadeMedia } from '@/components/CrossfadeMedia';

vi.mock('@/lib/siteSound', () => ({ useSiteVideoRef: () => () => undefined }));
vi.mock('@/lib/premiumMediaPrefs', () => ({ useMediaPreferences: () => ({ tranquil: false, transition: 'slide', focal: {} }) }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe('Floating banner full video playback', () => {
  it('does not advance at 15 seconds: only the actual video end advances', () => {
    vi.useFakeTimers();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    const ended = vi.fn();
    const { container } = render(<CrossfadeMedia smoothFade id="clip" src="/clip.mp4" kind="video" playing onEnded={ended} />);
    const video = container.querySelector('video');
    if (!video) throw new Error('Missing video');
    Object.defineProperty(video, 'duration', { value: 18 });
    fireEvent.loadedData(video);
    act(() => vi.advanceTimersByTime(15000));
    expect(ended).not.toHaveBeenCalled();
    fireEvent.ended(video);
    expect(ended).toHaveBeenCalledTimes(1);
  });
  it('keeps the same decoded outgoing video until the next video is ready and its fade completes', () => {
    vi.useFakeTimers();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    const { container, rerender } = render(<CrossfadeMedia smoothFade id="a" src="/a.mp4" kind="video" playing />);
    const original = container.querySelector('video');
    if (!original) throw new Error('Missing first video');
    fireEvent.loadedData(original);
    rerender(<CrossfadeMedia smoothFade id="b" src="/b.mp4" kind="video" playing />);
    expect(container.querySelector('.premium-media-current')).toBe(original);
    const pending = container.querySelector('video.premium-media-pending');
    if (!pending) throw new Error('Missing replacement video');
    fireEvent.loadedData(pending);
    expect(container.querySelector('.premium-media-outgoing')).toBe(original);
    expect(container.querySelector('.premium-media-current')).toBe(pending);
    act(() => vi.advanceTimersByTime(800));
    expect(container.querySelector('.premium-media-outgoing')).toBe(original);
    act(() => vi.advanceTimersByTime(100));
    expect(container.querySelector('.premium-media-outgoing')).toBeNull();
  });
  it('starts the transition 0.6 s before the end, once, and ignores the later ended event', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    const near = vi.fn(); const ended = vi.fn();
    const { container } = render(<CrossfadeMedia smoothFade id="c" src="/c.mp4" kind="video" playing onNearEnd={near} onEnded={ended} />);
    const video = container.querySelector('video');
    if (!video) throw new Error('Missing video');
    Object.defineProperty(video, 'duration', { value: 10 });
    Object.defineProperty(video, 'paused', { value: false });
    Object.defineProperty(video, 'currentTime', { value: 9.5, writable: true });
    fireEvent.loadedData(video);
    await act(async () => { await new Promise(r => setTimeout(r, 80)); });
    expect(near).toHaveBeenCalledTimes(1);
    fireEvent.ended(video);
    expect(ended).not.toHaveBeenCalled();
  });
});