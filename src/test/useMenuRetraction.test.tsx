import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MENU_POPOVER_SELECTOR } from "@/components/menuPopoverPosition";
import { MENU_RETRACT_DELAY_MS, useMenuRetraction } from "@/hooks/useMenuRetraction";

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
  it("uses the shared short idle delay in the site menu", () => {
    const { result } = renderHook(() => useMenuRetraction(() => true, MENU_RETRACT_DELAY_MS));
    act(() => vi.advanceTimersByTime(MENU_RETRACT_DELAY_MS - 1));
    expect(result.current.visible).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.visible).toBe(false);
  });
  it.each(["site-ambience-options", "mobile-menu-skin-panel", "background-video-carousel", "site-mode-picker"])("does not retract while the %s portal is open", (id) => {
    const panel = document.createElement("div");
    panel.dataset.testid = id;
    document.body.append(panel);
    const { result } = renderHook(() => useMenuRetraction(() => !document.querySelector(MENU_POPOVER_SELECTOR), MENU_RETRACT_DELAY_MS));
    act(() => vi.advanceTimersByTime(MENU_RETRACT_DELAY_MS * 2));
    expect(result.current.visible).toBe(true);
    panel.remove();
    act(() => vi.advanceTimersByTime(MENU_RETRACT_DELAY_MS));
    expect(result.current.visible).toBe(false);
  });

});
