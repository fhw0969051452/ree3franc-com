import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StudioHubTour } from "@/components/StudioHubTour";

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
  CentralWorldDistricts: ({ onSelectCategory }: { onSelectCategory?: (categoryId: string) => void }) => (
    <button type="button" data-testid="studio-hub-scene-select" onClick={() => onSelectCategory?.("cinema")}>
      select scene hub
    </button>
  ),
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

describe("StudioHubTour", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("starts on a random hub and auto-selects a different hub every 30 seconds", () => {
    vi.spyOn(Math, "random").mockReturnValueOnce(0.6).mockReturnValueOnce(0);
    render(<StudioHubTour />);

    expect(screen.getByTestId("studio-hub-tour-racing")).toHaveAttribute("aria-pressed", "true");
    act(() => vi.advanceTimersByTime(30_000));
    expect(screen.getByTestId("studio-hub-tour-gaming")).toHaveAttribute("aria-pressed", "true");
  });

  it("keeps a manually selected hub until automatic scrolling is resumed", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    render(<StudioHubTour />);

    fireEvent.click(screen.getByTestId("studio-hub-tour-cinema"));
    expect(screen.getByTestId("studio-hub-rotation-toggle")).toHaveAttribute("aria-pressed", "false");
    act(() => vi.advanceTimersByTime(60_000));
    expect(screen.getByTestId("studio-hub-tour-cinema")).toHaveAttribute("aria-pressed", "true");
  });

  it("uses scene clicks to select a hub and removes the gray status caption", () => {
    render(<StudioHubTour />);

    fireEvent.click(screen.getByTestId("studio-hub-scene-select"));
    expect(screen.getByTestId("studio-hub-tour-cinema")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("studio-hub-rotation-toggle")).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByText("Hub à l’écran")).not.toBeInTheDocument();
  });
});
