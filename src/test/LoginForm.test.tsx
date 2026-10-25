import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/pages/Login";

const auth = vi.hoisted(() => ({
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  resend: vi.fn(),
  signInWithOAuth: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth },
}));

vi.mock("@/integrations/lovable/index", () => ({
  lovable: { auth: { signInWithOAuth: vi.fn() } },
}));

vi.mock("@/pages/RootLandingPage", () => ({ default: () => null }));

describe("LoginForm account and recovery flows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.signUp.mockResolvedValue({
      data: { session: null, user: { identities: [{}] } },
      error: null,
    });
    auth.signInWithPassword.mockResolvedValue({ error: null });
    auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    auth.resend.mockResolvedValue({ error: null });
    auth.signInWithOAuth.mockResolvedValue({ error: null });
  });

  it("submits a complete signup, shows inline confirmation guidance, and can resend the email", async () => {
    render(<LoginForm />);
    fireEvent.click(screen.getByRole("button", { name: "S'inscrire" }));
    fireEvent.change(screen.getByTestId("auth-full-name-input"), { target: { value: "Camille Martin" } });
    fireEvent.change(screen.getByTestId("auth-email-input"), { target: { value: "camille@example.com" } });
    fireEvent.change(screen.getByTestId("auth-password-input"), { target: { value: "secure-pass-123" } });
    fireEvent.change(screen.getByTestId("confirm-password-input"), { target: { value: "secure-pass-123" } });
    fireEvent.submit(screen.getByTestId("auth-form"));

    expect(await screen.findByTestId("auth-form-feedback")).toHaveTextContent("Confirme ton adresse e-mail");
    expect(auth.signUp).toHaveBeenCalledWith(expect.objectContaining({
      email: "camille@example.com",
      password: "secure-pass-123",
      options: expect.objectContaining({
        emailRedirectTo: expect.stringMatching(/\/connexion$/),
        data: { full_name: "Camille Martin", name: "Camille Martin" },
      }),
    }));

    fireEvent.click(screen.getByTestId("resend-confirmation-btn"));
    await waitFor(() => expect(auth.resend).toHaveBeenCalledWith({
      type: "signup",
      email: "camille@example.com",
      options: { emailRedirectTo: expect.stringMatching(/\/connexion$/) },
    }));
    expect(await screen.findByTestId("auth-form-feedback")).toHaveTextContent("Demande de confirmation envoyée");
  });

  it("keeps password recovery feedback above the form and calls Supabase with the reset destination", async () => {
    render(<LoginForm />);
    fireEvent.click(screen.getByTestId("forgot-password-btn"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Saisis ton adresse e-mail");
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();

    fireEvent.change(screen.getByTestId("auth-email-input"), { target: { value: "member@example.com" } });
    fireEvent.click(screen.getByTestId("forgot-password-btn"));
    expect(await screen.findByTestId("auth-form-feedback")).toHaveTextContent("un lien de réinitialisation va être envoyé");
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(
      "member@example.com",
      { redirectTo: expect.stringMatching(/\/reset-password$/) },
    );
  });
});
