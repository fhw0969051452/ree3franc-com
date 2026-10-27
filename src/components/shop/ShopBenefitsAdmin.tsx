import { useEffect, useState } from "react";
import { Copy, Gift, Ticket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type Benefit = {
  id: string;
  kind: "coupon" | "gift_card";
  active: boolean;
  discount_type: "percent" | "fixed" | null;
  discount_value: number | null;
  balance_cents: number;
  redemption_count: number;
  max_redemptions: number | null;
  expires_at: string | null;
  created_at: string;
};

type BenefitDraft = {
  kind: "coupon" | "gift_card";
  value: string;
  minimum: string;
  maxRedemptions: string;
};

const blank = (): BenefitDraft => ({ kind: "coupon", value: "", minimum: "", maxRedemptions: "" });
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const makeCode = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return `CENTRAL-${Array.from(bytes, value => alphabet[value % alphabet.length]).join("")}`;
};
const hashCode = async (value: string) => {
  const bytes = new TextEncoder().encode(value.trim().toUpperCase().replace(/\s+/g, ""));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
};
const euro = (cents: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);

export function ShopBenefitsAdmin() {
  const [items, setItems] = useState<Benefit[]>([]);
  const [draft, setDraft] = useState<BenefitDraft>(blank);
  const [revealedCode, setRevealedCode] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const { data, error } = await supabase.from("shop_benefit_codes")
      .select("id,kind,active,discount_type,discount_value,balance_cents,redemption_count,max_redemptions,expires_at,created_at")
      .order("created_at", { ascending: false }).limit(100);
    if (error) {
      toast({ title: "Chargement impossible", description: error.message, variant: "destructive" });
      return;
    }
    setItems(data as Benefit[]);
  };

  useEffect(() => { void refresh(); }, []);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(draft.value);
    if (!Number.isFinite(amount) || amount <= 0 || (draft.kind === "coupon" && amount > 100) || (draft.kind === "gift_card" && amount > 100000)) {
      toast({ title: "Montant invalide", description: "Saisissez une valeur supérieure à zéro.", variant: "destructive" });
      return;
    }
    const minimum = Math.round(Number(draft.minimum || 0) * 100);
    const maxRedemptions = draft.maxRedemptions ? Number(draft.maxRedemptions) : null;
    if (!Number.isFinite(minimum) || minimum < 0 || minimum > 10000000 || (maxRedemptions !== null && (!Number.isInteger(maxRedemptions) || maxRedemptions < 1))) {
      toast({ title: "Conditions invalides", variant: "destructive" });
      return;
    }
    setBusy(true);
    const code = makeCode();
    const row = draft.kind === "gift_card"
      ? { code_hash: await hashCode(code), kind: draft.kind, balance_cents: Math.round(amount * 100) }
      : {
          code_hash: await hashCode(code),
          kind: draft.kind,
          discount_type: "percent",
          discount_value: Math.round(amount),
          minimum_order_cents: minimum,
          max_redemptions: maxRedemptions,
        };
    const { error } = await supabase.from("shop_benefit_codes").insert(row as never);
    setBusy(false);
    if (error) {
      toast({ title: "Création impossible", description: error.message, variant: "destructive" });
      return;
    }
    setRevealedCode(code);
    setDraft(blank());
    await refresh();
    toast({ title: draft.kind === "coupon" ? "Coupon créé" : "Carte cadeau créée", description: "Copiez le code maintenant : il ne sera plus affiché après actualisation." });
  };

  const toggle = async (item: Benefit) => {
    const { error } = await supabase.from("shop_benefit_codes").update({ active: !item.active }).eq("id", item.id);
    if (error) toast({ title: "Mise à jour impossible", description: error.message, variant: "destructive" });
    else await refresh();
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(revealedCode);
      toast({ title: "Code copié" });
    } catch {
      toast({ title: "Copie impossible", description: "Sélectionnez et copiez le code manuellement.", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-border bg-card/60 p-4">
        <h3 className="flex items-center gap-2 font-semibold"><Gift className="h-4 w-4 text-primary" />Créer un avantage client</h3>
        <p className="mt-1 text-sm text-muted-foreground">Les codes bruts ne sont affichés qu’une seule fois ; seule leur empreinte est conservée côté serveur.</p>
        <form onSubmit={event => void create(event)} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">Type
            <select className="h-10 rounded-md border bg-background px-3" value={draft.kind} onChange={event => setDraft(value => ({ ...value, kind: event.target.value as BenefitDraft["kind"] }))}>
              <option value="coupon">Coupon de réduction</option>
              <option value="gift_card">Carte cadeau</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm">{draft.kind === "coupon" ? "Réduction (%)" : "Montant de la carte (€)"}
            <Input type="number" min="0.01" max={draft.kind === "coupon" ? 100 : 100000} step={draft.kind === "coupon" ? 1 : 0.01} required value={draft.value} onChange={event => setDraft(value => ({ ...value, value: event.target.value }))} />
          </label>
          {draft.kind === "coupon" && <>
            <label className="grid gap-1 text-sm">Minimum de commande (€)
              <Input type="number" min="0" step="0.01" value={draft.minimum} onChange={event => setDraft(value => ({ ...value, minimum: event.target.value }))} />
            </label>
            <label className="grid gap-1 text-sm">Nombre maximal d’utilisations
              <Input type="number" min="1" step="1" value={draft.maxRedemptions} onChange={event => setDraft(value => ({ ...value, maxRedemptions: event.target.value }))} />
            </label>
          </>}
          <Button className="sm:col-span-2" type="submit" disabled={busy}>{busy ? "Création…" : "Générer un code sécurisé"}</Button>
        </form>
        {revealedCode && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
            <code className="min-w-0 flex-1 break-all font-mono font-bold">{revealedCode}</code>
            <Button type="button" size="sm" variant="outline" onClick={() => void copyCode()}><Copy className="mr-2 h-4 w-4" />Copier</Button>
            <Button type="button" size="icon" variant="ghost" aria-label="Masquer le code" onClick={() => setRevealedCode("")}><Trash2 className="h-4 w-4" /></Button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <h3 className="flex items-center gap-2 font-semibold"><Ticket className="h-4 w-4 text-primary" />Codes émis</h3>
        {!items.length && <p className="text-sm text-muted-foreground">Aucun coupon ni carte cadeau créé.</p>}
        {items.map(item => (
          <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm">
            {item.kind === "coupon" ? <Ticket className="h-4 w-4 text-primary" /> : <Gift className="h-4 w-4 text-primary" />}
            <span className="min-w-0 flex-1">
              {item.kind === "coupon"
                ? `Coupon · ${item.discount_value}% · ${item.redemption_count}${item.max_redemptions ? `/${item.max_redemptions}` : ""} utilisations`
                : `Carte cadeau · solde restant ${euro(item.balance_cents)}`}
            </span>
            <span className={item.active ? "text-emerald-600" : "text-muted-foreground"}>{item.active ? "Actif" : "Désactivé"}</span>
            <Button size="sm" variant="outline" onClick={() => void toggle(item)}>{item.active ? "Désactiver" : "Réactiver"}</Button>
          </div>
        ))}
      </div>
    </div>
  );
}
