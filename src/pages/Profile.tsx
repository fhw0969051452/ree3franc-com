import { PageShell } from "@/components/PageShell";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/context/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { useGamification } from "@/contexts/GamificationContext";
import { allProducts } from "@/data/generatedProducts";
import { wishlistApi, recentApi } from "@/components/shop/WidgetDock";
import { LocalizedHead } from "@/components/LocalizedHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { User, LogOut, Mail, Trash2, KeyRound, Gift, Coins, Heart, Clock3, Package, Ticket, MapPin, Pause, UserX } from "lucide-react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";

type ProfileRow = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  favorite_genre: string | null;
  phone: string | null;
  shipping_address: string | null;
  shipping_city: string | null;
  shipping_postal_code: string | null;
  shipping_country: string | null;
  created_at: string;
};

type OrderRow = {
  id: string;
  reference: string;
  status: string;
  total_cents: number;
  currency: string;
  carrier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  created_at: string;
  order_items: { id: string; name: string; quantity: number; unit_price_cents: number }[];
  coupon_discount_cents?: number;
  gift_card_discount_cents?: number;
};

const STATUS_STEPS = ["pending", "paid", "shipped", "delivered"] as const;
const STATUS_LABEL: Record<string, string> = {
  pending_payment: "En attente de paiement",
  pending: "En attente",
  paid: "Payée",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
};

function euros(cents: number, currency = "EUR") {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(cents / 100);
}

