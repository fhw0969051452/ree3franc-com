import { PageShell } from "@/components/PageShell";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { LocalizedHead } from "@/components/LocalizedHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { User, LogOut, Mail } from "lucide-react";
import { toast } from "sonner";

type ProfileRow = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  favorite_genre: string | null;
  created_at: string;
};

export default function Profile() {
  const { user, logout, loading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ display_name: "", bio: "", favorite_genre: "", avatar_url: "" });

  useEffect(() => {
    if (!loading && !user) {
      navigate("/connexion");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("id, display_name, avatar_url, bio, favorite_genre, created_at")
      .eq("id", user.user_id)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        setProfile(data as ProfileRow);
        setForm({
          display_name: data.display_name ?? "",
          bio: data.bio ?? "",
          favorite_genre: data.favorite_genre ?? "",
          avatar_url: data.avatar_url ?? "",
        });
      });
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: user.user_id, ...form, updated_at: new Date().toISOString() })
      .eq("id", user.user_id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refreshProfile();
    toast.success("Compte mis à jour.");
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <PageShell className="min-h-screen text-foreground overflow-x-hidden font-sans">
      <LocalizedHead titleKey="profile" />
      <div className="mx-auto w-full max-w-3xl px-4 py-28 space-y-8">
        <div className="flex items-center gap-5">
          <div className="relative h-20 w-20 overflow-hidden rounded-full border border-white/20 bg-white/5">
            {form.avatar_url ? (
              <img src={form.avatar_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <User className="h-full w-full p-5 opacity-70" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-black shop-rgb-text">{form.display_name || user.name}</h1>
            <p className="mt-1 flex items-center gap-2 text-sm opacity-70">
              <Mail className="h-4 w-4" /> {user.email}
            </p>
            {profile && (
              <p className="mt-1 text-xs opacity-50">
                Membre depuis le {new Date(profile.created_at).toLocaleDateString("fr-FR")}
              </p>
            )}
          </div>
          <Button variant="outline" className="rounded-full" onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" /> Quitter
          </Button>
        </div>

        <Card className="border-white/10 bg-white/5 backdrop-blur-sm">
          <CardContent className="space-y-4 p-6">
            <div className="space-y-2">
              <label className="text-sm shop-rgb-text">Pseudo affiché</label>
              <Input
                value={form.display_name}
                onChange={(e) => setForm({ ...form, display_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm shop-rgb-text">Genre préféré</label>
              <Input
                value={form.favorite_genre}
                onChange={(e) => setForm({ ...form, favorite_genre: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm shop-rgb-text">Image de profil (lien)</label>
              <Input value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-sm shop-rgb-text">À propos</label>
              <Textarea rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            </div>
            <Button className="shop-rgb-button shop-rgb-text w-full" disabled={saving} onClick={handleSave}>
              {saving ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
