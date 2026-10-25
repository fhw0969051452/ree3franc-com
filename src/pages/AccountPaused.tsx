import { useState } from "react";
import { LogOut, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function AccountPaused() {
  const { user, logout, refreshProfile } = useAuth();
  const [busy, setBusy] = useState(false);

  const resume = async () => {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from("profiles")
      .upsert({ id: user.user_id, account_paused: false, updated_at: new Date().toISOString() });
    if (error) {
      setBusy(false);
      toast.error(`Réactivation impossible : ${error.message}`);
      return;
    }
    await refreshProfile();
    setBusy(false);
    toast.success("Votre espace est de nouveau actif.");
  };

  return (
    <main className="directory-page flex min-h-screen items-center justify-center px-4 py-12">
      <section className="login-side-panel-glass w-full max-w-xl space-y-5 rounded-[2rem] border px-7 py-8 text-center sm:px-12 sm:py-12">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-primary">Espace membre</p>
        <h1 className="font-display text-3xl font-black">Votre compte est en pause</h1>
        <p className="text-sm text-muted-foreground">
          Votre profil et vos données sont conservés. Réactivez votre espace pour retrouver l’accès au site.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button type="button" disabled={busy} onClick={() => void resume()}>
            <Play className="mr-2 h-4 w-4" />{busy ? "Réactivation…" : "Réactiver mon compte"}
          </Button>
          <Button type="button" variant="outline" disabled={busy} onClick={() => void logout()}>
            <LogOut className="mr-2 h-4 w-4" />Se déconnecter
          </Button>
        </div>
      </section>
    </main>
  );
}