export default function Profile() {
  const { locale, t } = useLocale();
  const { user, logout, loading, refreshProfile } = useAuth();
  const { lovaCoins: points, achievements } = useGamification();
  const navigate = useNavigate();
  const cart = useCart();
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [claimingCard, setClaimingCard] = useState(false);
  const [giftCardCode, setGiftCardCode] = useState("");
  const [giftCards, setGiftCards] = useState<{ id: string; balance_cents: number; expires_at: string | null; created_at: string }[]>([]);
  const [pauseDialogOpen, setPauseDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [accountActionBusy, setAccountActionBusy] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>(() => wishlistApi.get());
  const [recent, setRecent] = useState<string[]>(() => recentApi.get());
  const localProducts = useMemo(() => allProducts(), []);
  const localProductsById = useMemo(() => new Map(localProducts.map(product => [product.id, product])), [localProducts]);
  const [form, setForm] = useState({
    display_name: "", bio: "", favorite_genre: "", avatar_url: "",
    phone: "", shipping_address: "", shipping_city: "", shipping_postal_code: "", shipping_country: "France",
  });

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [user, loading, navigate]);

  const loadOrders = async (userId: string) => {
    const [{ data: legacyData, error: legacyError }, { data: shopData, error: shopError }] = await Promise.all([
      supabase
      .from("orders")
      .select("*, order_items(id, name, quantity, unit_price_cents)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
      supabase.from("shop_orders").select("id,status,total,currency,subtotal,created_at,lines,coupon_discount_cents,gift_card_discount_cents")
        .eq("user_id", userId).order("created_at", { ascending: false }).limit(100),
    ]);
    if (legacyError) toast.error(`Commandes du compte : ${legacyError.message}`);
    if (shopError) toast.error(`Commandes du magasin : ${shopError.message}`);
    const legacyOrders = (legacyData as OrderRow[] | null) ?? [];
    const shopOrders = (shopData ?? []).map(order => {
      const lines = Array.isArray(order.lines) ? order.lines as { id: string; name: string; qty: number; price: number }[] : [];
      return {
        id: order.id,
        reference: order.id,
        status: order.status,
        total_cents: Math.round(Number(order.total) * 100),
        currency: order.currency,
        carrier: null,
        tracking_number: null,
        tracking_url: null,
        shipped_at: null,
        delivered_at: null,
        created_at: order.created_at,
        coupon_discount_cents: order.coupon_discount_cents,
        gift_card_discount_cents: order.gift_card_discount_cents,
        order_items: lines.map((line, index) => ({
          id: `${order.id}-${index}`,
          name: line.name,
          quantity: line.qty,
          unit_price_cents: Math.round(line.price * 100),
        })),
      } satisfies OrderRow;
    });
    setOrders([...legacyOrders, ...shopOrders].sort((a, b) => b.created_at.localeCompare(a.created_at)));
  };

  const loadGiftCards = async (userId: string) => {
    const { data, error } = await supabase.from("shop_benefit_codes")
      .select("id,balance_cents,expires_at,created_at")
      .eq("kind", "gift_card").eq("owner_user_id", userId).order("created_at", { ascending: false });
    if (error) {
      toast.error(`Cartes cadeaux : ${error.message}`);
      return;
    }
    setGiftCards(data ?? []);
  };

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("id, display_name, avatar_url, bio, favorite_genre, phone, shipping_address, shipping_city, shipping_postal_code, shipping_country, created_at")
      .eq("id", user.user_id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          toast.error(`Profil : ${error.message}`);
          return;
        }
        if (!data) return;
        setProfile(data as ProfileRow);
        setForm({
          display_name: data.display_name ?? "",
          bio: data.bio ?? "",
          favorite_genre: data.favorite_genre ?? "",
          avatar_url: data.avatar_url ?? "",
          phone: data.phone ?? "",
          shipping_address: data.shipping_address ?? "",
          shipping_city: data.shipping_city ?? "",
          shipping_postal_code: data.shipping_postal_code ?? "",
          shipping_country: data.shipping_country ?? "France",
        });
      });
    void loadOrders(user.user_id);
    void loadGiftCards(user.user_id);
  }, [user]);

  useEffect(() => {
    const refreshFavorites = () => setWishlist(wishlistApi.get());
    const refreshRecent = () => setRecent(recentApi.get());
    window.addEventListener("shop:wishlist-changed", refreshFavorites);
    window.addEventListener("shop:recent-changed", refreshRecent);
    return () => {
      window.removeEventListener("shop:wishlist-changed", refreshFavorites);
      window.removeEventListener("shop:recent-changed", refreshRecent);
    };
  }, []);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: user.user_id, ...form, updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) return toast.error(error.message);
    await refreshProfile();
    toast.success("Compte mis à jour.");
  };

  const claimGiftCard = async () => {
    if (!giftCardCode.trim()) return;
    setClaimingCard(true);
    try {
      const normalized = giftCardCode.trim().toUpperCase().replace(/\s+/g, "");
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
      const codeHash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
      const { error } = await supabase.rpc("claim_shop_gift_card", { p_code_hash: codeHash });
      if (error) throw error;
      setGiftCardCode("");
      await loadGiftCards(user!.user_id);
      toast.success("Carte cadeau ajoutée à votre compte.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Code invalide ou carte déjà associée à un autre compte.";
      toast.error(message.includes("gift_card_already_claimed")
        ? "Cette carte est déjà associée à un autre compte."
        : "Carte cadeau non reconnue. Vérifiez le code ou contactez le support.");
    } finally {
      setClaimingCard(false);
    }
  };

  const handlePasswordEmail = async () => {
    if (!user?.email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return toast.error(error.message);
    toast.success("Un lien de changement de mot de passe vient de t'être envoyé par mail.");
  };

  const continueCheckout = () => {
    navigate("/magasin");
    cart.setOpen(true);
  };

  const pauseAccount = async () => {
    if (!user) return;
    setAccountActionBusy(true);
    const { error } = await supabase.from("profiles")
      .update({ account_paused: true, updated_at: new Date().toISOString() })
      .eq("id", user.user_id);
    setAccountActionBusy(false);
    if (error) {
      toast.error(`Mise en pause impossible : ${error.message}`);
      return;
    }
    setPauseDialogOpen(false);
    await refreshProfile();
    toast.success("Votre espace est en pause. Vous pourrez le réactiver après vous être reconnecté.");
  };

  const deleteAccount = async () => {
    if (!user || deleteConfirmation.trim().toLowerCase() !== user.email.trim().toLowerCase()) return;
    setAccountActionBusy(true);
    const { data, error } = await supabase.functions.invoke("delete-account", {
      body: { confirmationEmail: deleteConfirmation.trim() },
    });
    setAccountActionBusy(false);
    if (error || data?.error) {
      const reason = data?.error ?? error?.message;
      const message = reason === "confirmation_mismatch"
        ? "L’adresse saisie ne correspond pas à celle du compte."
        : reason === "invalid_session"
          ? "Votre session a expiré. Reconnectez-vous puis recommencez."
          : "La suppression n’a pas abouti. Réessayez plus tard ou contactez l’assistance.";
      toast.error(message);
      return;
    }
    setDeleteDialogOpen(false);
    await logout();
    navigate("/", { replace: true });
    toast.success("Votre compte a été supprimé.");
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
      <LocalizedHead />
      <div className="mx-auto w-full max-w-4xl px-4 py-28 space-y-8">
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

        <section className="grid gap-3 sm:grid-cols-3" aria-label="Résumé du compte">
          <Card className="border-white/10 bg-white/5 backdrop-blur-sm"><CardContent className="flex items-center gap-3 p-4">
            <Coins className="h-5 w-5 text-amber-400" /><div><p className="text-xs opacity-65">Solde de points</p><p className="text-xl font-bold">{points.toLocaleString(locale)}</p></div>
          </CardContent></Card>
          <Card className="border-white/10 bg-white/5 backdrop-blur-sm"><CardContent className="flex items-center gap-3 p-4">
            <Package className="h-5 w-5 text-primary" /><div><p className="text-xs opacity-65">Commandes</p><p className="text-xl font-bold">{orders.length}</p></div>
          </CardContent></Card>
          <Card className="border-white/10 bg-white/5 backdrop-blur-sm"><CardContent className="flex items-center gap-3 p-4">
            <Gift className="h-5 w-5 text-primary" /><div><p className="text-xs opacity-65">Solde cartes cadeaux</p><p className="text-xl font-bold">{euros(giftCards.reduce((sum, card) => sum + card.balance_cents, 0))}</p></div>
          </CardContent></Card>
        </section>

        <Tabs defaultValue="panier" className="w-full">
          <TabsList className="no-scrollbar flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border border-white/10 bg-white/5 p-1">
            <TabsTrigger value="panier">{t("cart")}</TabsTrigger>
            <TabsTrigger value="commandes">Commandes</TabsTrigger>
            <TabsTrigger value="suivi">Suivi</TabsTrigger>
            <TabsTrigger value="avantages">Avantages</TabsTrigger>
            <TabsTrigger value="favoris">Favoris</TabsTrigger>
            <TabsTrigger value="infos">Mes infos</TabsTrigger>
          </TabsList>

          <TabsContent value="panier" className="mt-6">
            <Card className="border-white/10 bg-white/5 backdrop-blur-sm">
              <CardContent className="space-y-4 p-6">
                {cart.items.length === 0 ? (
                  <p className="text-sm opacity-70">{t("emptyCart")}</p>
                ) : (
                  <>
                    {cart.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-3 border-b border-white/10 pb-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{item.name}</p>
                          <p className="text-xs opacity-60">{euros(Math.round(item.price * 100))} × {item.qty}</p>
                        </div>
                        <Input
                          type="number"
                          min={1}
                          value={item.qty}
                          onChange={(e) => cart.setQty(item.id, Number(e.target.value))}
                          className="w-20"
                        />
                        <Button variant="ghost" size="icon" onClick={() => cart.remove(item.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <div className="flex items-center justify-between pt-2">
                       <span className="text-sm opacity-70">{t("total")}</span>
                      <span className="text-lg font-black shop-rgb-text">{euros(Math.round(cart.total * 100))}</span>
                    </div>
                    <Button className="shop-rgb-button shop-rgb-text w-full" onClick={continueCheckout}>
                       {t("checkout")}
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="commandes" className="mt-6 space-y-4">
            {orders.length === 0 ? (
              <p className="text-sm opacity-70">Aucune commande pour le moment.</p>
            ) : (
              orders.map((order) => (
                <Card key={order.id} className="border-white/10 bg-white/5 backdrop-blur-sm">
                  <CardContent className="space-y-3 p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold shop-rgb-text">{order.reference}</p>
                        <p className="text-xs opacity-60">
                          {new Date(order.created_at).toLocaleDateString("fr-FR")}
                        </p>
                      </div>
                      <span className="rounded-full border border-white/20 px-3 py-1 text-xs">
                        {STATUS_LABEL[order.status] ?? order.status}
                      </span>
                    </div>
                    <ul className="space-y-1 text-sm opacity-80">
                      {order.order_items?.map((item) => (
                        <li key={item.id} className="flex justify-between">
                          <span className="truncate">{item.name} × {item.quantity}</span>
                          <span>{euros(item.unit_price_cents * item.quantity, order.currency)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-semibold">
                      <span>Total</span>
                      <span>{euros(order.total_cents, order.currency)}</span>
                    </div>
                    {(order.coupon_discount_cents ?? 0) > 0 && <p className="text-xs text-emerald-500">Coupon appliqué : −{euros(order.coupon_discount_cents ?? 0, order.currency)}</p>}
                    {(order.gift_card_discount_cents ?? 0) > 0 && <p className="text-xs text-emerald-500">Carte cadeau utilisée : −{euros(order.gift_card_discount_cents ?? 0, order.currency)}</p>}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="avantages" className="mt-6 space-y-4">
            <Card className="border-white/10 bg-white/5 backdrop-blur-sm">
              <CardContent className="space-y-4 p-6">
                <div>
                  <h2 className="flex items-center gap-2 font-semibold"><Coins className="h-5 w-5 text-amber-400" />Solde de points</h2>
                  <p className="mt-1 text-sm opacity-70">{points.toLocaleString(locale)} points acquis sur cet appareil via les activités du site. Ces points ne constituent pas un moyen de paiement et ne sont pas convertibles en euros.</p>
                  {achievements.length > 0 && <p className="mt-2 text-xs opacity-70">{achievements.length} succès débloqué{achievements.length > 1 ? "s" : ""}</p>}
                </div>
              </CardContent>
            </Card>
            <Card className="border-white/10 bg-white/5 backdrop-blur-sm">
              <CardContent className="space-y-4 p-6">
                <div>
                  <h2 className="flex items-center gap-2 font-semibold"><Gift className="h-5 w-5 text-primary" />Cartes cadeaux</h2>
                  <p className="mt-1 text-sm opacity-70">Ajoutez une carte à votre compte pour réutiliser son solde au paiement. Les coupons promotionnels sont saisis lors du paiement.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Input autoComplete="off" aria-label="Code de carte cadeau" placeholder="Saisir le code de la carte cadeau" value={giftCardCode} onChange={event => setGiftCardCode(event.target.value)} />
                  <Button type="button" disabled={claimingCard || !giftCardCode.trim()} onClick={() => void claimGiftCard()}>{claimingCard ? "Vérification…" : "Ajouter la carte"}</Button>
                </div>
                {!giftCards.length ? <p className="text-sm opacity-70">Aucune carte cadeau associée à votre compte.</p> : (
                  <ul className="space-y-2">
                    {giftCards.map(card => <li key={card.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 p-3">
                      <span className="text-sm">Carte cadeau ····{card.id.slice(-4)}{card.expires_at ? ` · expire le ${new Date(card.expires_at).toLocaleDateString(locale)}` : ""}</span>
                      <strong>{euros(card.balance_cents)}</strong>
                    </li>)}
                  </ul>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="favoris" className="mt-6 grid gap-4 lg:grid-cols-2">
            {([
              { title: "Mes favoris", icon: Heart, ids: wishlist, remove: wishlistApi.toggle, empty: "Aucun produit favori enregistré sur cet appareil." },
              { title: "Vus récemment", icon: Clock3, ids: recent, remove: undefined, empty: "Votre historique de navigation boutique est vide." },
            ]).map(({ title, icon: Icon, ids, remove, empty }) => (
              <Card key={title} className="border-white/10 bg-white/5 backdrop-blur-sm">
                <CardContent className="space-y-3 p-5">
                  <h2 className="flex items-center gap-2 font-semibold"><Icon className="h-4 w-4 text-primary" />{title}</h2>
                  {!ids.length ? <p className="text-sm opacity-70">{empty}</p> : ids.map(id => {
                    const product = localProductsById.get(id);
                    return <div key={id} className="flex items-center gap-3 border-t border-white/10 pt-3">
                      {product?.images?.[0] && <img src={product.images[0]} alt="" className="h-12 w-12 rounded-md object-cover" />}
                      <span className="min-w-0 flex-1 truncate text-sm">{product?.name ?? `Produit ${id}`}</span>
                      {remove && <Button type="button" size="sm" variant="ghost" onClick={() => { remove(id); setWishlist(wishlistApi.get()); }}>Retirer</Button>}
                    </div>;
                  })}
                  <Button type="button" variant="outline" className="w-full" onClick={() => navigate("/magasin")}>Découvrir le magasin</Button>
                </CardContent>
              </Card>
            ))}
            <p className="text-xs opacity-60 lg:col-span-2">Favoris et historique sont enregistrés localement sur cet appareil ; leur synchronisation entre appareils n’est pas activée.</p>
          </TabsContent>

          <TabsContent value="suivi" className="mt-6 space-y-4">
            {orders.length === 0 ? (
              <p className="text-sm opacity-70">Aucune livraison à suivre.</p>
            ) : (
              orders.map((order) => {
                const stepIndex = Math.max(0, STATUS_STEPS.indexOf(order.status as (typeof STATUS_STEPS)[number]));
                return (
                  <Card key={order.id} className="border-white/10 bg-white/5 backdrop-blur-sm">
                    <CardContent className="space-y-4 p-6">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold shop-rgb-text">{order.reference}</p>
                        {order.carrier && <span className="text-xs opacity-70">{order.carrier}</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        {order.status === "cancelled" ? <p className="rounded-md border border-destructive/30 p-3 text-sm text-destructive">Commande annulée. Si un coupon ou une carte cadeau avait été réservé, son solde a été libéré.</p> : STATUS_STEPS.map((step, i) => (
                          <div key={step} className="flex-1">
                            <div
                              className={`h-1.5 rounded-full ${i <= stepIndex ? "bg-primary" : "bg-white/15"}`}
                            />
                            <p className="mt-1 text-[10px] uppercase tracking-wide opacity-70">
                              {STATUS_LABEL[step]}
                            </p>
                          </div>
                        ))}
                      </div>
                      {order.tracking_number && (
                        <p className="text-xs opacity-80">
                          Numéro de suivi : {order.tracking_number}
                          {order.tracking_url && (
                            <>
                              {" · "}
                              <a className="underline" href={order.tracking_url} target="_blank" rel="noreferrer">
                                Suivre le colis
                              </a>
                            </>
                          )}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </TabsContent>

          <TabsContent value="infos" className="mt-6">
            <Card className="border-white/10 bg-white/5 backdrop-blur-sm">
              <CardContent className="space-y-4 p-6">
                <div className="space-y-2">
                  <label className="text-sm shop-rgb-text">Pseudo affiché</label>
                  <Input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm shop-rgb-text">Genre préféré</label>
                  <Input value={form.favorite_genre} onChange={(e) => setForm({ ...form, favorite_genre: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm shop-rgb-text">Image de profil (lien)</label>
                  <Input value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm shop-rgb-text">Téléphone</label>
                  <Input autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="flex items-center gap-2 border-t border-white/10 pt-4 font-semibold"><MapPin className="h-4 w-4 text-primary" />Adresse de livraison</div>
                <div className="space-y-2">
                  <label className="text-sm shop-rgb-text">Adresse</label>
                  <Input autoComplete="street-address" value={form.shipping_address} onChange={(e) => setForm({ ...form, shipping_address: e.target.value })} />
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <div className="space-y-2">
                    <label className="text-sm shop-rgb-text">Code postal</label>
                    <Input autoComplete="postal-code" value={form.shipping_postal_code} onChange={(e) => setForm({ ...form, shipping_postal_code: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm shop-rgb-text">Ville</label>
                    <Input autoComplete="address-level2" value={form.shipping_city} onChange={(e) => setForm({ ...form, shipping_city: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm shop-rgb-text">Pays</label>
                    <Input autoComplete="country-name" value={form.shipping_country} onChange={(e) => setForm({ ...form, shipping_country: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm shop-rgb-text">À propos</label>
                  <Textarea rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
                </div>
                <Button className="shop-rgb-button shop-rgb-text w-full" disabled={saving} onClick={handleSave}>
                  {saving ? "Enregistrement..." : "Enregistrer"}
                </Button>
                <Button variant="outline" className="w-full" onClick={handlePasswordEmail}>
                  <KeyRound className="mr-2 h-4 w-4" /> Changer mon mot de passe par mail
                </Button>
                <section className="space-y-3 rounded-xl border border-white/15 bg-white/5 p-4" aria-labelledby="account-controls-heading">
                  <div>
                    <h2 id="account-controls-heading" className="font-semibold">Gestion du compte</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Mettez temporairement votre espace en pause ou supprimez définitivement votre compte.</p>
                  </div>
                  <Button type="button" variant="outline" className="w-full" onClick={() => setPauseDialogOpen(true)}>
                    <Pause className="mr-2 h-4 w-4" /> Mettre mon compte en pause
                  </Button>
                  <Button type="button" variant="destructive" className="w-full" onClick={() => setDeleteDialogOpen(true)}>
                    <UserX className="mr-2 h-4 w-4" /> Supprimer définitivement mon compte
                  </Button>
                </section>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      <AlertDialog open={pauseDialogOpen} onOpenChange={open => { if (!accountActionBusy) setPauseDialogOpen(open); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mettre votre espace en pause ?</AlertDialogTitle>
            <AlertDialogDescription>
              Votre espace sera masqué sur le site jusqu’à sa réactivation. Vous pourrez le reprendre en vous reconnectant avec ce compte. Vos données ne seront pas supprimées.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={accountActionBusy}>Garder mon compte actif</AlertDialogCancel>
            <Button type="button" variant="outline" disabled={accountActionBusy} onClick={() => void pauseAccount()}>
              {accountActionBusy ? "Mise en pause…" : "Confirmer la pause"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={deleteDialogOpen} onOpenChange={open => { if (!accountActionBusy) setDeleteDialogOpen(open); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer définitivement votre compte ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible : votre compte d’authentification et votre profil seront supprimés. Certaines données de commande peuvent être conservées lorsque la loi l’exige. Pour confirmer, saisissez l’adresse {user.email}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            type="email"
            autoComplete="off"
            aria-label="Adresse e-mail de confirmation"
            placeholder={user.email}
            value={deleteConfirmation}
            onChange={event => setDeleteConfirmation(event.target.value)}
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={accountActionBusy}>Annuler</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={accountActionBusy || deleteConfirmation.trim().toLowerCase() !== user.email.trim().toLowerCase()}
              onClick={() => void deleteAccount()}
            >
              <UserX className="mr-2 h-4 w-4" /> {accountActionBusy ? "Suppression…" : "Supprimer le compte"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageShell>
  );
}
