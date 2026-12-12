import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { LOGIN_SIDE_VIDEO_URL, LoginSidePanel } from "@/components/LoginSidePanel";
import { LOGIN_BRAND_POSTER_URL } from "@/lib/loginMedia";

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
  it("shows the replacement video on the left only when open and uses an interactive glass down-chevron", () => {
    render(<LoginSidePanel />);

    expect(LOGIN_SIDE_VIDEO_URL).toBe("/media/connexion/gtgwhte-login-brand-v2.mp4");
    const panel = screen.getByTestId("login-side-panel");
    const toggle = screen.getByTestId("login-side-panel-toggle");
    expect(panel).toHaveClass("login-side-panel-glass");
    expect(toggle).toHaveClass("login-side-panel-toggle");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByTestId("login-side-panel-video")).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const video = screen.getByTestId("login-side-panel-video");
    expect(video).toHaveAttribute("src", LOGIN_SIDE_VIDEO_URL);
    expect(video).toHaveAttribute("poster", LOGIN_BRAND_POSTER_URL);
    expect(video.closest(".login-side-panel-video-frame")).not.toBeNull();
    expect(screen.getAllByTestId("login-side-panel-video")).toHaveLength(1);

    fireEvent.click(toggle);
    expect(screen.queryByTestId("login-side-panel-video")).not.toBeInTheDocument();
  });
});