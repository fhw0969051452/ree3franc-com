import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import CentralWorldHubTour from "@/pages/CentralWorldHubTour";

vi.mock("@react-three/fiber", () => ({
  Canvas: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  useThree: () => ({
    camera: {
      position: { set: vi.fn() },
      lookAt: vi.fn(),
    },
  }),
}));

vi.mock("@react-three/drei", () => ({ OrbitControls: () => null }));
vi.mock("@/components/bots/CentralWorldDistricts", () => ({
  CentralWorldDistricts: () => null,
  getCentralWorldDistrictTarget: () => [0, 8, 0],
}));
vi.mock("@/components/bots/studioPalette", () => ({
  readStudioPalette: () => ({ white: "#fff", stone: "#888", cyan: "#0ff", rose: "#f0f" }),
}));
vi.mock("@/contexts/LocaleContext", () => ({ useLocale: () => ({ locale: "fr" }) }));
vi.mock("@/hooks/useMobileOptimization", () => ({
  useMobileOptimization: () => ({
    threeDSettings: { shadows: false, dpr: 1, antialias: false },
    shouldDisableHeavyEffects: true,
  }),
}));
vi.mock("@/components/PageShell", () => ({
  PageShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

describe("CentralWorldHubTour", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("rotates the focused hub every 30 seconds and stops when paused", () => {
    render(
      <MemoryRouter>
        <CentralWorldHubTour />
      </MemoryRouter>,
    );

    expect(screen.getByTestId("monde-hub-tour-gaming")).toHaveAttribute("aria-pressed", "true");
    act(() => vi.advanceTimersByTime(30_000));
    expect(screen.getByTestId("monde-hub-tour-cinema")).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByTestId("monde-hub-tour-toggle"));
    act(() => vi.advanceTimersByTime(60_000));
    expect(screen.getByTestId("monde-hub-tour-cinema")).toHaveAttribute("aria-pressed", "true");
  });
});
