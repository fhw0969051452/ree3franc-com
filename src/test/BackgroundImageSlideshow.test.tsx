import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { BackgroundImageSlideshow } from '@/components/BackgroundImageSlideshow';

const images = [
  { id: 'one', label: 'One', url: '/one.webp', mediaType: 'image' as const },
  { id: 'two', label: 'Two', url: '/two.webp', mediaType: 'image' as const },
  { id: 'three', label: 'Three', url: '/three.webp', mediaType: 'image' as const },
];

beforeEach(() => vi.useFakeTimers());
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('BackgroundImageSlideshow', () => {
  it('cycles selected images every eight seconds and wraps without repeating the last image', () => {
    const { getByTestId } = render(
      <BackgroundImageSlideshow images={images} fallbackUrl="/fallback.jpg" paused={false} />,
    );
    const background = getByTestId('paused-still-background');
    expect(background).toHaveAttribute('src', '/one.webp');

    act(() => vi.advanceTimersByTime(7999));
    expect(background).toHaveAttribute('src', '/one.webp');
    act(() => vi.advanceTimersByTime(1));
    expect(getByTestId('paused-still-background')).toHaveAttribute('src', '/two.webp');
    act(() => vi.advanceTimersByTime(16000));
    expect(getByTestId('paused-still-background')).toHaveAttribute('src', '/one.webp');
  });

  it('keeps the background still while paused and uses the fallback when no images are selected', () => {
    const { getByTestId, rerender } = render(
      <BackgroundImageSlideshow images={images} fallbackUrl="/fallback.jpg" paused />,
    );
    act(() => vi.advanceTimersByTime(16000));
    expect(getByTestId('paused-still-background')).toHaveAttribute('src', '/one.webp');

    rerender(<BackgroundImageSlideshow images={[]} fallbackUrl="/fallback.jpg" paused={false} />);
    expect(getByTestId('paused-still-background')).toHaveAttribute('src', '/fallback.jpg');
    act(() => vi.advanceTimersByTime(16000));
    expect(getByTestId('paused-still-background')).toHaveAttribute('src', '/fallback.jpg');
  });

  it('uses the requested 80-second interval independently of video playback', () => {
    const { getByTestId, rerender } = render(
      <BackgroundImageSlideshow images={images} fallbackUrl="/fallback.jpg" paused={false} intervalMs={80000} />,
    );
    act(() => vi.advanceTimersByTime(79999));
    expect(getByTestId('paused-still-background')).toHaveAttribute('src', '/one.webp');
    act(() => vi.advanceTimersByTime(1));
    expect(getByTestId('paused-still-background')).toHaveAttribute('src', '/two.webp');
    rerender(<BackgroundImageSlideshow images={images} fallbackUrl="/fallback.jpg" paused intervalMs={80000} />);
    act(() => vi.advanceTimersByTime(160000));
    expect(getByTestId('paused-still-background')).toHaveAttribute('src', '/two.webp');
  });
});
