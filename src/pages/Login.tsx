// ============= Full file contents =============

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Mail, Lock, User } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { toast } from "sonner";
import { useGoogleLogin } from "@react-oauth/google";
import loginBackgroundVideo from "@/assets/connexion-background.mp4.asset.json";
import loginSideVideo1 from "@/assets/login-side-1.mp4.asset.json";
import loginSideVideo2 from "@/assets/login-side-2.mp4.asset.json";

const API = (import.meta.env.VITE_BACKEND_URL ?? "") + "/api";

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
  const [name, setName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [compact, setCompact] = useState(false);
  const { login } = useAuth();

  const handleGoogleSuccess = async (response: any) => {
    try {
      const res = await fetch(`${API}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: response.credential }),
        credentials: "include"
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Google auth failed");
      login(data);
      toast.success("Connecté avec succès");
      window.location.href = "/";
    } catch (e: any) {
      toast.error(e.message || "Erreur de connexion Google");
    }
  };

  const googleLogin = useGoogleLogin({
    onSuccess: handleGoogleSuccess,
    onError: () => toast.error("La connexion Google a échoué."),
    flow: "implicit",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const body = isRegister ? { email, password, name } : { email, password };
      const res = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        credentials: "include"
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Authentification échouée");

      login(data);
      toast.success(isRegister ? "Inscription réussie !" : "Connexion réussie !");
      window.location.href = "/";
    } catch (error: any) {
      toast.error(error.message || "Une erreur s'est produite");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-theme-exclusion min-h-screen relative bg-transparent isolate flex items-center justify-center">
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
        className={`fixed inset-0 z-50 flex items-center justify-center p-4 transform-gpu ${compact ? 'items-start justify-end pt-24 pr-6' : ''}`}
      >
        <motion.div
          whileHover={{ translateY: -4 }}
          className={`w-full max-w-md ${compact ? 'w-48 max-w-none' : 'max-w-sm'} glass-panel ${compact ? 'py-2 px-3' : 'px-6 py-10'} rounded-2xl shadow-[0_20px_60px_-30px_rgba(0,0,0,0.6)]`}
          style={{ perspective: 1200 }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <video
                className="h-9 w-14 rounded-lg object-cover shrink-0"
                autoPlay
                loop
                muted
                playsInline
                src={loginSideVideo1.url}
              />
              <div className="leading-tight min-w-0">
                <div className="text-sm font-semibold shop-rgb-text truncate">{compact ? 'ree3franc' : (isRegister ? "Créer un compte" : "Se connecter")}</div>
                {!compact && <div className="text-xs shop-rgb-text opacity-80">Accède à ton compte sans quitter la page</div>}
              </div>
              <video
                className="h-9 w-14 rounded-lg object-cover shrink-0"
                autoPlay
                loop
                muted
                playsInline
                src={loginSideVideo2.url}
              />
            </div>
            <div className="flex items-center gap-2">
              <button title="Aide" onClick={() => alert('Besoin d\'aide pour vous connecter ? Contactez support@ree3franc.com')} className="inline-flex items-center justify-center h-8 w-8 rounded-md bg-black/10 hover:bg-black/20 text-white/90" aria-label="Aide connexion">
                <span className="text-sm font-bold">?</span>
              </button>
              <button onClick={() => setCompact((c) => !c)} className="inline-flex items-center justify-center h-8 w-8 rounded-md bg-black/20 hover:bg-black/30 text-white/90" aria-label="Réduire/ouvrir panneau">
                {compact ? '+' : '—'}
              </button>
            </div>
          </div>

          {!compact && (
            <div className="mt-6">
              <form onSubmit={handleSubmit} className="space-y-6" data-testid="auth-form">
                {isRegister && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium shop-rgb-text">Nom complet</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-input border border-border rounded-lg px-4 py-3 pr-11 text-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all shop-rgb-search"
                        placeholder=""
                      />
                      <User className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
                    </div>
                  </div>
                )}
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

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full shop-rgb-button shop-rgb-text font-medium py-3 rounded-lg transition-all mt-2 disabled:opacity-50"
                    data-testid="submit-auth-btn"
                  >
                    {isLoading ? "Patientez..." : isRegister ? "S'inscrire" : "Se connecter"}
                  </button>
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

              <p className="mt-8 text-center text-xs shop-rgb-text">
                {isRegister ? "Déjà un compte ?" : "Pas encore de compte ?"}
                <button
                  type="button"
                  onClick={() => setIsRegister(!isRegister)}
                  className="ml-2 shop-rgb-text font-medium hover:underline"
                >
                  {isRegister ? "Se connecter" : "S'inscrire"}
                </button>
              </p>
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}
