import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { SHOP_CATEGORIES, type ShopCategory, type ShopProduct } from "@/data/shopProducts";
import { saveManualProducts, loadManualProducts } from "@/data/generatedProducts";
import { MARKETPLACES, detectMarketplace, marketplaceMeta, type Marketplace } from "@/data/marketplaces";
import {
  fileToDataUrl, loadAppearance, loadBanners, saveAppearance, saveBanners,
  type Order, type ShopBanner,
} from "@/lib/shopStore";
import { remoteDeleteProduct, remoteLoadOrders, remoteSaveProduct, remoteSaveSetting, remoteSetOrderStatus, uploadShopMedia } from "@/lib/shopRemote";
import { useEffect } from "react";
import { ImagePlus, Trash2, Plus } from "lucide-react";

const dataUrlToBlob = async (url: string) => (await fetch(url)).blob();
/** Photo réduite, envoyée dans le stockage ; repli en data URL si l'envoi échoue. */
const uploadImage = async (file: File, maxSide: number, quality: number) => {
  const dataUrl = await fileToDataUrl(file, maxSide, quality);
  return (await uploadShopMedia(await dataUrlToBlob(dataUrl), "jpg")) ?? dataUrl;
};
const uid = () => Math.random().toString(36).slice(2, 9);
const blank = (): ShopProduct => ({
  id: `man-${uid()}`, name: "", category: "daily" as ShopCategory, tag: "", price: 0, currency: "EUR",
  description: "", source: "youtube", slug: "", images: [], bullets: [], marketplace: "own",
} as ShopProduct);
const STATUS: Record<Order["status"], string> = { pending_payment: "En attente de paiement", paid: "Payée", shipped: "Expédiée", cancelled: "Annulée" };

type Props = { presetMarketplace?: Marketplace; open: boolean; onOpenChange: (v: boolean) => void; catalog: ShopProduct[]; onProductsChanged: () => void; };

