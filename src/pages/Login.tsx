// ============= Full file contents =============

import React, { useState } from "react";
import "./Login.css";
import { motion } from "framer-motion";
import { ChevronRight, Mail, Lock, ShieldCheck, LogIn } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/Navbar";
import loginBackgroundVideo from "@/assets/connexion-background.mp4.asset.json";
import loginSideVideo1 from "@/assets/login-side-1.mp4.asset.json";
import loginSideVideo2 from "@/assets/login-side-2.mp4.asset.json";

const loginSideVideos = [loginSideVideo1, loginSideVideo2];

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

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [compact] = useState(false);
  const [loginSideVideoIndex, setLoginSideVideoIndex] = useState(0);

  const googleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/` },
    });
    if (error) toast.error(error.message);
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
    <div className="login-theme-exclusion min-h-screen relative bg-transparent flex items-center justify-center">
      <Navbar />
      <video
        className="fixed inset-0 -z-10 h-full w-full object-cover pointer-events-none opacity-100"
        autoPlay
        loop
        muted
        playsInline
        src={loginBackgroundVideo.url}
      />

      <motion.div
        initial={{ opacity: 0, y: -8, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.36 }}
        className={`fixed inset-0 z-30 flex items-center justify-center p-4 transform-gpu ${compact ? 'items-start justify-end pt-24 pr-6' : ''}`}
      >
        <motion.div
          whileHover={{ translateY: -4 }}
        className={`w-full max-w-md relative ${compact ? 'w-48 max-w-none' : 'max-w-sm'} login-auth-panel ${compact ? 'py-2 px-3' : 'px-6 py-10'} rounded-2xl shadow-[0_20px_60px_-30px_rgba(0,0,0,0.6)]`}
          style={{ perspective: 1200 }}
        >
          <div className="flex items-center gap-3">
            <div className="leading-tight min-w-0">
              {compact ? (
                <div className="text-sm font-semibold shop-rgb-text truncate">ree3franc</div>
              ) : isRegister ? (
                <div className="text-sm font-semibold shop-rgb-text truncate">Créer un compte</div>
              ) : (
                <LogIn className="h-5 w-5 shop-rgb-text" aria-label="Espace membre" />
              )}
            </div>
            {!compact && (
              <div className="login-video-picker ml-auto flex shrink-0 items-center gap-1.5 rounded-xl p-1.5">
                <video
                  key={loginSideVideos[loginSideVideoIndex].asset_id}
                  className="h-10 w-20 rounded-lg object-cover pointer-events-none"
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  src={loginSideVideos[loginSideVideoIndex].url}
                  aria-label={`Vidéo de connexion ${loginSideVideoIndex + 1} sur ${loginSideVideos.length}`}
                  data-testid="login-side-video"
                />
                <button
                  type="button"
                  className="login-video-next grid h-9 w-9 shrink-0 place-items-center rounded-lg"
                  onClick={() => setLoginSideVideoIndex((index) => (index + 1) % loginSideVideos.length)}
                  aria-label="Afficher l’autre vidéo"
                  title="Afficher l’autre vidéo"
                  data-testid="login-side-video-next"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {!compact && (
            <div className="mt-6">
              <form onSubmit={handleSubmit} className="space-y-6" data-testid="auth-form">
                <div className="space-y-6">
                  <div>
                    <label className="text-sm font-medium shop-rgb-text">Email</label>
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
                    <label className="text-sm font-medium shop-rgb-text">Mot de passe</label>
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
                      <label className="text-sm font-medium shop-rgb-text">Confirmation du mot de passe</label>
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
                    className="w-full shop-rgb-button shop-rgb-text font-medium py-3 rounded-lg transition-all mt-2 disabled:opacity-50"
                    data-testid="submit-auth-btn"
                  >
                    {isLoading ? "Patientez..." : isRegister ? "S'inscrire" : <LogIn className="h-5 w-5" aria-label="Entrer" />}
                  </button>

                  {!isRegister && (
                    <button
                      type="button"
                      data-testid="forgot-password-btn"
                      onClick={handleForgotPassword}
                      className="w-full text-center text-xs shop-rgb-text hover:underline"
                    >
                      Mot de passe oublié ?
                    </button>
                  )}
                </div>
              </form>

              <div className="mt-8 flex items-center justify-between">
                <span className="w-1/5 border-b border-border"></span>
                <span className="text-xs shop-rgb-text uppercase">Ou continuer avec</span>
                <span className="w-1/5 border-b border-border"></span>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <button onClick={() => googleLogin()} className="flex items-center gap-3 w-full justify-center shop-rgb-button rounded-lg py-3 transition-all">
                  <GoogleLogo className="h-6 w-6" />
                  <span className="text-sm font-medium shop-rgb-text">Continuer avec Google</span>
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
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}
