// ============= Full file contents =============

import React, { useEffect, useState } from "react";
import { Mail, Lock, ShieldCheck, LogIn } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import RootLandingPage from "./RootLandingPage";

function AppleLogo({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.05 12.54c-.03-2.62 2.14-3.88 2.24-3.94-1.22-1.79-3.12-2.03-3.8-2.06-1.61-.16-3.15.95-3.97.95-.82 0-2.08-.93-3.42-.9-1.76.03-3.38 1.02-4.29 2.6-1.83 3.17-.47 7.87 1.31 10.45.87 1.26 1.91 2.68 3.27 2.63 1.32-.05 1.81-.85 3.4-.85 1.59 0 2.03.85 3.42.82 1.42-.02 2.31-1.28 3.18-2.55 1-1.46 1.41-2.87 1.43-2.94-.03-.01-2.73-1.05-2.76-4.17zM14.44 4.83c.72-.88 1.21-2.1 1.08-3.31-1.04.04-2.31.69-3.06 1.57-.67.78-1.26 2.02-1.1 3.21 1.16.09 2.35-.59 3.08-1.47z" />
    </svg>
  );
}

function GoogleLogo({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6 29.4 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.1 18.9 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.5l6.2 5.2C36.9 40.2 44 35 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}

export function LoginForm() {
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<"reset" | "resend" | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error" | "info"; message: string; resend?: boolean } | null>(null);

  const googleLogin = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/` },
      });
      if (error) setFeedback({ kind: "error", message: error.message });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "La connexion Google a échoué." });
    }
  };

  const appleLogin = async () => {
    try {
      const result = await lovable.auth.signInWithOAuth("apple", {
        redirect_uri: window.location.origin,
      });
      if (result.redirected) return;
      if (result.error) setFeedback({ kind: "error", message: result.error.message || "Connexion Apple impossible" });
    } catch (error) {
      setFeedback({ kind: "error", message: error instanceof Error ? error.message : "La connexion Apple a échoué." });
    }
  };

  const handleForgotPassword = async () => {
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setFeedback({ kind: "error", message: "Saisis ton adresse e-mail dans le champ ci-dessous avant de demander le lien." });
      document.querySelector<HTMLInputElement>('[data-testid="auth-email-input"]')?.focus();
      return;
    }
    setBusyAction("reset");
    setFeedback(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: new URL("/reset-password", window.location.origin).toString(),
      });
      if (error) throw error;
      setFeedback({
        kind: "success",
        message: "Si cette adresse correspond à un compte, un lien de réinitialisation va être envoyé. Vérifie aussi les courriers indésirables.",
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "L’envoi du lien a échoué. Réessaie dans un instant.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const resendSignupEmail = async () => {
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setFeedback({ kind: "error", message: "Saisis ton adresse e-mail pour renvoyer le message de confirmation." });
      return;
    }
    setBusyAction("resend");
    setFeedback(null);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: normalizedEmail,
        options: { emailRedirectTo: new URL("/connexion", window.location.origin).toString() },
      });
      if (error) throw error;
      setFeedback({
        kind: "success",
        message: "Demande de confirmation envoyée. Vérifie ta boîte de réception et tes courriers indésirables.",
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Le renvoi du message a échoué. Réessaie dans un instant.",
        resend: true,
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegister) {
      if (fullName.trim().length < 2) {
        setFeedback({ kind: "error", message: "Indique ton nom ou le nom à afficher sur ton profil." });
        return;
      }
      if (password.length < 8) {
        setFeedback({ kind: "error", message: "Le mot de passe doit contenir au moins 8 caractères." });
        return;
      }
      if (password !== confirmPassword) {
        setFeedback({ kind: "error", message: "Les deux mots de passe ne correspondent pas. Vérifie le champ de confirmation." });
        document.querySelector<HTMLInputElement>('[data-testid="confirm-password-input"]')?.focus();
        return;
      }
    }
    setFeedback(null);
    setIsLoading(true);
    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: new URL("/connexion", window.location.origin).toString(),
            data: { full_name: fullName.trim(), name: fullName.trim() },
          },
        });
        if (error) throw error;
        if (data.session) {
          window.location.href = "/profil";
        } else if (data.user?.identities?.length === 0) {
          setFeedback({
            kind: "info",
            message: "Un compte existe peut-être déjà avec cette adresse. Essaie de te connecter ou demande un lien de réinitialisation du mot de passe.",
          });
          setIsRegister(false);
        } else {
          setFeedback({
            kind: "info",
            message: "Demande de création reçue. Confirme ton adresse e-mail depuis le message envoyé pour activer ton compte. Si rien n’arrive, vérifie les courriers indésirables ou demande un renvoi.",
            resend: true,
          });
          setIsRegister(false);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        window.location.href = "/profil";
      }
    } catch (error) {
      setFeedback({
        kind: "error",
        message: error instanceof Error ? error.message : "Une erreur s’est produite. Vérifie les informations saisies puis réessaie.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-2" style={{ color: "#22d3ee", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>{isRegister ? "Créer un compte" : <LogIn className="h-7 w-7" aria-label="Espace membre" />}</h2>
            <div className="mt-6">
              <form onSubmit={handleSubmit} className="space-y-6" data-testid="auth-form">
                {feedback && (
                  <div
                    role={feedback.kind === "error" ? "alert" : "status"}
                    aria-live={feedback.kind === "error" ? "assertive" : "polite"}
                    data-testid="auth-form-feedback"
                    data-kind={feedback.kind}
                    className={`rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-md ${
                      feedback.kind === "error"
                        ? "border-red-300/60 bg-red-950/75 text-red-50"
                        : feedback.kind === "success"
                          ? "border-emerald-300/50 bg-emerald-950/70 text-emerald-50"
                          : "border-sky-300/50 bg-sky-950/70 text-sky-50"
                    }`}
                  >
                    <p>{feedback.message}</p>
                    {feedback.resend && (
                      <button
                        type="button"
                        onClick={() => void resendSignupEmail()}
                        disabled={busyAction !== null}
                        className="mt-2 font-semibold underline underline-offset-2 disabled:opacity-60"
                        data-testid="resend-confirmation-btn"
                      >
                        {busyAction === "resend" ? "Renvoi en cours…" : "Renvoyer l’e-mail de confirmation"}
                      </button>
                    )}
                  </div>
                )}
                <div className="space-y-6">
                  {isRegister && (
                    <div>
                      <label htmlFor="auth-full-name" className="text-sm font-medium" style={{ color: "#4ade80", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>Nom affiché</label>
                      <input
                        id="auth-full-name"
                        type="text"
                        required
                        minLength={2}
                        autoComplete="name"
                        value={fullName}
                        onChange={e => { setFullName(e.target.value); if (feedback?.kind === "error") setFeedback(null); }}
                        className="mt-2 w-full rounded-lg px-4 py-3 text-foreground glass-input transition-all shop-rgb-search focus:outline-none focus:ring-2 focus:ring-primary"
                        data-testid="auth-full-name-input"
                      />
                    </div>
                  )}
                  <div>
                    <label htmlFor="auth-email" className="text-sm font-medium" style={{ color: "#4ade80", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>Adresse e-mail</label>
                    <div className="relative mt-2">
                      <input
                        id="auth-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); if (feedback?.kind === "error") setFeedback(null); }}
                        autoComplete="email"
                        className="w-full glass-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all shop-rgb-search px-4 py-3 pr-11 rounded-lg"
                        data-testid="auth-email-input"
                      />
                      <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="auth-password" className="text-sm font-medium" style={{ color: "#f87171", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>Mot de passe {isRegister && <span>(8 caractères minimum)</span>}</label>
                    <div className="relative mt-2">
                      <input
                        id="auth-password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); if (feedback?.kind === "error") setFeedback(null); }}
                        autoComplete={isRegister ? "new-password" : "current-password"}
                        minLength={isRegister ? 8 : undefined}
                        className="w-full glass-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all shop-rgb-search px-4 py-3 pr-11 rounded-lg"
                        data-testid="auth-password-input"
                      />
                      <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
                    </div>
                  </div>

                  {isRegister && (
                    <div>
                      <label htmlFor="auth-password-confirm" className="text-sm font-medium" style={{ color: "#fb923c", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>Confirmation du mot de passe</label>
                      <div className="relative mt-2">
                        <input
                          id="auth-password-confirm"
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={e => { setConfirmPassword(e.target.value); if (feedback?.kind === "error") setFeedback(null); }}
                          autoComplete="new-password"
                          minLength={8}
                          data-testid="confirm-password-input"
                          className="w-full rounded-lg px-4 py-3 pr-11 text-foreground glass-input transition-all shop-rgb-search focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <ShieldCheck className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading || busyAction !== null}
                    className="w-full shop-rgb-button font-medium py-3 rounded-lg transition-all mt-2 disabled:opacity-50"
                    style={{ color: "#22d3ee", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
                    data-testid="submit-auth-btn"
                  >
                    {isLoading ? "Patientez..." : isRegister ? "Créer mon compte" : <LogIn className="h-5 w-5" aria-label="Entrer" />}
                  </button>

                  {!isRegister && (
                    <button
                      type="button"
                      data-testid="forgot-password-btn"
                      onClick={() => void handleForgotPassword()}
                      disabled={busyAction !== null}
                      className="w-full text-center text-xs hover:underline"
                      style={{ color: "#a78bfa", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
                    >
                      {busyAction === "reset" ? "Envoi du lien…" : "Mot de passe oublié ?"}
                    </button>
                  )}
                </div>
              </form>

              <div className="mt-8 flex items-center justify-between">
                <span className="w-1/5 border-b border-border"></span>
                <span className="text-xs uppercase" style={{ color: "#facc15", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>Ou continuer avec</span>
                <span className="w-1/5 border-b border-border"></span>
              </div>

              <div className="mt-6 flex flex-col items-center gap-3">
                <button onClick={() => googleLogin()} className="flex items-center gap-3 w-full justify-center shop-rgb-button rounded-lg py-3 transition-all">
                  <GoogleLogo className="h-6 w-6" />
                  <span className="text-sm font-medium" style={{ color: "#60a5fa", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>Continuer avec Google</span>
                </button>
                <button onClick={() => appleLogin()} className="flex items-center gap-3 w-full justify-center shop-rgb-button rounded-lg py-3 transition-all" data-testid="login-apple-button">
                  <AppleLogo className="h-6 w-6" />
                  <span className="text-sm font-medium" style={{ color: "#e5e7eb", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>Continuer avec Apple</span>
                </button>
              </div>

              <p className="login-auth-switch mt-8 text-center text-xs">
                <span>{isRegister ? "Déjà un compte ?" : "Pas encore de compte ?"}</span>
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(!isRegister);
                    setFeedback(null);
                  }}
                  className="login-auth-switch-action font-medium hover:underline"
                >
                  {isRegister ? <LogIn className="inline h-4 w-4" aria-label="Entrer" /> : "S'inscrire"}
                </button>
              </p>
            </div>
    </div>
  );
}

/** La page /login affiche le site avec le panneau latéral gauche ouvert. */
export default function Login() {
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("open-login-panel"));
  }, []);
  return <RootLandingPage />;
}