/** Studio administrateur : produits, bannières, apparence et commandes — tout est modifiable à la main. */
export const ShopStudio = ({ open, onOpenChange, catalog, onProductsChanged, presetMarketplace }: Props) => {
  const [draft, setDraft] = useState<ShopProduct | null>(null);
  const [search, setSearch] = useState("");
  const [banners, setBanners] = useState<ShopBanner[]>(() => loadBanners());
  const [look, setLook] = useState(() => loadAppearance());
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => { if (open) void remoteLoadOrders().then(setOrders); }, [open]);
  useEffect(() => {
    if (open && presetMarketplace) setDraft({ ...blank(), marketplace: presetMarketplace, type: marketplaceMeta(presetMarketplace).kind === "digital" ? "digital" : "physical" } as ShopProduct);
  }, [open, presetMarketplace]);
  const fileRef = useRef<HTMLInputElement>(null);
  const bannerFileRef = useRef<HTMLInputElement>(null);
  const bannerTarget = useRef<string | null>(null);

  const patch = (p: Partial<ShopProduct>) => setDraft(d => (d ? { ...d, ...p } : d));
  const saveDraft = () => {
    if (!draft) return;
    if (!draft.name.trim() || !(draft.price >= 0)) { toast({ title: "Nom et prix requis", variant: "destructive" }); return; }
    const marketplace = draft.marketplace === "own" ? detectMarketplace(draft.affiliateUrl) ?? "own" : draft.marketplace;
    const clean: ShopProduct = {
      ...draft, marketplace, type: marketplaceMeta(marketplace).kind === "digital" ? "digital" : draft.type, slug: draft.slug || draft.name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      tag: draft.tag || "boutique", images: draft.images.filter(Boolean),
    };
    const list = loadManualProducts();
    const idx = list.findIndex(p => p.id === clean.id);
    saveManualProducts(idx >= 0 ? list.map(p => (p.id === clean.id ? clean : p)) : [clean, ...list]);
    onProductsChanged();
    setDraft(null);
    void remoteSaveProduct(clean).then(r => toast(r.error ? { title: "Enregistré localement seulement", description: "Connectez-vous avec le compte administrateur.", variant: "destructive" } : { title: "Produit publié" }));
  };
  const removeManual = (id: string) => {
    saveManualProducts(loadManualProducts().filter(p => p.id !== id));
    void remoteDeleteProduct(id);
    onProductsChanged();
    setDraft(null);
  };
  const addPhotos = async (files: FileList | null) => {
    if (!files?.length || !draft) return;
    try {
      const urls = await Promise.all(Array.from(files).map(f => uploadImage(f, 1100, 0.82)));
      setDraft(d => (d ? { ...d, images: [...d.images, ...urls] } : d));
    } catch { toast({ title: "Image illisible", variant: "destructive" }); }
  };
  const updateBanners = (list: ShopBanner[]) => { setBanners(list); saveBanners(list); void remoteSaveSetting("banners", list); };
  const addBannerImage = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const image = await uploadImage(file, 1800, 0.8);
      const id = bannerTarget.current;
      updateBanners(id ? banners.map(b => (b.id === id ? { ...b, image } : b)) : [...banners, { id: uid(), image, title: "", subtitle: "" }]);
    } catch { toast({ title: "Image illisible", variant: "destructive" }); }
  };
  const updateLook = (p: Partial<typeof look>) => { const next = { ...look, ...p }; setLook(next); saveAppearance(next); void remoteSaveSetting("appearance", next); };
  const setStatus = (id: string, status: Order["status"]) => { const next = orders.map(o => (o.id === id ? { ...o, status } : o)); setOrders(next); void remoteSetOrderStatus(id, status); };

  const shown = catalog.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase())).slice(0, 60);
  const manualIds = new Set(loadManualProducts().map(p => p.id));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto" data-testid="shop-studio">
        <DialogHeader>
          <DialogTitle>Studio boutique</DialogTitle>
          <DialogDescription>Produits, bannières, apparence et commandes (publiés en ligne, modifiables uniquement par un administrateur).</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="products" key={presetMarketplace ?? "all"}>
          <TabsList>
            <TabsTrigger value="products">Produits</TabsTrigger>
            <TabsTrigger value="banners">Bannières</TabsTrigger>
            <TabsTrigger value="look">Apparence</TabsTrigger>
            <TabsTrigger value="orders">Commandes ({orders.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="products" className="space-y-3">
            {draft ? (
              <div className="space-y-2">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input placeholder="Nom du produit" value={draft.name} onChange={e => patch({ name: e.target.value })} />
                  <Input placeholder="Étiquette / marque" value={draft.tag} onChange={e => patch({ tag: e.target.value })} />
                  <select className="h-10 rounded-md border bg-background px-2 text-sm" value={draft.category} onChange={e => patch({ category: e.target.value as ShopCategory })}>
                    {SHOP_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                  <select className="h-10 rounded-md border bg-background px-2 text-sm" value={draft.marketplace ?? "own"} onChange={e => patch({ marketplace: e.target.value as Marketplace })}>
                    <option value="own">Boutique Central 20158</option>
                    {MARKETPLACES.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                  <Input type="number" step="0.01" min="0" placeholder="Prix" value={draft.price || ""} onChange={e => patch({ price: Number(e.target.value) })} />
                  <Input type="number" step="0.01" min="0" placeholder="Prix barré (facultatif)" value={draft.compareAt ?? ""} onChange={e => patch({ compareAt: e.target.value ? Number(e.target.value) : undefined })} />
                  <Input type="number" min="0" placeholder="Stock" value={draft.stock ?? ""} onChange={e => patch({ stock: e.target.value ? Number(e.target.value) : undefined })} />
                  <Input placeholder="Livraison (ex. 5–9 j)" value={draft.shippingDays ?? ""} onChange={e => patch({ shippingDays: e.target.value || undefined })} />
                  <Input className="sm:col-span-2" placeholder="Lien d'affiliation (AliExpress, Amazon…)" value={draft.affiliateUrl ?? ""} onChange={e => patch({ affiliateUrl: e.target.value || undefined })} />
                  <Input placeholder="ID vidéo YouTube" value={draft.video ?? ""} onChange={e => patch({ video: e.target.value || undefined })} />
                  <Input placeholder="URL vidéo directe (mp4/webm)" value={draft.videoUrl ?? ""} onChange={e => patch({ videoUrl: e.target.value || undefined })} />
                </div>
                <textarea className="min-h-[90px] w-full rounded-md border bg-background p-2 text-sm" placeholder="Description détaillée" value={draft.description} onChange={e => patch({ description: e.target.value })} />
                <textarea className="min-h-[70px] w-full rounded-md border bg-background p-2 text-sm" placeholder="Points forts (un par ligne)" value={(draft.bullets ?? []).join("\n")} onChange={e => patch({ bullets: e.target.value.split("\n").filter(Boolean) })} />
                <div className="flex flex-wrap gap-2">
                  {draft.images.map((src, i) => (
                    <div key={i} className="relative h-20 w-20 overflow-hidden rounded-md border">
                      <img src={src} alt="" className="h-full w-full object-cover" />
                      <button type="button" aria-label="Retirer la photo" className="absolute right-0 top-0 bg-black/70 p-1 text-white" onClick={() => patch({ images: draft.images.filter((_, j) => j !== i) })}><Trash2 className="h-3 w-3" /></button>
                    </div>
                  ))}
                  <button type="button" onClick={() => fileRef.current?.click()} className="grid h-20 w-20 place-items-center rounded-md border border-dashed" aria-label="Ajouter des photos"><ImagePlus className="h-5 w-5" /></button>
                  <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={e => { void addPhotos(e.target.files); e.target.value = ""; }} />
                </div>
                <Input placeholder="Ajouter une photo par URL puis Entrée" onKeyDown={e => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  const v = e.currentTarget.value.trim();
                  if (v) { patch({ images: [...draft.images, v] }); e.currentTarget.value = ""; }
                }} />
                <div className="flex gap-2">
                  <Button onClick={saveDraft}>Enregistrer</Button>
                  <Button variant="outline" onClick={() => setDraft(null)}>Annuler</Button>
                  {manualIds.has(draft.id) && <Button variant="destructive" onClick={() => removeManual(draft.id)}>Supprimer</Button>}
                </div>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <Input placeholder="Rechercher un produit à modifier" value={search} onChange={e => setSearch(e.target.value)} />
                  <Button onClick={() => setDraft(blank())}><Plus className="mr-1 h-4 w-4" />Nouveau</Button>
                </div>
                <ul className="divide-y rounded-md border">
                  {shown.map(p => (
                    <li key={p.id} className="flex items-center gap-3 p-2 text-sm">
                      {p.images?.[0] ? <img src={p.images[0]} alt="" className="h-10 w-10 rounded object-cover" /> : <span className="h-10 w-10 rounded bg-muted" />}
                      <span className="min-w-0 flex-1 truncate">{p.name}</span>
                      <span className="text-muted-foreground">{p.price} €</span>
                      <Button size="sm" variant="outline" onClick={() => setDraft({ ...p, images: [...(p.images ?? [])] })}>Modifier</Button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </TabsContent>

          <TabsContent value="banners" className="space-y-3">
            {banners.map(b => (
              <div key={b.id} className="flex flex-wrap items-center gap-2 rounded-md border p-2">
                <img src={b.image} alt="" className="h-16 w-28 rounded object-cover" />
                <div className="grid min-w-[200px] flex-1 gap-1">
                  <Input placeholder="Titre" value={b.title} onChange={e => updateBanners(banners.map(x => (x.id === b.id ? { ...x, title: e.target.value } : x)))} />
                  <Input placeholder="Sous-titre" value={b.subtitle} onChange={e => updateBanners(banners.map(x => (x.id === b.id ? { ...x, subtitle: e.target.value } : x)))} />
                  <Input placeholder="Lien (facultatif)" value={b.link ?? ""} onChange={e => updateBanners(banners.map(x => (x.id === b.id ? { ...x, link: e.target.value || undefined } : x)))} />
                </div>
                <Button size="sm" variant="outline" onClick={() => { bannerTarget.current = b.id; bannerFileRef.current?.click(); }}>Changer l'image</Button>
                <Button size="sm" variant="destructive" aria-label="Supprimer la bannière" onClick={() => updateBanners(banners.filter(x => x.id !== b.id))}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            <Button onClick={() => { bannerTarget.current = null; bannerFileRef.current?.click(); }}><ImagePlus className="mr-1 h-4 w-4" />Ajouter une bannière</Button>
            <input ref={bannerFileRef} type="file" accept="image/*" hidden onChange={e => { void addBannerImage(e.target.files); e.target.value = ""; }} />
          </TabsContent>

          <TabsContent value="look" className="space-y-3 text-sm">
            <label className="flex items-center gap-3">Couleur d'accent <input type="color" value={look.accent} onChange={e => updateLook({ accent: e.target.value })} /></label>
            <label className="flex items-center gap-3">Hauteur des bannières ({look.heroHeight}px) <input type="range" min="140" max="480" value={look.heroHeight} onChange={e => updateLook({ heroHeight: Number(e.target.value) })} /></label>
            <label className="flex items-center gap-3">Arrondi des cartes ({look.cardRadius}px) <input type="range" min="0" max="28" value={look.cardRadius} onChange={e => updateLook({ cardRadius: Number(e.target.value) })} /></label>
            <div className="space-y-2 rounded-lg border p-3">
              <p className="font-semibold">Fond de la page et cadre de la vitrine</p>
              <label className="flex items-center gap-3">Couleur de fond <input type="color" value={look.bgColor} onChange={e => updateLook({ bgColor: e.target.value })} /></label>
              <label className="flex items-center gap-3">Largeur de la vitrine ({look.frameWidth}px) <input type="range" min="900" max="1400" step="20" value={look.frameWidth} onChange={e => updateLook({ frameWidth: Number(e.target.value) })} /></label>
              <label className="block">Image de fond <input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) updateLook({ bgImage: await uploadImage(f, 1920, 0.8) }); }} /></label>
              <label className="block">Vidéo de fond (mp4/webm) <input type="file" accept="video/mp4,video/webm" onChange={async e => { const f = e.target.files?.[0]; if (f) { const url = await uploadShopMedia(f, f.name.split(".").pop() || "mp4"); if (url) updateLook({ bgVideo: url }); } }} /></label>
              <Input placeholder="…ou URL d'une vidéo" value={look.bgVideo ?? ""} onChange={e => updateLook({ bgVideo: e.target.value || undefined })} />
              {(look.bgImage || look.bgVideo) && <Button size="sm" variant="outline" onClick={() => updateLook({ bgImage: undefined, bgVideo: undefined })}>Retirer image / vidéo de fond</Button>}
            </div>
            <label className="flex items-center gap-3"><input type="checkbox" checked={look.dense} onChange={e => updateLook({ dense: e.target.checked })} />Grille dense (plus de produits par ligne)</label>
          </TabsContent>

          <TabsContent value="orders" className="space-y-2">
            {!orders.length && <p className="text-sm text-muted-foreground">Aucune commande pour le moment.</p>}
            {orders.map(o => (
              <div key={o.id} className="rounded-md border p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>{o.id}</strong><span>{new Date(o.createdAt).toLocaleString("fr-FR")}</span><span>{o.total.toLocaleString("fr-FR")} €</span>
                  <select className="rounded border bg-background px-2 py-1" value={o.status} onChange={e => setStatus(o.id, e.target.value as Order["status"])}>
                    {(Object.keys(STATUS) as Order["status"][]).map(s => <option key={s} value={s}>{STATUS[s]}</option>)}
                  </select>
                </div>
                <p className="text-muted-foreground">{o.customer.name} · {o.customer.email} · {o.customer.address}, {o.customer.zip} {o.customer.city}</p>
                <p>{o.lines.map(l => `${l.qty}× ${l.name}`).join(", ")}</p>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
