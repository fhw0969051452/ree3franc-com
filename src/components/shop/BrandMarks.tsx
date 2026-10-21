import { MARKETPLACES } from "@/data/marketplaces";

type Mark = { id: string; label: string; bg: string; fg: string; font?: string };

/** Pastilles de marque en SVG/texte (pas de fichiers de logos officiels embarqués). */
const Pill = ({ m, size = "md" }: { m: Mark; size?: "sm" | "md" }) => (
  <span
    role="img" aria-label={m.label} title={m.label}
    className={`inline-flex shrink-0 items-center justify-center rounded-md font-extrabold shadow-sm ring-1 ring-black/10 ${size === "sm" ? "h-7 min-w-[48px] px-2 text-[11px]" : "h-10 min-w-[72px] px-3 text-sm"}`}
    style={{ background: m.bg, color: m.fg, fontFamily: m.font ?? "system-ui, sans-serif", letterSpacing: "-0.02em" }}
  >{m.label}</span>
);

export const PAYMENT_MARKS: Mark[] = [
  { id: "visa", label: "VISA", bg: "#fff", fg: "#1a1f71", font: "Georgia, serif" },
  { id: "mc", label: "Mastercard", bg: "#1a1a1a", fg: "#ff9f1b" },
  { id: "cb", label: "CB", bg: "#0b3a82", fg: "#fff" },
  { id: "amex", label: "AMEX", bg: "#2e77bc", fg: "#fff" },
  { id: "paypal", label: "PayPal", bg: "#fff", fg: "#003087" },
  { id: "stripe", label: "stripe", bg: "#635bff", fg: "#fff" },
  { id: "applepay", label: " Pay", bg: "#000", fg: "#fff" },
  { id: "gpay", label: "G Pay", bg: "#fff", fg: "#3c4043" },
  { id: "unionpay", label: "UnionPay", bg: "#d4202c", fg: "#fff" },
  { id: "jcb", label: "JCB", bg: "#0e4c96", fg: "#fff" },
  { id: "klarna", label: "Klarna", bg: "#ffb3c7", fg: "#111" },
  { id: "sepa", label: "SEPA", bg: "#e8eef7", fg: "#14367a" },
];

export const PaymentLogos = ({ size = "md" }: { size?: "sm" | "md" }) => (
  <ul className="flex flex-wrap items-center gap-2" aria-label="Moyens de paiement acceptés" data-testid="payment-logos">
    {PAYMENT_MARKS.map(m => <li key={m.id}><Pill m={m} size={size} /></li>)}
  </ul>
);

const SITE: Record<string, string> = {
  aliexpress: "https://www.aliexpress.com", amazon: "https://www.amazon.fr", ebay: "https://www.ebay.fr", temu: "https://www.temu.com",
  etsy: "https://www.etsy.com", rakuten: "https://fr.shopping.rakuten.com", cdiscount: "https://www.cdiscount.com",
};
const FG: Record<string, string> = { amazon: "#111" };

/** Succursales / marketplaces affiliées. */
export const MarketplaceLogos = ({ onPick, active }: { onPick?: (id: string) => void; active?: string }) => (
  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7" data-testid="marketplace-logos">
    {MARKETPLACES.filter(m => m.id !== "own").map(m => (
      <li key={m.id} className="flex flex-col items-stretch gap-1.5 rounded-xl border border-border bg-card/70 p-3 text-center">
        <button type="button" onClick={() => onPick?.(m.id)} aria-pressed={active === m.id} className="flex justify-center" data-no-glass>
          <Pill m={{ id: m.id, label: m.label, bg: m.color, fg: FG[m.id] ?? "#fff" }} />
        </button>
        <a href={SITE[m.id]} target="_blank" rel="noreferrer noopener sponsored" className="text-[11px] text-muted-foreground underline" data-no-glass>Visiter la boutique</a>
      </li>
    ))}
  </ul>
);
