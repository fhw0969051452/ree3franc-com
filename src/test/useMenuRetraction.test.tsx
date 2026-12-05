import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMenuRetraction } from "@/hooks/useMenuRetraction";

describe("menu retraction", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it("retracts without usage and reopens through its grip", () => {
    const { result } = renderHook(() => useMenuRetraction(() => true));
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.visible).toBe(false);
    act(() => result.current.reveal());
    expect(result.current.visible).toBe(true);
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.visible).toBe(false);
  });
  it("renews the inactivity timer during menu use", () => {
    const { result } = renderHook(() => useMenuRetraction(() => true));
    act(() => vi.advanceTimersByTime(4000));
    act(() => result.current.reveal());
    act(() => vi.advanceTimersByTime(4000));
    expect(result.current.visible).toBe(true);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.visible).toBe(false);
  });
  it("keeps active panels, keyboard focus and gestures usable", () => {
    let busy = true;
    const { result } = renderHook(() => useMenuRetraction(() => !busy));
    act(() => vi.advanceTimersByTime(10000));
    expect(result.current.visible).toBe(true);
    busy = false;
    act(() => vi.advanceTimersByTime(5000));
    expect(result.current.visible).toBe(false);
  });
});