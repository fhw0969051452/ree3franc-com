import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import HelpBubble from "@/components/HelpBubble";

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("transient menu help", () => {
  const openHelp = () => {
    render(<HelpBubble label="Ambiance du site"><button>Ambiance</button></HelpBubble>);
    const button = screen.getByRole("button");
    vi.spyOn(button, "matches").mockReturnValue(true);
    fireEvent.focus(button);
    expect(screen.queryByRole("tooltip")).not.toBeNull();
    return button;
  };
  it("expires even when focus stays on the menu", () => {
    vi.useFakeTimers();
    openHelp();
    act(() => { vi.advanceTimersByTime(7000); });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
  it("dismisses when the visitor touches the page", () => {
    openHelp();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
  it("dismisses when the visitor scrolls", () => {
    openHelp();
    fireEvent.scroll(window);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
  it("does not reopen on touch-induced focus after tapping the tool", () => {
    const button = openHelp();
    fireEvent.pointerDown(button);
    vi.spyOn(button, "matches").mockReturnValue(false);
    fireEvent.focus(button);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});