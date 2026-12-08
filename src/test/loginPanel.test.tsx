import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { LoginSidePanel } from "@/components/LoginSidePanel";
import loginClip from "@/assets/branding/prisme-vivant-connexion-v2.mp4.asset.json";

vi.mock("@/pages/Login", () => ({ LoginForm: () => <div data-testid="login-form-mock" /> }));

describe("Login panel media and glass controls", () => {
  it("provides direct public access without an automatically closing panel or background video", () => {
    vi.useFakeTimers();
    render(<LoginSidePanel standalone />);
    const panel = screen.getByTestId("login-side-panel");
    expect(panel).toHaveAttribute("aria-hidden", "false");
    expect(screen.queryByTestId("login-side-panel-video")).not.toBeInTheDocument();
    fireEvent.mouseLeave(panel.parentElement ?? panel);
    vi.advanceTimersByTime(3000);
    expect(panel).toHaveAttribute("aria-hidden", "false");
    vi.useRealTimers();
  });
  it("shows the replacement video on the left only when open and uses a translucent white glass chevron", () => {
    render(<LoginSidePanel />);

    const panel = screen.getByTestId("login-side-panel");
    const toggle = screen.getByTestId("login-side-panel-toggle");
    expect(panel).toHaveClass("login-side-panel-glass");
    expect(toggle).toHaveClass("login-side-panel-toggle");
    expect(screen.queryByTestId("login-side-panel-video")).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(screen.getByTestId("login-side-panel-video")).toHaveAttribute("src", loginClip.url);
    expect(screen.getAllByTestId("login-side-panel-video")).toHaveLength(1);

    fireEvent.click(toggle);
    expect(screen.queryByTestId("login-side-panel-video")).not.toBeInTheDocument();
  });
});