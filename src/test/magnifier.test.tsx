import { fireEvent, render, act, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MagnifierLens from '@/components/MagnifierLens';

describe('discreet wheel magnifier', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
  it('stays hidden until zooming and hides after inactivity', () => {
    const { container, getByText } = render(<><p>Trailer description</p><MagnifierLens /></>);
    const text = getByText('Trailer description');
    const lens = container.querySelector<HTMLElement>('.magnifier-lens');
    fireEvent.mouseMove(text, { clientX: 20, clientY: 20 });
    expect(lens?.style.opacity).toBe('0');
    fireEvent.wheel(text, { deltaY: -300 });
    expect(lens?.style.opacity).toBe('1');
    expect(Number(text.style.scale)).toBeGreaterThan(1);
    act(() => vi.advanceTimersByTime(900));
    expect(lens?.style.opacity).toBe('0');
  });
  it('preserves carousel transforms and restores prior styles on exit', () => {
    const { getByText } = render(<><p style={{ transform: 'translateX(20px)', scale: '1.1', transformOrigin: '20% 30%', zIndex: 7 }}>Card</p><input aria-label="Email" /><MagnifierLens /></>);
    const text = getByText('Card');
    fireEvent.mouseMove(text);
    fireEvent.wheel(text, { deltaY: -5000 });
    expect(text.style.scale).toBe('3');
    expect(text.style.transform).toBe('translateX(20px)');
    fireEvent.mouseMove(document.body);
    expect(text.style.scale).toBe('1.1');
    expect(text.style.transformOrigin).toBe('20% 30%');
    expect(text.style.zIndex).toBe('7');
  });
  it('does not intercept inputs or scroll the carousel while zooming', () => {
    const scroll = vi.fn();
    const { getByText, getByLabelText } = render(<><div onWheel={scroll}><p>Poster</p></div><input aria-label="Email" /><MagnifierLens /></>);
    fireEvent.mouseMove(getByText('Poster'));
    fireEvent.wheel(getByText('Poster'), { deltaY: -100 });
    expect(scroll).not.toHaveBeenCalled();
    const input = getByLabelText('Email');
    fireEvent.mouseMove(input);
    expect(fireEvent.wheel(input, { deltaY: 100 })).toBe(true);
  });
});