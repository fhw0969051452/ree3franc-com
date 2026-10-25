import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { useCart } from "@/context/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { addOrder, type Order } from "@/lib/shopStore";
import { marketplaceMeta } from "@/data/marketplaces";
import { ExternalLink, Gift, Ticket } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const EMPTY = { name: "", email: "", phone: "", address: "", city: "", zip: "", country: "France" };
const PAYMENTS: { id: Order["payment"]; label: string }[] = [
  { id: "card", label: "Carte bancaire / Apple Pay / Google Pay (Stripe, international)" }, { id: "paypal", label: "PayPal (compte ou carte)" },
  { id: "transfer", label: "Virement" }, { id: "cod", label: "Paiement à la livraison" },
];

/** Tunnel de commande : coordonnées client, paiement, enregistrement de la commande. */
export const CheckoutDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) => {
  const { items, total, clear, setOpen: setCartOpen } = useCart();
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [payment, setPayment] = useState<Order["payment"]>("card");
  const [note, setNote] = useState("");
  const [done, setDone] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [payError, setPayError] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [giftCardCode, setGiftCardCode] = useState("");
  const [giftCardId, setGiftCardId] = useState("");
  const [giftCards, setGiftCards] = useState<{ id: string; balance_cents: number }[]>([]);
  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [key]: e.target.value }));
  const external = items.filter(i => i.affiliateUrl);

  useEffect(() => {
    if (!open || !user) return;
    void supabase.from("profiles")
      .select("display_name,phone,shipping_address,shipping_city,shipping_postal_code,shipping_country")
      .eq("id", user.user_id).maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          toast({ title: "Coordonnées non chargées", description: error.message, variant: "destructive" });
          return;
        }
        if (data) setForm(current => ({
          name: current.name || data.display_name || user.name,
          email: current.email || user.email,
          phone: current.phone || data.phone || "",
          address: current.address || data.shipping_address || "",
          city: current.city || data.shipping_city || "",
          zip: current.zip || data.shipping_postal_code || "",
          country: current.country || data.shipping_country || "France",
        }));
      });
    void supabase.from("shop_benefit_codes")
      .select("id,balance_cents").eq("kind", "gift_card").eq("active", true).gt("balance_cents", 0)
      .then(({ data, error }) => {
        if (error) {
          toast({ title: "Cartes cadeaux non chargées", description: error.message, variant: "destructive" });
          return;
        }
        setGiftCards(data ?? []);
      });
  }, [open, user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!items.length) return;
    if (!/^\S+@\S+\.\S+$/.test(form.email)) { toast({ title: "E-mail invalide", variant: "destructive" }); return; }
    const lines = items.map(i => ({ id: i.id, name: i.name, price: i.price, qty: i.qty, marketplace: i.marketplace, affiliateUrl: i.affiliateUrl }));
    const local: Order = {
      id: `CMD-${Date.now().toString(36).toUpperCase()}`, createdAt: new Date().toISOString(), total, status: "pending_payment",
      customer: form, payment, note: note || undefined, lines,
    };
    setBusy(true); setPayError("");
    const { data, error } = await supabase.functions.invoke("shop-checkout", {
      body: {
        action: "checkout", payment, customer: form, note, lines,
        couponCode, giftCardCode, giftCardId: giftCardId || undefined,
        returnUrl: `${window.location.origin}/magasin`,
      },
    });
    setBusy(false);
    if (error || !data) {
      const code = data?.error ?? error?.message ?? "checkout_failed";
      const message = code === "coupon_invalid" ? "Ce coupon est invalide, expiré ou ses conditions ne sont pas remplies."
        : code === "gift_card_invalid" ? "Cette carte cadeau est invalide, expirée ou son solde est épuisé."
        : code === "gift_card_already_claimed" ? "Cette carte cadeau est déjà associée à un autre compte."
        : code === "gift_card_login_required" ? "Connectez-vous pour utiliser une carte cadeau enregistrée."
        : code === "invalid_session" ? "Votre session a expiré. Reconnectez-vous puis réessayez."
        : "La commande n’a pas pu être préparée. Votre panier est conservé.";
      setPayError(message);
      toast({ title: "Commande non finalisée", description: message, variant: "destructive" });
      return;
    }
    if (data.error && !data.orderId) {
      const message = data.error === "coupon_invalid" ? "Ce coupon est invalide, expiré ou ses conditions ne sont pas remplies."
        : data.error === "gift_card_invalid" ? "Cette carte cadeau est invalide, expirée ou son solde est épuisé."
        : data.error === "gift_card_already_claimed" ? "Cette carte cadeau est déjà associée à un autre compte."
        : "La commande n’a pas pu être préparée.";
      setPayError(message);
      toast({ title: "Vérifiez vos avantages", description: message, variant: "destructive" });
      return;
    }
    const order: Order = {
      ...local,
      id: data.orderId ?? local.id,
      total: Number(data.total ?? total),
      status: data.paid ? "paid" : data.error ? "cancelled" : "pending_payment",
      couponDiscountCents: Number(data.couponDiscountCents ?? 0),
      giftCardDiscountCents: Number(data.giftCardDiscountCents ?? 0),
    };
    if (data?.url) {
      addOrder(order);
      clear();
      window.location.assign(data.url);
      return;
    }
    addOrder(order);
    const reason: string = data?.error ?? error?.message ?? "";
    if (reason) {
      const message = reason.endsWith("_not_configured")
        ? "Ce moyen de paiement n’est pas activé. Les avantages ont été libérés et votre panier est conservé."
        : `Paiement indisponible : ${reason}. Votre panier est conservé.`;
      setPayError(message);
      toast({ title: "Paiement indisponible", description: message, variant: "destructive" });
      if (order.status === "cancelled") {
        setDone(order);
        return;
      }
    }
    clear();
    setDone(order);
  };
  const close = (v: boolean) => {
    onOpenChange(v);
    if (!v) {
      setDone(null); setForm(EMPTY); setCouponCode(""); setGiftCardCode(""); setGiftCardId(""); setPayError("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto" data-testid="checkout-dialog">
        <DialogHeader>
          <DialogTitle>{done ? "Commande enregistrée" : "Finaliser la commande"}</DialogTitle>
          <DialogDescription>{done ? `Numéro ${done.id}` : `${items.length} article(s) · ${total.toLocaleString("fr-FR")} €`}</DialogDescription>
        </DialogHeader>
        {done ? (
          <div className="space-y-3 text-sm">
            {payError && <p role="alert" className="rounded-md border border-destructive/50 p-2 text-destructive">{payError}</p>}
            <p>Merci {done.customer.name}. Votre commande est <strong>{done.status === "paid" ? "confirmée et payée" : done.status === "cancelled" ? "annulée ; les avantages réservés ont été libérés" : "en attente de paiement"}</strong>. Retrouvez les détails dans votre espace client.</p>
            {done.lines.some(l => l.affiliateUrl) && <p className="font-semibold">Articles vendus par une marketplace partenaire : finalisez-les sur leur site.</p>}
            <ul className="space-y-1">
              {done.lines.filter(l => l.affiliateUrl).map(l => (
                <li key={l.id}><a className="inline-flex items-center gap-2 text-primary underline" href={l.affiliateUrl} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" />{l.name} · {marketplaceMeta(l.marketplace as never).label}</a></li>
              ))}
            </ul>
            <Button onClick={() => close(false)}>Fermer</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <Input required placeholder="Nom complet" value={form.name} onChange={set("name")} />
              <Input required type="email" placeholder="E-mail" value={form.email} onChange={set("email")} />
              <Input placeholder="Téléphone" value={form.phone} onChange={set("phone")} />
              <Input required placeholder="Adresse" value={form.address} onChange={set("address")} />
              <Input required placeholder="Code postal" value={form.zip} onChange={set("zip")} />
              <Input required placeholder="Ville" value={form.city} onChange={set("city")} />
              <Input required placeholder="Pays" value={form.country} onChange={set("country")} />
            </div>
            {user && giftCards.length > 0 && (
              <label className="grid gap-1 text-sm">
                <span className="flex items-center gap-2"><Gift className="h-4 w-4 text-primary" />Carte cadeau enregistrée</span>
                <select className="h-10 rounded-md border border-border bg-background px-3" value={giftCardId} onChange={event => { setGiftCardId(event.target.value); setGiftCardCode(""); }}>
                  <option value="">Ne pas utiliser</option>
                  {giftCards.map(card => <option key={card.id} value={card.id}>Solde { (card.balance_cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" }) }</option>)}
                </select>
              </label>
            )}
            <div className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                <span className="flex items-center gap-2"><Ticket className="h-4 w-4 text-primary" />Coupon</span>
                <Input autoComplete="off" placeholder="Code de réduction" value={couponCode} onChange={event => setCouponCode(event.target.value)} />
              </label>
              {!giftCardId && <label className="grid gap-1 text-sm">
                <span className="flex items-center gap-2"><Gift className="h-4 w-4 text-primary" />Code de carte cadeau</span>
                <Input autoComplete="off" placeholder="CENTRAL-…" value={giftCardCode} onChange={event => setGiftCardCode(event.target.value)} />
              </label>}
            </div>
            {payError && <p role="alert" className="rounded-md border border-destructive/40 p-2 text-sm text-destructive">{payError}</p>}
            <fieldset className="grid grid-cols-2 gap-2">
              <legend className="mb-1 text-sm font-semibold">Mode de paiement</legend>
              {PAYMENTS.map(p => (
                <label key={p.id} className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm">
                  <input type="radio" name="payment" checked={payment === p.id} onChange={() => setPayment(p.id)} />{p.label}
                </label>
              ))}
            </fieldset>
            <Input placeholder="Note pour la livraison (facultatif)" value={note} onChange={e => setNote(e.target.value)} />
            {external.length > 0 && <p className="text-xs text-muted-foreground">{external.length} article(s) proviennent d'une marketplace partenaire : un lien d'achat vous sera donné après validation.</p>}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => { close(false); setCartOpen(true); }}>Retour au panier</Button>
              <Button type="submit" className="flex-1" disabled={!items.length || busy}>{busy ? "Préparation de la commande…" : `Continuer · ${total.toLocaleString("fr-FR")} €`}</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
