import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { CalendarDays, Edit3, Mic2, Plus, Save, Trash2, Volume2 } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { ANNOUNCEMENT_LANGUAGES, getHubVoiceProfiles, getVoiceProfileOptionLabel, VOICE_PROFILES } from "@/data/trainAnnouncements";
import type { ManualHubAnnouncement } from "@/lib/manualHubAnnouncements";
import { toast } from "sonner";

type FormState = Omit<ManualHubAnnouncement, "id" | "created_at" | "updated_at" | "created_by">;

const emptyForm: FormState = {
  title: "",
  hub_type: "train",
  place: "Parc",
  message: "",
  language: "fr-FR",
  voice_id: "claire-fr",
  ambience: "ambiance positive",
  scheduled_date: null,
  start_time: null,
  end_time: null,
  is_enabled: true,
  priority: 0,
};

const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const statusOf = (item: ManualHubAnnouncement) => {
  if (!item.is_enabled) return "Désactivée";
  if (!item.scheduled_date) return "Active";
  const today = dateKey(new Date());
  if (item.scheduled_date > today) return "Programmée";
  if (item.scheduled_date < today) return "Terminée";
  return "Active aujourd’hui";
};

export default function AnnouncementManager() {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<ManualHubAnnouncement[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("manual_hub_announcements").select("*").order("priority", { ascending: false }).order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setItems((data as ManualHubAnnouncement[] | null) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    if (user?.role === "admin") void load();
  }, [user?.role]);

  const selectedKey = dateKey(selectedDate);
  const visibleItems = useMemo(
    () => items.filter((item) => !item.scheduled_date || item.scheduled_date === selectedKey),
    [items, selectedKey],
  );
  const scheduledDays = useMemo(
    () => items.filter((item) => item.scheduled_date).map((item) => new Date(`${item.scheduled_date}T12:00:00`)),
    [items],
  );
  const availableVoiceProfiles = useMemo(() => {
    const profiles = getHubVoiceProfiles(form.hub_type).filter((voice) => voice.lang === form.language);
    const selected = VOICE_PROFILES.find((voice) => voice.id === form.voice_id);
    return selected && selected.lang === form.language && !profiles.some((voice) => voice.id === selected.id)
      ? [selected, ...profiles]
      : profiles;
  }, [form.hub_type, form.language, form.voice_id]);

  if (authLoading) return <PageShell><div className="mx-auto max-w-6xl px-4 py-32 text-center text-muted-foreground">Chargement…</div></PageShell>;
  if (!user || user.role !== "admin") return <Navigate to="/login" replace />;

  const resetForm = () => {
    setEditingId(null);
    setForm({ ...emptyForm, scheduled_date: selectedKey });
  };

  const edit = (item: ManualHubAnnouncement) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      hub_type: item.hub_type,
      place: item.place,
      message: item.message,
      language: item.language,
      voice_id: item.voice_id,
      ambience: item.ambience,
      scheduled_date: item.scheduled_date,
      start_time: item.start_time?.slice(0, 5) ?? null,
      end_time: item.end_time?.slice(0, 5) ?? null,
      is_enabled: item.is_enabled,
      priority: item.priority,
    });
  };

  const save = async () => {
    if (!form.title.trim() || !form.message.trim() || !form.place.trim()) {
      toast.error("Titre, lieu et message sont nécessaires.");
      return;
    }
    const payload = { ...form, start_time: form.start_time || null, end_time: form.end_time || null, scheduled_date: form.scheduled_date || null };
    const request = editingId
      ? supabase.from("manual_hub_announcements").update(payload).eq("id", editingId)
      : supabase.from("manual_hub_announcements").insert({ ...payload, created_by: user.user_id });
    const { error } = await request;
    if (error) return toast.error(error.message);
    toast.success(editingId ? "Annonce mise à jour" : "Annonce créée");
    resetForm();
    await load();
  };

  const toggle = async (item: ManualHubAnnouncement) => {
    const { error } = await supabase.from("manual_hub_announcements").update({ is_enabled: !item.is_enabled }).eq("id", item.id);
    if (error) return toast.error(error.message);
    await load();
  };

  const remove = async (id: string) => {
    if (!window.confirm("Supprimer cette annonce ?")) return;
    const { error } = await supabase.from("manual_hub_announcements").delete().eq("id", id);
    if (error) return toast.error(error.message);
    if (editingId === id) resetForm();
    await load();
  };

  const preview = () => {
    if (!("speechSynthesis" in window) || !form.message.trim()) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(form.message);
    utterance.lang = form.language;
    const profile = VOICE_PROFILES.find((voice) => voice.id === form.voice_id);
    utterance.rate = profile?.rate ?? 0.94;
    utterance.pitch = profile?.pitch ?? 1;
    const voices = window.speechSynthesis.getVoices();
    utterance.voice = voices.find((voice) => voice.lang.replace("_", "-") === form.language) ?? null;
    window.speechSynthesis.speak(utterance);
  };

  const fieldClass = "border-border bg-background/75";
  const selectClass = "h-10 w-full rounded-md border border-border bg-background/75 px-3 text-sm text-foreground";

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8" data-testid="announcement-manager-page">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="neon-rgb-text-mini text-xs font-bold uppercase">Hubs Train & Baie</p>
            <h1 className="mt-2 font-heading text-3xl font-bold text-foreground sm:text-4xl">Gestion des annonces</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Planification locale, voix de l’appareil et diffusion indépendante de la génération automatique.</p>
          </div>
          <Button onClick={resetForm} variant="outline"><Plus className="mr-2 h-4 w-4" />Nouvelle annonce</Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
          <section className="theme-panel-surface rounded-lg border border-border p-4">
            <div className="mb-3 flex items-center gap-2 font-semibold text-foreground"><CalendarDays className="h-4 w-4 text-primary" />Calendrier</div>
            <Calendar mode="single" selected={selectedDate} onSelect={(day) => day && setSelectedDate(day)} modifiers={{ scheduled: scheduledDays }} modifiersClassNames={{ scheduled: "ring-1 ring-primary text-primary" }} className="mx-auto" />
            <p className="mt-3 text-xs text-muted-foreground">Les annonces sans date restent actives tous les jours. Les jours cerclés contiennent une programmation.</p>
          </section>

          <section className="theme-panel-surface rounded-lg border border-border p-5">
            <div className="mb-5 flex items-center gap-2"><Mic2 className="h-5 w-5 text-primary" /><h2 className="font-heading text-xl font-bold text-foreground">{editingId ? "Modifier l’annonce" : "Créer une annonce"}</h2></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm text-muted-foreground">Titre<Input className={fieldClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
              <label className="grid gap-1.5 text-sm text-muted-foreground">Lieu<Input className={fieldClass} value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} /></label>
              <label className="grid gap-1.5 text-sm text-muted-foreground">Hub<select className={selectClass} value={form.hub_type} onChange={(e) => setForm({ ...form, hub_type: e.target.value as FormState["hub_type"] })}><option value="train">Train</option><option value="ferry">Baie</option><option value="both">Les deux</option></select></label>
              <label className="grid gap-1.5 text-sm text-muted-foreground">Ambiance<Input className={fieldClass} value={form.ambience} onChange={(e) => setForm({ ...form, ambience: e.target.value })} /></label>
              <label className="grid gap-1.5 text-sm text-muted-foreground">Langue<select className={selectClass} value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value, voice_id: "auto" })}>{ANNOUNCEMENT_LANGUAGES.filter((item) => item.code !== "auto").map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}</select></label>
              <label className="grid gap-1.5 text-sm text-muted-foreground">Voix<select className={selectClass} value={form.voice_id} onChange={(e) => setForm({ ...form, voice_id: e.target.value })}><option value="auto">Voix locale automatique</option>{availableVoiceProfiles.map((voice, index) => <option key={voice.id} value={voice.id}>{getVoiceProfileOptionLabel(voice, index)}</option>)}</select></label>
              <label className="grid gap-1.5 text-sm text-muted-foreground">Date<Input type="date" className={fieldClass} value={form.scheduled_date ?? ""} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value || null })} /></label>
              <label className="grid gap-1.5 text-sm text-muted-foreground">Priorité<Input type="number" className={fieldClass} value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} /></label>
              <label className="grid gap-1.5 text-sm text-muted-foreground">Début<Input type="time" className={fieldClass} value={form.start_time ?? ""} onChange={(e) => setForm({ ...form, start_time: e.target.value || null })} /></label>
              <label className="grid gap-1.5 text-sm text-muted-foreground">Fin<Input type="time" className={fieldClass} value={form.end_time ?? ""} onChange={(e) => setForm({ ...form, end_time: e.target.value || null })} /></label>
              <label className="grid gap-1.5 text-sm text-muted-foreground sm:col-span-2">Message<Textarea className={`${fieldClass} min-h-28`} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button onClick={save}><Save className="mr-2 h-4 w-4" />Enregistrer</Button>
              <Button onClick={preview} variant="outline"><Volume2 className="mr-2 h-4 w-4" />Écouter</Button>
              <label className="ml-auto flex items-center gap-2 text-sm text-foreground"><Switch checked={form.is_enabled} onCheckedChange={(checked) => setForm({ ...form, is_enabled: checked })} />Diffusion active</label>
            </div>
          </section>
        </div>

        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-heading text-xl font-bold text-foreground">Annonces du {selectedDate.toLocaleDateString("fr-FR")}</h2><span className="text-sm text-muted-foreground">{visibleItems.length} annonce{visibleItems.length > 1 ? "s" : ""}</span></div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {visibleItems.map((item) => (
              <article key={item.id} className="theme-panel-surface rounded-lg border border-border p-4" data-testid={`managed-announcement-${item.id}`}>
                <div className="flex items-start justify-between gap-3"><div><p className="neon-rgb-text-mini text-xs font-bold uppercase">{item.hub_type} · {item.place}</p><h3 className="mt-1 font-semibold text-foreground">{item.title}</h3></div><Switch checked={item.is_enabled} onCheckedChange={() => void toggle(item)} aria-label={`Activer ${item.title}`} /></div>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{item.message}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground"><span>{statusOf(item)}</span><span>·</span><span>{item.language}</span><span>·</span><span>{item.start_time?.slice(0, 5) || "toute la journée"}</span></div>
                <div className="mt-4 flex gap-2"><Button size="sm" variant="outline" onClick={() => edit(item)}><Edit3 className="mr-2 h-3.5 w-3.5" />Modifier</Button><Button size="sm" variant="destructive" onClick={() => void remove(item.id)} aria-label={`Supprimer ${item.title}`}><Trash2 className="h-3.5 w-3.5" /></Button></div>
              </article>
            ))}
            {!loading && !visibleItems.length && <div className="col-span-full rounded-lg border border-dashed border-border py-12 text-center text-muted-foreground">Aucune annonce pour cette date.</div>}
          </div>
        </section>
      </div>
    </PageShell>
  );
}