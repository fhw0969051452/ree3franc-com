import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { GeneratedBackgroundSlideshow } from '@/components/GeneratedBackgroundSlideshow';
import { getConfiguredBackgroundScenes } from '@/lib/backgroundSlideshowConfig';
import { setSelectedVideoIds } from '@/lib/backgroundVideoSelection';

const state = vi.hoisted(() => ({ scenes: [
  { id: 'a', url: '/a.mp4', poster: '', theme: 'voiture' },
  { id: 'b', url: '/b.mp4', poster: '', theme: 'heros' },
  { id: 'c', url: '/c.mp4', poster: '', theme: 'ville' },
] }));
vi.mock('@/lib/backgroundSlideshowConfig', () => ({
  BACKGROUND_SLIDESHOW_EVENT: 'test-list-change',
  getConfiguredBackgroundScenes: vi.fn(() => state.scenes),
  loadBackgroundSlideshowConfig: vi.fn(),
}));
vi.mock('@/lib/siteSound', () => ({ registerSiteVideo: () => () => {}, SOUND_PRIORITY: { background: 1 } }));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  state.scenes = ['a', 'b', 'c'].map(id => ({ id, url: `/${id}.mp4`, poster: '', theme: id }));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });

function setup() {
  const result = render(<GeneratedBackgroundSlideshow suspended={false} />);
  const active = result.getByTestId('animated-full-background') as HTMLVideoElement;
  const incoming = result.getByTestId('next-full-background') as HTMLVideoElement;
  Object.defineProperties(active, {
    duration: { value: 270, configurable: true },
    currentTime: { value: 269.5, writable: true },
    ended: { value: false, configurable: true },
  });
  Object.defineProperty(incoming, 'readyState', { value: 2 });
  return { ...result, active, incoming };
}

describe('Background clips play to completion', () => {
  it('renews the order at the complete cycle boundary while retaining the last decoded clip', () => {
    const { active, incoming, getByTestId } = setup();
    active.currentTime = 270;
    Object.defineProperty(active, 'ended', { value: true });
    fireEvent.ended(active);
    act(() => vi.advanceTimersByTime(800));
    expect(getConfiguredBackgroundScenes).not.toHaveBeenCalledWith(true);
    const last = getByTestId('next-full-background') as HTMLVideoElement;
    Object.defineProperty(last, 'readyState', { value: 2 });
    Object.defineProperties(incoming, { duration: { value: 15 }, currentTime: { value: 15 }, ended: { value: true } });
    state.scenes = [state.scenes[0], state.scenes[2], state.scenes[1]];
    fireEvent.ended(incoming);
    act(() => vi.advanceTimersByTime(800));
    expect(getConfiguredBackgroundScenes).toHaveBeenCalledWith(true);
    expect(getByTestId('animated-full-background')).toBe(last);
    expect(getByTestId('animated-full-background').getAttribute('data-scene')).toBe('c');
    expect(getByTestId('next-full-background').getAttribute('data-scene')).toBe('a');
  });
  it('pauses the current decoder and resumes the same video when suspended changes', () => {
    const { active, rerender } = setup();
    const time = active.currentTime;
    vi.mocked(active.pause).mockClear();
    rerender(<GeneratedBackgroundSlideshow suspended={true} />);
    expect(active.pause).toHaveBeenCalled();
    expect(active.currentTime).toBe(time);
    vi.mocked(active.play).mockClear();
    rerender(<GeneratedBackgroundSlideshow suspended={false} />);
    expect(active.play).toHaveBeenCalled();
    expect(active.currentTime).toBe(time);
  });
  it('does not start the incoming video if playback is paused during a fade', () => {
    const { active, incoming, rerender } = setup();
    active.currentTime = 270;
    Object.defineProperty(active, 'ended', { value: true });
    fireEvent.ended(active);
    rerender(<GeneratedBackgroundSlideshow suspended={true} />);
    vi.mocked(incoming.play).mockClear();
    act(() => vi.advanceTimersByTime(800));
    expect(incoming.play).not.toHaveBeenCalled();
  });
  it('does not cut the last half-second even on an early ended event or watchdog tick', () => {
    const { active, getByTestId } = setup();
    Object.defineProperty(active, 'ended', { value: true, configurable: true });
    fireEvent.ended(active);
    act(() => vi.advanceTimersByTime(6000));
    expect(getByTestId('animated-full-background')).toBe(active);
  });
  it('waits for the real end, keeps the next clip paused at zero during the 800ms fade, then starts it', () => {
    const { active, incoming, getByTestId } = setup();
    active.currentTime = 270;
    Object.defineProperty(active, 'ended', { value: true });
    fireEvent.ended(active);
    expect(incoming.currentTime).toBe(0);
    expect(getByTestId('animated-full-background')).toBe(active);
    act(() => vi.advanceTimersByTime(799));
    expect(getByTestId('animated-full-background')).toBe(active);
    act(() => vi.advanceTimersByTime(1));
    expect(getByTestId('animated-full-background')).toBe(incoming);
    expect(incoming.play).toHaveBeenCalled();
  });
  it('does not skip an unfinished clip after repeated decoding errors', () => {
    const { active, getByTestId } = setup();
    fireEvent.error(active);
    fireEvent.error(active);
    act(() => vi.advanceTimersByTime(900));
    expect(getByTestId('animated-full-background')).toBe(active);
  });
  it('does not replace a playing clip when the shared list removes it', () => {
    const { active, getByTestId } = setup();
    state.scenes = state.scenes.filter(scene => scene.id !== 'a');
    act(() => window.dispatchEvent(new Event('test-list-change')));
    expect(getByTestId('animated-full-background')).toBe(active);
    active.currentTime = 270;
    Object.defineProperty(active, 'ended', { value: true });
    fireEvent.ended(active);
    act(() => vi.advanceTimersByTime(800));
    expect(getByTestId('animated-full-background').getAttribute('data-scene')).toBe('b');
  });
  it('applies a visitor selection after the current transition without cutting a clip', () => {
    const { active, incoming, getByTestId } = setup();
    act(() => setSelectedVideoIds('fr', ['c']));
    expect(getByTestId('animated-full-background')).toBe(active);
    active.currentTime = 270;
    Object.defineProperty(active, 'ended', { value: true });
    fireEvent.ended(active);
    act(() => vi.advanceTimersByTime(800));
    expect(getByTestId('animated-full-background')).toBe(incoming);
    expect(getByTestId('next-full-background')).toHaveAttribute('data-scene', 'c');
  });
  it('does not advance when the duration is unknown', () => {
    const { active, getByTestId } = setup();
    Object.defineProperties(active, { duration: { value: NaN }, ended: { value: true } });
    fireEvent.ended(active);
    act(() => vi.advanceTimersByTime(900));
    expect(getByTestId('animated-full-background')).toBe(active);
  });
});