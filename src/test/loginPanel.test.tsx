import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { LoginSidePanel } from "@/components/LoginSidePanel";
import loginClip from "@/assets/background-imports/4656766896.webm.asset.json";

vi.mock("@/pages/Login", () => ({ LoginForm: () => <div data-testid="login-form-mock" /> }));

describe("Login panel media and glass controls", () => {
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