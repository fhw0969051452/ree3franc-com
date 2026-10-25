import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Lock, ShieldCheck } from "lucide-react";

export default function ResetPassword() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setFeedback({ kind: "error", message: "Le mot de passe doit contenir au moins 8 caractères." });
      return;
    }
    if (password !== confirmPassword) {
      setFeedback({ kind: "error", message: "Les deux mots de passe ne sont pas identiques." });
      return;
    }
    setFeedback(null);
    setSaving(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setFeedback({ kind: "success", message: "Mot de passe modifié. Redirection vers ton compte…" });
      window.setTimeout(() => { window.location.href = "/profil"; }, 1200);
    } catch (updateError) {
      setFeedback({
        kind: "error",
        message: updateError instanceof Error ? updateError.message : "La modification du mot de passe a échoué. Réessaie.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="login-theme-exclusion min-h-screen flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="glass-panel w-full max-w-sm rounded-2xl px-6 py-10 space-y-6"
        data-testid="reset-password-form"
      >
        <h1 className="text-lg font-semibold shop-rgb-text">Nouveau mot de passe</h1>
        {feedback && (
          <div
            role={feedback.kind === "error" ? "alert" : "status"}
            aria-live={feedback.kind === "error" ? "assertive" : "polite"}
            data-testid="reset-password-feedback"
            className={`rounded-xl border px-4 py-3 text-sm ${
              feedback.kind === "error"
                ? "border-red-300/60 bg-red-950/75 text-red-50"
                : "border-emerald-300/50 bg-emerald-950/70 text-emerald-50"
            }`}
          >
            {feedback.message}
          </div>
        )}
        {!ready && (
          <p className="text-xs opacity-70">
            Ouvre cette page depuis le lien reçu par mail pour pouvoir changer ton mot de passe.
          </p>
        )}
        <div className="relative">
          <label htmlFor="new-password" className="mb-2 block text-sm font-medium">Nouveau mot de passe</label>
          <input
            id="new-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full glass-input shop-rgb-search rounded-lg px-4 py-3 pr-11 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            data-testid="new-password-input"
          />
          <Lock className="absolute right-3 top-[2.65rem] h-5 w-5 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
        </div>
        <div className="relative">
          <label htmlFor="confirm-new-password" className="mb-2 block text-sm font-medium">Confirmer le nouveau mot de passe</label>
          <input
            id="confirm-new-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full glass-input shop-rgb-search rounded-lg px-4 py-3 pr-11 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            data-testid="confirm-new-password-input"
          />
          <ShieldCheck className="absolute right-3 top-[2.65rem] h-5 w-5 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
        </div>
        <button
          type="submit"
          disabled={saving || !ready}
          className="w-full shop-rgb-button shop-rgb-text rounded-lg py-3 font-medium disabled:opacity-50"
        >
          {saving ? "Patientez..." : "Valider"}
        </button>
      </form>
    </div>
  );
}
