import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, useLocation } from "react-router-dom";
import SiteModePicker from "@/components/SiteModePicker";

function CurrentPath() {
  const { pathname } = useLocation();
  return <output data-testid="current-path">{pathname}</output>;
}

function PickerHarness() {
  return (
    <MemoryRouter initialEntries={["/"]}>
      <SiteModePicker />
      <CurrentPath />
    </MemoryRouter>
  );
}

describe("SiteModePicker", () => {
  beforeEach(() => {
    localStorage.removeItem("lovanet:site-mode:v1");
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem("lovanet:site-mode:v1");
    document.documentElement.removeAttribute("data-site-mode");
    document.documentElement.style.removeProperty("--mode-accent");
    document.documentElement.style.removeProperty("--mode-secondary");
    document.documentElement.style.removeProperty("--mode-glow");
    document.documentElement.style.removeProperty("--mode-variant");
    vi.restoreAllMocks();
  });

  it("offers one unified category while keeping all 50 zone experiences", () => {
    render(<PickerHarness />);
    fireEvent.click(screen.getByTestId("site-mode-toggle"));

    expect(screen.getAllByTestId(/^site-mode-category-/)).toHaveLength(1);
    expect(screen.getAllByTestId(/^site-mode-option-/)).toHaveLength(50);
  });

  it("navigates through React Router as soon as a mode is selected", () => {
    render(<PickerHarness />);
    fireEvent.click(screen.getByTestId("site-mode-toggle"));
    fireEvent.click(screen.getByTestId("site-mode-option-cinema-2"));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/cinema");
    expect(screen.queryByTestId("site-mode-picker")).not.toBeInTheDocument();
  });

  it("opens from a scoped world action without adding a second visible trigger", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <SiteModePicker hideTrigger eventScope="monde" />
        <CurrentPath />
      </MemoryRouter>,
    );
    expect(screen.queryByTestId("site-mode-toggle")).not.toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new CustomEvent("lovanet:site-mode-open", { detail: { scope: "monde" } }));
    });

    expect(screen.getByTestId("site-mode-picker")).toBeInTheDocument();
  });
});
