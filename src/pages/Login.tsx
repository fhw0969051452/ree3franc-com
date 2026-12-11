// ============= Full file contents =============

import React, { useEffect, useId, useRef, useState } from "react";
import { Mail, Lock, ShieldCheck, LogIn, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthFieldNotice, type AuthNotice } from "@/components/AuthFieldNotice";
import { authErrorMessage, emailSchema, passwordSchema } from "@/lib/authForms";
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
  const [notice, setNotice] = useState<AuthNotice | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const requestLock = useRef(false);
  const id = useId();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const feedback = (field: string, message: string, error = false) => setNotice({ field, message, error });

  const googleLogin = async () => {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.redirected) return;
    if (result.error) feedback("email", result.error.message || "Connexion Google impossible", true);
  };

  const appleLogin = async () => {
    const result = await lovable.auth.signInWithOAuth("apple", {
      redirect_uri: window.location.origin,
    });
    if (result.redirected) return;
    if (result.error) feedback("email", result.error.message || "Connexion Apple impossible", true);
  };

  const sendEmail = async (confirmation = false) => {
    if (requestLock.current || cooldown > 0) return;
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) { feedback("email", parsed.error.issues[0].message, true); return; }
    requestLock.current = true;
    setSending(true);
    setNotice(null);
    try {
      const { error } = confirmation
        ? await supabase.auth.resend({ type: "signup", email: parsed.data, options: { emailRedirectTo: new URL("/connexion", window.location.origin).toString() } })
        : await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: `${window.location.origin}/reset-password` });
      if (error) {
        if (error.status === 429) setCooldown(60);
        throw error;
      }
      setCooldown(60);
      feedback("email", confirmation
        ? "Si ce compte attend une confirmation, un nouveau mail est en cours d’envoi. Vérifie aussi les indésirables."
        : "Si un compte correspond à cette adresse, un lien de réinitialisation est en cours d’envoi. Vérifie aussi les indésirables et utilise uniquement le dernier lien reçu.");
    } catch (error) { feedback("email", authErrorMessage(error as Error), true); }
    finally { requestLock.current = false; setSending(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requestLock.current) return;
    const parsedEmail = emailSchema.safeParse(email);
    if (!parsedEmail.success) { feedback("email", parsedEmail.error.issues[0].message, true); return; }
    if (isRegister) {
      if (fullName.trim().length < 2) {
        feedback("name", "Indique ton nom ou le nom à afficher sur ton profil.", true);
        return;
      }
      const parsedPassword = passwordSchema.safeParse(password);
      if (!parsedPassword.success) {
        feedback("password", parsedPassword.error.issues[0].message, true);
        return;
      }
      if (password !== confirmPassword) {
        feedback("confirm", "Les deux mots de passe ne sont pas identiques. Saisis le même mot de passe pour continuer.", true);
        return;
      }
    }
    setNotice(null);
    requestLock.current = true;
    setIsLoading(true);
    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: parsedEmail.data,
          password,
          options: {
            emailRedirectTo: new URL("/connexion", window.location.origin).toString(),
            data: { full_name: fullName.trim(), name: fullName.trim() },
          },
        });
        if (error) throw error;
        if (data.session) {
          window.location.href = "/profil";
        } else {
          setPendingConfirmation(true);
          setCooldown(60);
          setPassword("");
          setConfirmPassword("");
          feedback("email", "Demande d’inscription reçue. Un e-mail de confirmation est nécessaire pour activer le compte. Vérifie ta boîte et les indésirables ; si rien n’arrive, utilise le renvoi ou vérifie les réglages d’envoi des e-mails.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: parsedEmail.data, password });
        if (error) throw error;
        window.location.href = "/profil";
      }
    } catch (error) {
      const authError = error as { code?: string; message?: string };
      if (authError.code === "email_not_confirmed") setPendingConfirmation(true);
      feedback("email", authErrorMessage(authError), true);
    } finally {
      requestLock.current = false;
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-form-scope">
      <h2 className="mb-2"><button type="button" onClick={() => document.getElementById(`${id}-email`)?.focus()} className="glass3d-btn inline-flex items-center gap-2 rounded-full border-2 border-white/80 bg-white/10 px-5 py-2 text-2xl font-semibold text-white shadow-[inset_0_2px_1px_rgba(255,255,255,.9),0_0_14px_hsl(var(--primary)/.5)] backdrop-blur-xl transition hover:scale-[1.03]"><LogIn className="h-5 w-5" />{isRegister ? "Créer un compte" : "a . Accéder à compte."}</button></h2>
            <div className="mt-6">
              <form onSubmit={handleSubmit} noValidate className="space-y-6" data-testid="auth-form">
                <div className="space-y-6">
                  {isRegister && !pendingConfirmation && (
                    <div>
                      <label htmlFor={`${id}-name`} className="text-sm font-medium text-foreground">Nom affiché</label>
                      <AuthFieldNotice notice={notice} field="name" id={`${id}-name-notice`} />
                      <input
                        id={`${id}-name`}
                        autoComplete="name"
                        maxLength={100}
                        aria-describedby={notice?.field === "name" ? `${id}-name-notice` : undefined}
                        aria-invalid={notice?.field === "name" && notice.error}
                        type="text"
                        required
                        minLength={2}
                        value={fullName}
                        onChange={(e) => { setFullName(e.target.value); setNotice(null); }}
                        className="mt-2 w-full glass-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all shop-rgb-search px-4 py-3 rounded-lg"
                        data-testid="auth-full-name-input"
                      />
                    </div>
                  )}
                  <div>
                    <label htmlFor={`${id}-email`} className="text-sm font-medium text-foreground">Email</label>
                    <div className="relative mt-2">
                      <AuthFieldNotice notice={notice} field="email" id={`${id}-email-notice`} />
                      <input
                        id={`${id}-email`}
                        autoComplete="email"
                        maxLength={255}
                        aria-describedby={notice?.field === "email" ? `${id}-email-notice` : undefined}
                        aria-invalid={notice?.field === "email" && notice.error}
                        type="email"
                        required
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); setNotice(null); }}
                        className="w-full glass-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all shop-rgb-search px-4 py-3 pr-11 rounded-lg"
                        placeholder=""
                      />
                      <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
                    </div>
                  </div>
                  {!pendingConfirmation && <div>
                    <label htmlFor={`${id}-password`} className="text-sm font-medium text-foreground">Mot de passe</label>
                    <div className="relative mt-2">
                      <AuthFieldNotice notice={notice} field="password" id={`${id}-password-notice`} />
                      <div className="relative">
                      <input
                        id={`${id}-password`}
                        type={showPassword ? "text" : "password"}
                        autoComplete={isRegister ? "new-password" : "current-password"}
                        maxLength={128}
                        aria-describedby={notice?.field === "password" ? `${id}-password-notice` : undefined}
                        aria-invalid={notice?.field === "password" && notice.error}
                        required
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); setNotice(null); }}
                        className="w-full glass-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all shop-rgb-search px-4 py-3 pr-11 rounded-lg"
                        placeholder=""
                      />
                      <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff /> : <Eye />}</Button>
                      </div>
                    </div>
                    {isRegister && <p className="mt-2 text-xs text-muted-foreground">8 caractères minimum.</p>}
                  </div>}

                  {isRegister && !pendingConfirmation && (
                    <div>
                      <label htmlFor={`${id}-confirm`} className="text-sm font-medium text-foreground">Confirmation du mot de passe</label>
                      <div className="relative mt-2">
                        <AuthFieldNotice notice={notice} field="confirm" id={`${id}-confirm-notice`} />
                        <input
                          id={`${id}-confirm`}
                          type={showPassword ? "text" : "password"}
                          autoComplete="new-password"
                          maxLength={128}
                          required
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            setNotice(null);
                          }}
                          aria-invalid={notice?.field === "confirm" && notice.error}
                          aria-describedby={notice?.field === "confirm" ? `${id}-confirm-notice` : undefined}
                          data-testid="confirm-password-input"
                          className="w-full glass-input text-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all shop-rgb-search px-4 py-3 pr-11 rounded-lg"
                          placeholder=""
                        />
                        <ShieldCheck className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
                      </div>
                    </div>
                  )}

                  {!pendingConfirmation && <Button
                    type="submit"
                    disabled={isLoading || sending}
                    variant="glass"
                    className="w-full shop-rgb-button font-medium py-3 rounded-lg transition-all mt-2 disabled:opacity-50"
                    data-testid="submit-auth-btn"
                  >
                    {isLoading ? "Patientez..." : isRegister ? "S'inscrire" : "Se connecter"}
                  </Button>}

                  {(isRegister || pendingConfirmation) && <Button type="button" variant="glass" disabled={sending || isLoading || cooldown > 0} onClick={() => sendEmail(true)} className="w-full h-auto whitespace-normal" data-testid="resend-confirmation-btn">
                    <Mail /> {sending ? "Envoi…" : cooldown > 0 ? `Renvoyer dans ${cooldown} s` : "Renvoyer le mail de confirmation"}
                  </Button>}

                  {!isRegister && (
                    <Button
                      type="button"
                      data-testid="forgot-password-btn"
                      onClick={() => sendEmail()}
                      disabled={sending || isLoading || cooldown > 0}
                      variant="link"
                      className="w-full text-center text-xs hover:underline"
                    >
                      {sending ? "Envoi…" : cooldown > 0 ? `Renvoyer dans ${cooldown} s` : "Mot de passe oublié ?"}
                    </Button>
                  )}
                </div>
              </form>

              <div className="mt-8 flex items-center justify-between">
                <span className="w-1/5 border-b border-border"></span>
                <span className="text-xs uppercase text-muted-foreground">Ou continuer avec</span>
                <span className="w-1/5 border-b border-border"></span>
              </div>

              <div className="mt-6 flex flex-col items-center gap-3">
                <Button variant="glass" disabled={isLoading || sending} onClick={() => googleLogin()} className="flex items-center gap-3 w-full justify-center shop-rgb-button rounded-lg py-3 transition-all">
                  <GoogleLogo className="h-6 w-6" />
                  <span className="text-sm font-medium">Continuer avec Google</span>
                </Button>
                <Button variant="glass" disabled={isLoading || sending} onClick={() => appleLogin()} className="flex items-center gap-3 w-full justify-center shop-rgb-button rounded-lg py-3 transition-all" data-testid="login-apple-button">
                  <AppleLogo className="h-6 w-6" />
                  <span className="text-sm font-medium">Continuer avec Apple</span>
                </Button>
              </div>

              <p className="login-auth-switch mt-8 text-center text-xs">
                <span>{isRegister ? "Déjà un compte ?" : "Pas encore de compte ?"}</span>
                <Button
                  type="button"
                  variant="link"
                  disabled={isLoading || sending}
                  onClick={() => { setIsRegister(!isRegister); setPendingConfirmation(false); setNotice(null); }}
                  className="login-auth-switch-action font-medium hover:underline"
                >
                  {isRegister ? "Se connecter" : "S'inscrire"}
                </Button>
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
