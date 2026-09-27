import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { LoginSidePanel } from "@/components/LoginSidePanel";

vi.mock("@/pages/Login", () => ({ LoginForm: () => <div data-testid="login-form-mock" /> }));

describe("Login panel media and glass controls", () => {
  it("shows both videos only when open and uses a translucent white glass chevron", () => {
    render(<LoginSidePanel />);

    const panel = screen.getByTestId("login-side-panel");
    const toggle = screen.getByTestId("login-side-panel-toggle");
    expect(panel).toHaveClass("login-side-panel-glass");
    expect(toggle).toHaveClass("login-side-panel-toggle");
    expect(screen.queryByTestId("login-side-panel-video-1")).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(screen.getByTestId("login-side-panel-video-1")).toHaveAttribute("src", "/__l5e/assets-v1/05ddde6a-3474-4d77-b9b1-b5e73d43b5c0/login-side-1.mp4");
    expect(screen.getByTestId("login-side-panel-video-2")).toHaveAttribute("src", "/__l5e/assets-v1/946d56c1-302c-4d16-8380-7c4c509af0d6/login-side-2.mp4");

    fireEvent.click(toggle);
    expect(screen.queryByTestId("login-side-panel-video-1")).not.toBeInTheDocument();
  });
});