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

const lovableAuth = vi.hoisted(() => ({
  signInWithOAuth: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth },
}));

vi.mock("@/integrations/lovable/index", () => ({
  lovable: { auth: lovableAuth },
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
    lovableAuth.signInWithOAuth.mockResolvedValue({ redirected: true });
  });

  it("uses Lovable's Google OAuth flow", async () => {
    render(<LoginForm />);
    fireEvent.click(screen.getByRole("button", { name: /Continuer avec Google/ }));

    await waitFor(() => expect(lovableAuth.signInWithOAuth).toHaveBeenCalledWith("google", {
      redirect_uri: window.location.origin,
    }));
    expect(auth.signInWithOAuth).not.toHaveBeenCalled();
  });

  it("uses the compact account-access and sign-in controls", () => {
    render(<LoginForm />);

    expect(screen.getByRole("button", { name: "Accéder à mon compte" })).toHaveClass("login-access-button");
    expect(screen.getByTestId("submit-auth-btn")).toHaveClass("auth-compact-action");
    expect(screen.getByRole("button", { name: /Continuer avec Google/ })).toHaveClass("auth-compact-action");
  });

  it("does not show Apple OAuth while the provider is unavailable", () => {
    render(<LoginForm />);

    expect(screen.queryByRole("button", { name: /Continuer avec Apple/ })).not.toBeInTheDocument();
    expect(auth.signInWithOAuth).not.toHaveBeenCalled();
  });

  it("submits the profile name and shows confirmation guidance above the fields", async () => {
    render(<LoginForm />);
    fireEvent.click(screen.getByRole("button", { name: "S'inscrire" }));
    fireEvent.change(screen.getByTestId("auth-full-name-input"), { target: { value: "Camille Martin" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "camille@example.com" } });
    fireEvent.change(screen.getByLabelText("Mot de passe"), { target: { value: "secure-pass-123" } });
    fireEvent.change(screen.getByTestId("confirm-password-input"), { target: { value: "secure-pass-123" } });
    fireEvent.submit(screen.getByTestId("auth-form"));

    const confirmation = await screen.findByText(/Un e-mail de confirmation est nécessaire/);
    expect(confirmation.closest("[role='status']")).toBeInTheDocument();
    expect(auth.signUp).toHaveBeenCalledWith(expect.objectContaining({
      email: "camille@example.com",
      password: "secure-pass-123",
      options: expect.objectContaining({
        emailRedirectTo: expect.stringMatching(/\/connexion$/),
        data: { full_name: "Camille Martin", name: "Camille Martin" },
      }),
    }));
  });

  it("validates missing email inline and sends password reset to the reset page", async () => {
    render(<LoginForm />);
    fireEvent.click(screen.getByTestId("forgot-password-btn"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Saisis une adresse mail valide.");
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "member@example.com" } });
    fireEvent.click(screen.getByTestId("forgot-password-btn"));
    await waitFor(() => expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(
      "member@example.com",
      { redirectTo: expect.stringMatching(/\/reset-password$/) },
    ));
  });

  it("can resend an account confirmation and presents the result inline", async () => {
    render(<LoginForm />);
    fireEvent.click(screen.getByRole("button", { name: "S'inscrire" }));
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "member@example.com" } });
    fireEvent.click(screen.getByTestId("resend-confirmation-btn"));
    await waitFor(() => expect(auth.resend).toHaveBeenCalledWith(expect.objectContaining({
      type: "signup",
      email: "member@example.com",
    })));
    expect(await screen.findByText(/un nouveau mail est en cours d’envoi/)).toBeInTheDocument();
  });
});
