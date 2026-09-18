import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Lock, ShieldCheck } from "lucide-react";

export default function ResetPassword() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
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
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Les deux mots de passe ne sont pas identiques.");
      return;
    }
    setError(null);
    setSaving(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (updateError) {
      toast.error(updateError.message);
      return;
    }
    toast.success("Mot de passe modifié.");
    window.location.href = "/profil";
  };

  return (
    <div className="login-theme-exclusion min-h-screen flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="glass-panel w-full max-w-sm rounded-2xl px-6 py-10 space-y-6"
        data-testid="reset-password-form"
      >
        <h1 className="text-lg font-semibold shop-rgb-text">Nouveau mot de passe</h1>
        {!ready && (
          <p className="text-xs opacity-70">
            Ouvre cette page depuis le lien reçu par mail pour pouvoir changer ton mot de passe.
          </p>
        )}
        <div className="relative">
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full glass-input shop-rgb-search rounded-lg px-4 py-3 pr-11 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder=""
          />
          <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
        </div>
        <div className="relative">
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (error) setError(null);
            }}
            className="w-full glass-input shop-rgb-search rounded-lg px-4 py-3 pr-11 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder=""
          />
          <ShieldCheck className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 pointer-events-none" aria-hidden="true" />
          {error && (
            <div
              role="alert"
              className="rgb-color-exclusion absolute left-0 top-full z-20 mt-2 w-full rounded-xl border border-destructive/60 bg-black/80 px-3 py-2 text-xs text-destructive-foreground backdrop-blur-md"
            >
              {error}
            </div>
          )}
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
