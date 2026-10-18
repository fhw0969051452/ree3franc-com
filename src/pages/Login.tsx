// ============= Full file contents =============

import React, { useEffect, useState } from "react";
import { Mail, Lock, ShieldCheck, LogIn } from "lucide-react";
import { toast } from "sonner";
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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [compact] = useState(false);

  const googleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/` },
    });
    if (error) toast.error(error.message);
  };

  const appleLogin = async () => {
    const result = await lovable.auth.signInWithOAuth("apple", {
      redirect_uri: window.location.origin,
    });
    if (result.redirected) return;
    if (result.error) toast.error(result.error.message || "Connexion Apple impossible");
  };

  const handleForgotPassword = async () => {
    if (!email) {
      toast.error("Saisis d'abord ton adresse mail, puis reclique ici.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Un mail vient d'être envoyé pour réinitialiser ton mot de passe.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegister) {
      if (password.length < 6) {
        setConfirmError("Le mot de passe doit contenir au moins 6 caractères.");
        return;
      }
      if (password !== confirmPassword) {
        setConfirmError("Les deux mots de passe ne sont pas identiques. Saisis le même mot de passe pour continuer.");
        return;
      }
    }
    setConfirmError(null);
    setIsLoading(true);
    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (error) throw error;
        if (data.session) {
          toast.success("Compte créé !");
          window.location.href = "/profil";
        } else {
          toast.success("Compte créé ! Confirme ton adresse mail pour activer l'accès.");
          setIsRegister(false);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Bienvenue !");
        window.location.href = "/profil";
      }
    } catch (error: any) {
      toast.error(error?.message || "Une erreur s'est produite");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-2" style={{ color: "#22d3ee", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>{isRegister ? "Créer un compte" : <LogIn className="h-7 w-7" aria-label="Espace membre" />}</h2>
            <div className="mt-6">
              <form onSubmit={handleSubmit} className="space-y-6" data-testid="auth-form">
                <div className="space-y-6">
                  <div>
                    <label className="text-sm font-medium" style={{ color: "#4ade80", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>Email</label>
                    <div className="relative mt-2">
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full glass-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all shop-rgb-search px-4 py-3 pr-11 rounded-lg"
                        placeholder=""
                      />
                      <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium" style={{ color: "#f87171", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>Mot de passe</label>
                    <div className="relative mt-2">
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full glass-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all shop-rgb-search px-4 py-3 pr-11 rounded-lg"
                        placeholder=""
                      />
                      <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
                    </div>
                  </div>

                  {isRegister && (
                    <div>
                      <label className="text-sm font-medium" style={{ color: "#fb923c", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>Confirmation du mot de passe</label>
                      <div className="relative mt-2">
                        <input
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            if (confirmError) setConfirmError(null);
                          }}
                          aria-invalid={Boolean(confirmError)}
                          data-testid="confirm-password-input"
                          className={`w-full glass-input text-foreground focus:outline-none focus:ring-2 transition-all shop-rgb-search px-4 py-3 pr-11 rounded-lg ${confirmError ? "ring-2 ring-destructive focus:ring-destructive" : "focus:ring-primary"}`}
                          placeholder=""
                        />
                        <ShieldCheck className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
                        {confirmError && (
                          <div
                            role="alert"
                            data-testid="confirm-password-error"
                            className="rgb-color-exclusion absolute left-0 top-full z-20 mt-2 w-full rounded-xl border border-destructive/60 bg-black/80 px-3 py-2 text-xs text-destructive-foreground backdrop-blur-md shadow-lg"
                          >
                            <span className="absolute -top-1 left-6 h-2 w-2 rotate-45 border-l border-t border-destructive/60 bg-black/80" />
                            {confirmError}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full shop-rgb-button font-medium py-3 rounded-lg transition-all mt-2 disabled:opacity-50"
                    style={{ color: "#22d3ee", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
                    data-testid="submit-auth-btn"
                  >
                    {isLoading ? "Patientez..." : isRegister ? "S'inscrire" : <LogIn className="h-5 w-5" aria-label="Entrer" />}
                  </button>

                  {!isRegister && (
                    <button
                      type="button"
                      data-testid="forgot-password-btn"
                      onClick={handleForgotPassword}
                      className="w-full text-center text-xs hover:underline"
                      style={{ color: "#a78bfa", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
                    >
                      Mot de passe oublié ?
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
                  onClick={() => setIsRegister(!isRegister)}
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
