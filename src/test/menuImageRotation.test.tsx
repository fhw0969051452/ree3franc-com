import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ImageThemePicker } from "@/components/ImageThemePicker";
import { useMenuImageRotation } from "@/hooks/useMenuImageRotation";
import {
  applyImageTheme, readImageThemeCode, readMenuImageRotation, saveMenuImageDuration,
  saveImageTheme, saveMenuImageRotation,
} from "@/lib/imageMenuTheme";

describe("menu image rotation", () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    document.documentElement.removeAttribute("data-image-theme");
    document.documentElement.style.removeProperty("--rubric-polished-media");
    document.documentElement.style.removeProperty("--image-theme-url");
  });

  it("uses the supplied images by default and rotates after 77 seconds", () => {
    applyImageTheme();
    renderHook(useMenuImageRotation);
    expect(document.documentElement.dataset.imageTheme).toBe("GTG-01");
    act(() => vi.advanceTimersByTime(76_999));
    expect(readImageThemeCode()).toBe("GTG-01");
    act(() => vi.advanceTimersByTime(1));
    expect(readImageThemeCode()).toBe("GTG-02");
    expect(document.documentElement.dataset.imageTheme).toBe("GTG-02");
  });

  it("preserves a manual selection and supports independently changing the interval", () => {
    saveImageTheme("IMG-03");
    renderHook(useMenuImageRotation);
    expect(readMenuImageRotation()).toBe(false);
    act(() => vi.advanceTimersByTime(80_000));
    expect(readImageThemeCode()).toBe("IMG-03");
    act(() => { saveMenuImageDuration(5); saveMenuImageRotation(true); });
    expect(readImageThemeCode()).toBe("GTG-01");
    act(() => vi.advanceTimersByTime(5_000));
    expect(readImageThemeCode()).toBe("GTG-02");
    act(() => saveMenuImageRotation(false));
    act(() => vi.advanceTimersByTime(10_000));
    expect(readImageThemeCode()).toBe("GTG-02");
  });

  it("offers image choice, rotation and the existing import control", () => {
    render(<ImageThemePicker />);
    expect(screen.getByText("Mode libre : importer une image")).toBeInTheDocument();
    const durationInput = screen.getByLabelText("Durée du menu (secondes)");
    fireEvent.change(durationInput, { target: { value: "30" } });
    fireEvent.click(within(durationInput.closest("form")!).getByRole("button", { name: "OK" }));
    expect(localStorage.getItem("gtgwhte.menu-image-rotation-seconds")).toBe("30");
    fireEvent.click(screen.getByRole("button", { name: "GTG-03" }));
    expect(readImageThemeCode()).toBe("GTG-03");
    expect(readMenuImageRotation()).toBe(false);
    expect(screen.getByRole("button", { name: /Rotation des images du menu/ })).toHaveAttribute("aria-pressed", "false");
  });
});
