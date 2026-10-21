import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { useCart } from "@/context/CartContext";
import { addOrder, type Order } from "@/lib/shopStore";
import { marketplaceMeta } from "@/data/marketplaces";
import { ExternalLink } from "lucide-react";

const EMPTY = { name: "", email: "", phone: "", address: "", city: "", zip: "", country: "France" };
const PAYMENTS: { id: Order["payment"]; label: string }[] = [
  { id: "card", label: "Carte bancaire" }, { id: "paypal", label: "PayPal" },
  { id: "transfer", label: "Virement" }, { id: "cod", label: "Paiement à la livraison" },
];

/** Tunnel de commande : coordonnées client, paiement, enregistrement de la commande. */
export const CheckoutDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) => {
  const { items, total, clear, setOpen: setCartOpen } = useCart();
  const [form, setForm] = useState(EMPTY);
  const [payment, setPayment] = useState<Order["payment"]>("card");
  const [note, setNote] = useState("");
  const [done, setDone] = useState<Order | null>(null);
  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [key]: e.target.value }));
  const external = items.filter(i => i.affiliateUrl);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!items.length) return;
    if (!/^\S+@\S+\.\S+$/.test(form.email)) { toast({ title: "E-mail invalide", variant: "destructive" }); return; }
    const order: Order = {
      id: `CMD-${Date.now().toString(36).toUpperCase()}`, createdAt: new Date().toISOString(), total, status: "pending_payment",
      customer: form, payment, note: note || undefined,
      lines: items.map(i => ({ id: i.id, name: i.name, price: i.price, qty: i.qty, marketplace: i.marketplace, affiliateUrl: i.affiliateUrl })),
    };
    addOrder(order);
    clear();
    setDone(order);
  };
  const close = (v: boolean) => { onOpenChange(v); if (!v) { setDone(null); setForm(EMPTY); } };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto" data-testid="checkout-dialog">
        <DialogHeader>
          <DialogTitle>{done ? "Commande enregistrée" : "Finaliser la commande"}</DialogTitle>
          <DialogDescription>{done ? `Numéro ${done.id}` : `${items.length} article(s) · ${total.toLocaleString("fr-FR")} €`}</DialogDescription>
        </DialogHeader>
        {done ? (
          <div className="space-y-3 text-sm">
            <p>Merci {done.customer.name}. Votre commande est <strong>en attente de paiement</strong> ; une confirmation sera envoyée à {done.customer.email}.</p>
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
              <Button type="submit" className="flex-1" disabled={!items.length}>Valider · {total.toLocaleString("fr-FR")} €</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
