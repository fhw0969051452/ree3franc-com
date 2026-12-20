import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { LoginSidePanel } from "@/components/LoginSidePanel";

vi.mock("@/pages/Login", () => ({ LoginForm: () => <div data-testid="login-form-mock" /> }));

describe("Login panel media and glass controls", () => {
  it("provides direct public access without an automatically closing panel or animated media", () => {
    vi.useFakeTimers();
    render(<LoginSidePanel standalone />);
    const panel = screen.getByTestId("login-side-panel");
    expect(panel).toHaveAttribute("aria-hidden", "false");
    expect(screen.queryByTestId("login-side-panel-logo")).not.toBeInTheDocument();
    fireEvent.mouseLeave(panel.parentElement ?? panel);
    vi.advanceTimersByTime(3000);
    expect(panel).toHaveAttribute("aria-hidden", "false");
    vi.useRealTimers();
  });
  it("shows the current logo on the left only when open and uses an interactive glass down-chevron", () => {
    render(<LoginSidePanel />);

    const panel = screen.getByTestId("login-side-panel");
    const toggle = screen.getByTestId("login-side-panel-toggle");
    expect(panel).toHaveClass("login-side-panel-glass");
    expect(toggle).toHaveClass("login-side-panel-toggle");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByTestId("login-side-panel-logo")).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const logo = screen.getByTestId("login-side-panel-logo");
    expect(logo).toHaveAttribute("src", "/central-app-512-v45.png");
    expect(logo.closest(".login-side-panel-brand-frame")).not.toBeNull();
    expect(screen.getAllByTestId("login-side-panel-logo")).toHaveLength(1);

    fireEvent.click(toggle);
    expect(screen.queryByTestId("login-side-panel-logo")).not.toBeInTheDocument();
  });
});