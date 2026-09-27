import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import Login from "@/pages/Login";

vi.mock("@/components/Navbar", () => ({ Navbar: () => null }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signInWithOAuth: vi.fn(),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      resetPasswordForEmail: vi.fn(),
    },
  },
}));

describe("Login panel media and glass controls", () => {
  it("switches between both side videos with the translucent white chevron", () => {
    render(<Login />);

    const panel = screen.getByTestId("login-side-video").closest(".login-auth-panel");
    expect(panel).toHaveClass("login-auth-panel");

    expect(screen.getByTestId("login-side-video")).toHaveAttribute("src", "/__l5e/assets-v1/05ddde6a-3474-4d77-b9b1-b5e73d43b5c0/login-side-1.mp4");

    const nextVideo = screen.getByRole("button", { name: "Afficher l’autre vidéo" });
    expect(nextVideo).toHaveClass("login-video-next");
    fireEvent.click(nextVideo);
    expect(screen.getByTestId("login-side-video")).toHaveAttribute("src", "/__l5e/assets-v1/946d56c1-302c-4d16-8380-7c4c509af0d6/login-side-2.mp4");

    fireEvent.click(nextVideo);
    expect(screen.getByTestId("login-side-video")).toHaveAttribute("src", "/__l5e/assets-v1/05ddde6a-3474-4d77-b9b1-b5e73d43b5c0/login-side-1.mp4");
  });
});