import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AMBIENCE_ROTATION_INTERVAL, readAmbienceRotation, saveAmbienceDuration, saveAmbienceRotation } from "@/lib/ambienceRotation";
import { SITE_AMBIENCES } from "@/lib/siteAmbiences";
import { useAmbienceRotation } from "@/hooks/useAmbienceRotation";

describe("automatic ambience rotation", () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); localStorage.clear(); });

  it("starts enabled and changes palette after exactly 84 seconds", () => {
    renderHook(useAmbienceRotation);
    expect(readAmbienceRotation()).toBe(true);
    act(() => vi.advanceTimersByTime(AMBIENCE_ROTATION_INTERVAL - 1));
    expect(localStorage.getItem("lovanet.theme")).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(localStorage.getItem("lovanet.theme")).toBe(SITE_AMBIENCES[0].id);
  });

  it("stops and persists the disabled preference", () => {
    renderHook(useAmbienceRotation);
    act(() => { expect(saveAmbienceRotation(false)).toBe(true); });
    act(() => vi.advanceTimersByTime(AMBIENCE_ROTATION_INTERVAL * 2));
    expect(localStorage.getItem("lovanet.theme")).toBeNull();
    expect(readAmbienceRotation()).toBe(false);
  });

  it("uses the independently configured interval", () => {
    renderHook(useAmbienceRotation);
    act(() => saveAmbienceDuration(5));
    act(() => vi.advanceTimersByTime(4_999));
    expect(localStorage.getItem("lovanet.theme")).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(localStorage.getItem("lovanet.theme")).toBe(SITE_AMBIENCES[0].id);
  });
});
