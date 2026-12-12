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

  it("shows all ten ordered zones but only the selected zone's five versions", () => {
    render(<PickerHarness />);
    fireEvent.click(screen.getByTestId("site-mode-toggle"));

    expect(screen.getAllByTestId(/^site-mode-category-/)).toHaveLength(1);
    expect(screen.getAllByTestId(/^site-mode-zone-(gaming|cinema|music|sport|pets|exploration|racing|anime|nature|creation)$/))
      .toHaveLength(10);
    expect(screen.getAllByTestId(/^site-mode-option-/)).toHaveLength(5);
    expect(screen.getByTestId("site-mode-zone-gaming")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("site-mode-zone-cinema")).toHaveAttribute("aria-pressed", "false");
  });

  it("requires an explicit Afficher action and stays in the unified world", () => {
    render(<PickerHarness />);
    fireEvent.click(screen.getByTestId("site-mode-toggle"));
    fireEvent.click(screen.getByTestId("site-mode-zone-cinema"));
    fireEvent.click(screen.getByTestId("site-mode-select-cinema-2"));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/");
    expect(screen.getByTestId("site-mode-picker")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("site-mode-show-cinema-2"));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/monde");
    expect(document.documentElement).toHaveAttribute("data-site-mode", "cinema-2");
    expect(screen.queryByTestId("site-mode-picker")).not.toBeInTheDocument();
  });

  it("announces picker visibility so the world can pause its WebGL scene", () => {
    const pickerStates: boolean[] = [];
    const onState = (event: Event) => pickerStates.push((event as CustomEvent<{ open: boolean }>).detail.open);
    window.addEventListener("lovanet:site-mode-picker-state", onState);
    render(<PickerHarness />);

    fireEvent.click(screen.getByTestId("site-mode-toggle"));
    fireEvent.click(screen.getByRole("button", { name: "Fermer" }));

    expect(pickerStates).toContain(true);
    expect(pickerStates.at(-1)).toBe(false);
    window.removeEventListener("lovanet:site-mode-picker-state", onState);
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
