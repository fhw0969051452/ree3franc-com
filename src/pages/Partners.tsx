import { useEffect, useState, useCallback } from "react";
import { ArrowUpRight, Eye, EyeOff, Trash2 } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { ServicePromotions } from "@/components/ServicePromotions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/contexts/LocaleContext";
import { PARTNER_LABELS } from "@/lib/serviceLinks";
import { supabase } from "@/integrations/supabase/client";
import { useIsAdmin } from "@/hooks/use-is-admin";

type Partner = {
  id: string; name: string; url: string; description: string | null;
  logo_url: string | null; image_url: string | null;
  is_affiliate: boolean; is_hidden: boolean; position: number;
};

const BUCKET = "partner-logos";
const PREFIX = "storage:";

async function resolveMedia(value: string | null) {
  if (!value) return null;
  if (!value.startsWith(PREFIX)) return value;
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(value.slice(PREFIX.length), 60 * 60 * 24);
  return data?.signedUrl ?? null;
}

async function upload(file: File | null) {
  if (!file) return null;
  const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file);
  if (error) throw error;
  return `${PREFIX}${path}`;
}

const safeUrl = (u: string) => /^https?:\/\//i.test(u);

function PartnerCard({ p, admin, onChange }: { p: Partner; admin: boolean; onChange: () => void }) {
  const [logo, setLogo] = useState<string | null>(null);
  const [image, setImage] = useState<string | null>(null);
  useEffect(() => { resolveMedia(p.logo_url).then(setLogo); resolveMedia(p.image_url).then(setImage); }, [p.logo_url, p.image_url]);
  const toggle = async () => { await supabase.from("partners").update({ is_hidden: !p.is_hidden }).eq("id", p.id); onChange(); };
  const remove = async () => { if (!confirm(`Supprimer ${p.name} ?`)) return; await supabase.from("partners").delete().eq("id", p.id); onChange(); };
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4" data-testid="partner-card">
      {image && <img src={image} alt={p.name} className="aspect-video w-full rounded-md object-cover" loading="lazy" />}
      <div className="flex items-center gap-3">
        {logo && <img src={logo} alt={`Logo ${p.name}`} className="h-14 w-14 rounded-md object-contain" loading="lazy" />}
        <div>
          <h3 className="text-lg font-semibold text-card-foreground">{p.name}</h3>
          {p.is_affiliate && <p className="text-xs text-muted-foreground">Lien affilié</p>}
          {admin && p.is_hidden && <p className="text-xs text-destructive">Masqué au public</p>}
        </div>
      </div>
      {p.description && <p className="text-sm text-muted-foreground">{p.description}</p>}
      <Button asChild variant="outline" className="self-start">
        <a href={p.url} target="_blank" rel={p.is_affiliate ? "sponsored noopener noreferrer" : "noopener noreferrer"}>{p.name}<ArrowUpRight aria-hidden="true" /></a>
      </Button>
      {admin && <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={toggle}>{p.is_hidden ? <><Eye />Afficher</> : <><EyeOff />Masquer</>}</Button>
        <Button size="sm" variant="destructive" onClick={remove}><Trash2 />Supprimer</Button>
      </div>}
    </article>
  );
}

function PartnerForm({ onSaved }: { onSaved: () => void }) {
  const [name, setName] = useState(""); const [url, setUrl] = useState(""); const [description, setDescription] = useState("");
  const [logoUrl, setLogoUrl] = useState(""); const [imageUrl, setImageUrl] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null); const [imageFile, setImageFile] = useState<File | null>(null);
  const [affiliate, setAffiliate] = useState(false); const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg("");
    if (!name.trim() || !safeUrl(url)) { setMsg("Nom et lien (https://…) obligatoires."); return; }
    setBusy(true);
    try {
      const logo = (await upload(logoFile)) ?? (safeUrl(logoUrl) ? logoUrl : null);
      const image = (await upload(imageFile)) ?? (safeUrl(imageUrl) ? imageUrl : null);
      const { error } = await supabase.from("partners").insert({ name: name.trim(), url, description: description.trim() || null, logo_url: logo, image_url: image, is_affiliate: affiliate, is_hidden: hidden });
      if (error) throw error;
      setName(""); setUrl(""); setDescription(""); setLogoUrl(""); setImageUrl(""); setLogoFile(null); setImageFile(null);
      setMsg("Partenaire ajouté."); onSaved();
    } catch (err) { setMsg(`Échec : ${(err as Error).message}`); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-2" data-testid="partner-form">
      <h2 className="text-xl font-bold text-card-foreground sm:col-span-2">Ajouter un partenaire (mode manuel)</h2>
      <Input placeholder="Nom" value={name} onChange={(e) => setName(e.target.value)} />
      <Input placeholder="Lien https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
      <Input className="sm:col-span-2" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
      <label className="text-sm text-card-foreground">Logo (fichier)<Input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} /></label>
      <label className="text-sm text-card-foreground">ou lien du logo<Input placeholder="https://…" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} /></label>
      <label className="text-sm text-card-foreground">Image (fichier)<Input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} /></label>
      <label className="text-sm text-card-foreground">ou lien de l'image<Input placeholder="https://…" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} /></label>
      <label className="flex items-center gap-2 text-sm text-card-foreground"><input type="checkbox" checked={affiliate} onChange={(e) => setAffiliate(e.target.checked)} />Lien d'affiliation</label>
      <label className="flex items-center gap-2 text-sm text-card-foreground"><input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />Masquer au public</label>
      <Button type="submit" disabled={busy} className="sm:col-span-2">{busy ? "Enregistrement…" : "Ajouter"}</Button>
      {msg && <p className="text-sm text-muted-foreground sm:col-span-2">{msg}</p>}
    </form>
  );
}

export default function Partners() {
  const { locale } = useLocale();
  const admin = useIsAdmin();
  const [partners, setPartners] = useState<Partner[]>([]);
  const load = useCallback(async () => {
    const { data } = await supabase.from("partners").select("*").order("position").order("created_at");
    setPartners((data as Partner[]) ?? []);
  }, []);
  useEffect(() => { load(); }, [load, admin]);
  return (
    <PageShell>
      <header className="container mx-auto px-4 pt-32 pb-8">
        <h1 className="text-3xl font-bold text-foreground">{PARTNER_LABELS[locale]}</h1>
        <p className="mt-4 text-primary">Central 20158</p>
      </header>
      <section className="container mx-auto grid gap-6 px-4 pb-10">
        {admin && <PartnerForm onSaved={load} />}
        {partners.length > 0 && <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {partners.map((p) => <PartnerCard key={p.id} p={p} admin={admin} onChange={load} />)}
        </div>}
      </section>
      <ServicePromotions partners />
    </PageShell>
  );
}
