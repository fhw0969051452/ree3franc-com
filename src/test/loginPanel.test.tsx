import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { LoginSidePanel } from "@/components/LoginSidePanel";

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
    expect(screen.getByTestId("login-side-panel-video")).toHaveAttribute("src", "/__l5e/assets-v1/ba179d94-7bec-485a-b5fe-19b8d824d570/connexion-panneau-gauche.mp4");
    expect(screen.getAllByTestId("login-side-panel-video")).toHaveLength(1);

    fireEvent.click(toggle);
    expect(screen.queryByTestId("login-side-panel-video")).not.toBeInTheDocument();
  });
});