import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Lock, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { AuthFieldNotice, type AuthNotice } from "@/components/AuthFieldNotice";
import { authErrorMessage, isRecoveryHash, passwordSchema, RECOVERY_KEY } from "@/lib/authForms";
import "./Login.css";

export default function ResetPassword() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [notice, setNotice] = useState<AuthNotice | null>(null);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(true);
  const [complete, setComplete] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [recovery, setRecovery] = useState(() => isRecoveryHash(window.location.hash) || sessionStorage.getItem(RECOVERY_KEY) === "true");
  const saveLock = useRef(false);

  useEffect(() => {
    let active = true;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.has("error") || hash.has("error_code")) {
      setNotice({ field: "password", error: true, message: "Ce lien est expiré ou a déjà été utilisé. Demande un nouveau mail et ouvre uniquement le dernier lien reçu." });
      window.history.replaceState(null, "", window.location.pathname);
      setChecking(false);
      return;
    }
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setRecovery(true);
        sessionStorage.setItem(RECOVERY_KEY, "true");
      }
      if (event === "SIGNED_OUT") setReady(false);
    });
    supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      setReady(Boolean(data.user && !error));
      setChecking(false);
    }).catch(() => { if (active) setChecking(false); });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || saveLock.current) return;
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) {
      setNotice({ field: "password", error: true, message: parsed.error.issues[0].message });
      return;
    }
    if (password !== confirmPassword) {
      setNotice({ field: "confirm", error: true, message: "Les deux mots de passe ne sont pas identiques." });
      return;
    }
    if (!recovery && !currentPassword) {
      setNotice({ field: "current", error: true, message: "Saisis ton mot de passe actuel, ou demande un lien de réinitialisation." });
      return;
    }
    setNotice(null);
    setSaving(true);
    saveLock.current = true;
    try {
      const { error: updateError } = await supabase.auth.updateUser(recovery ? { password: parsed.data } : { password: parsed.data, current_password: currentPassword });
      if (updateError) throw updateError;
      sessionStorage.removeItem(RECOVERY_KEY);
      setPassword(""); setConfirmPassword(""); setCurrentPassword("");
      setComplete(true);
      setNotice({ field: "password", message: "Mot de passe modifié. Tu peux maintenant accéder à ton compte." });
    } catch (error) {
      setNotice({ field: "password", error: true, message: authErrorMessage(error as Error) });
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="login-theme-exclusion min-h-screen flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="glass-panel auth-form-scope w-full max-w-sm rounded-2xl px-6 py-10 space-y-6"
        data-testid="reset-password-form"
      >
        <h1 className="text-lg font-semibold text-foreground">Nouveau mot de passe</h1>
        {checking && <p role="status">Vérification du lien…</p>}
        {!ready && !checking && (
          <p className="text-xs opacity-70">
            Ouvre cette page depuis le lien reçu par mail pour pouvoir changer ton mot de passe.
          </p>
        )}
        {ready && !recovery && !complete && <div>
          <label htmlFor="reset-current" className="text-sm text-foreground">Mot de passe actuel</label>
          <AuthFieldNotice notice={notice} field="current" id="reset-current-notice" />
          <input id="reset-current" type="password" autoComplete="current-password" maxLength={128} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full glass-input rounded-lg px-4 py-3" />
        </div>}
        <AuthFieldNotice notice={notice} field="password" id="reset-password-notice" />
        {!complete && <>
        <label htmlFor="reset-new" className="block text-sm text-foreground">Nouveau mot de passe</label>
        <div className="relative">
          <input
            id="reset-new"
            autoComplete="new-password"
            maxLength={128}
            disabled={!ready || saving}
            aria-describedby="reset-password-notice"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full glass-input shop-rgb-search rounded-lg px-4 py-3 pr-11 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder=""
          />
          <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
        </div>
        <label htmlFor="reset-confirm" className="block text-sm text-foreground">Confirmation du mot de passe</label>
        <AuthFieldNotice notice={notice} field="confirm" id="reset-confirm-notice" />
        <div className="relative">
          <input
            id="reset-confirm"
            autoComplete="new-password"
            maxLength={128}
            disabled={!ready || saving}
            aria-describedby="reset-confirm-notice"
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setNotice(null);
            }}
            className="w-full glass-input shop-rgb-search rounded-lg px-4 py-3 pr-11 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder=""
          />
          <ShieldCheck className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
        </div>
        <Button
          variant="glass"
          type="submit"
          disabled={saving || !ready}
          className="w-full shop-rgb-button shop-rgb-text rounded-lg py-3 font-medium disabled:opacity-50"
        >
          {saving ? "Patientez..." : "Valider"}
        </Button>
        </>}
        <Button variant="link" asChild className="w-full h-auto whitespace-normal"><Link to={complete ? "/profil" : "/connexion"}>{complete ? "Continuer vers mon espace" : "Demander un nouveau lien / Connexion"}</Link></Button>
      </form>
    </div>
  );
}
