import { createClient } from "npm:@supabase/supabase-js@2";

// Paiement de la boutique : Stripe Checkout (cartes internationales, Apple/Google Pay, Link…) et PayPal.
// Secrets requis : STRIPE_SECRET_KEY, PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET (PAYPAL_ENV=live|sandbox).
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type Line = { id: string; name: string; price: number; qty: number; marketplace?: string; affiliateUrl?: string };
const admin = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const CURRENCY = "eur";
const ALLOWED_RETURN_HOSTS = new Set([
  "animeofficiel.com",
  "www.animeofficiel.com",
  "lovanet.fr",
  "www.lovanet.fr",
  "ree-3.com",
  "www.ree-3.com",
  "ree3.com",
  "www.ree3.com",
  "ree3franc.com",
  "www.ree3franc.com",
]);
const isLocalDevelopment =
  Deno.env.get("ENVIRONMENT") === "development" ||
  /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::|\/|$)/i.test(Deno.env.get("SUPABASE_URL") ?? "");

function isAllowedReturnUrl(url: URL) {
  if (url.username || url.password) return false;
  const hostname = url.hostname.toLowerCase();
  if (["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
    return isLocalDevelopment && url.protocol === "http:";
  }
  return url.protocol === "https:" &&
    !url.port &&
    (ALLOWED_RETURN_HOSTS.has(hostname) || hostname.endsWith(".lovable.app"));
}

function parseLines(raw: unknown): Line[] {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 50) throw new Error("Panier invalide");
  return raw.map((l) => {
    const name = str(l?.name, 120);
    const price = Number(l?.price);
    const qty = Math.floor(Number(l?.qty));
    if (!name || !(price > 0) || price > 10000 || !(qty >= 1) || qty > 99) throw new Error("Article invalide");
    return { id: str(l?.id, 60), name, price: Math.round(price * 100) / 100, qty, marketplace: str(l?.marketplace, 20) || undefined, affiliateUrl: /^https?:\/\//.test(str(l?.affiliateUrl, 500)) ? str(l?.affiliateUrl, 500) : undefined };
  });
}

function safeReturnUrl(req: Request, url: unknown, order: string) {
  const origin = req.headers.get("origin") ?? "";
  if (!origin) throw new Error("URL de retour refusée");
  const originUrl = new URL(origin);
  const u = new URL(String(url || origin));
  if (
    originUrl.origin !== origin ||
    u.origin !== originUrl.origin ||
    !isAllowedReturnUrl(originUrl) ||
    !isAllowedReturnUrl(u)
  ) {
    throw new Error("URL de retour refusée");
  }
  u.searchParams.set("order", order);
  return u;
}

async function stripeSession(req: Request, order: string, lines: Line[], email: string, returnUrl: unknown) {
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) return { error: "stripe_not_configured" };
  const ok = safeReturnUrl(req, returnUrl, order); ok.searchParams.set("paid", "stripe");
  const cancel = safeReturnUrl(req, returnUrl, order); cancel.searchParams.set("paid", "cancel");
  const form = new URLSearchParams({ mode: "payment", success_url: ok.toString(), cancel_url: cancel.toString(), client_reference_id: order });
  form.set("payment_intent_data[metadata][order_id]", order);
  if (email) form.set("customer_email", email);
  lines.forEach((l, i) => {
    form.set(`line_items[${i}][quantity]`, String(l.qty));
    form.set(`line_items[${i}][price_data][currency]`, CURRENCY);
    form.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(l.price * 100)));
    form.set(`line_items[${i}][price_data][product_data][name]`, l.name);
  });
  ["FR", "BE", "CH", "DE", "ES", "IT", "PT", "NL", "LU", "GB", "US", "CA", "JP", "AU"].forEach((c, i) =>
    form.set(`shipping_address_collection[allowed_countries][${i}]`, c));
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
  });
  const data = await r.json();
  if (!r.ok) return { error: data?.error?.message ?? "stripe_error" };
  return { url: data.url as string, ref: data.id as string };
}

const paypalBase = () => (Deno.env.get("PAYPAL_ENV") === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");
async function paypalToken() {
  const id = Deno.env.get("PAYPAL_CLIENT_ID"), secret = Deno.env.get("PAYPAL_CLIENT_SECRET");
  if (!id || !secret) return null;
  const r = await fetch(`${paypalBase()}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${btoa(`${id}:${secret}`)}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  return r.ok ? (await r.json()).access_token as string : null;
}

async function paypalSession(req: Request, order: string, total: number, returnUrl: unknown) {
  const token = await paypalToken();
  if (!token) return { error: "paypal_not_configured" };
  const ok = safeReturnUrl(req, returnUrl, order); ok.searchParams.set("paid", "paypal");
  const cancel = safeReturnUrl(req, returnUrl, order); cancel.searchParams.set("paid", "cancel");
  const r = await fetch(`${paypalBase()}/v2/checkout/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [{ reference_id: order, custom_id: order, amount: { currency_code: CURRENCY.toUpperCase(), value: total.toFixed(2) } }],
      payment_source: { paypal: { experience_context: { return_url: ok.toString(), cancel_url: cancel.toString(), user_action: "PAY_NOW" } } },
    }),
  });
  const data = await r.json();
  if (!r.ok) return { error: data?.message ?? "paypal_error" };
  const url = (data.links ?? []).find((l: { rel: string }) => l.rel === "payer-action" || l.rel === "approve")?.href;
  return { url: url as string, ref: data.id as string };
}

// Crée la commande côté serveur (service role) puis ouvre la session de paiement.
async function checkout(req: Request, body: Record<string, unknown>) {
  const lines = parseLines(body.lines);
  const payment = str(body.payment, 10);
  if (!["card", "paypal", "transfer", "cod"].includes(payment)) throw new Error("Mode de paiement invalide");
  const c = (body.customer ?? {}) as Record<string, unknown>;
  const customer = { name: str(c.name, 100), email: str(c.email, 150), phone: str(c.phone, 40), address: str(c.address, 200), city: str(c.city, 100), zip: str(c.zip, 20), country: str(c.country, 60) };
  if (!customer.name || !/^\S+@\S+\.\S+$/.test(customer.email) || !customer.address) throw new Error("Coordonnées incomplètes");
  const total = Math.round(lines.reduce((t, l) => t + l.price * l.qty, 0) * 100) / 100;
  const id = `CMD-${Date.now().toString(36).toUpperCase()}${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
  const db = admin();
  const { error: insertError } = await db.from("shop_orders").insert({
    id, payment, total, currency: CURRENCY.toUpperCase(), customer, lines, note: str(body.note, 500) || null,
  });
  if (insertError) return json({ error: "order_failed" }, 500);
  if (payment === "transfer" || payment === "cod") return json({ orderId: id });
  const session = payment === "card"
    ? await stripeSession(req, id, lines, customer.email, body.returnUrl)
    : await paypalSession(req, id, total, body.returnUrl);
  if ("error" in session) return json({ orderId: id, error: session.error }, session.error.endsWith("_not_configured") ? 200 : 502);
  await db.from("shop_orders").update({ provider_ref: session.ref }).eq("id", id);
  return json({ orderId: id, url: session.url });
}

async function paypalCapture(body: Record<string, unknown>) {
  const token = await paypalToken();
  if (!token) return json({ error: "paypal_not_configured" }, 501);
  const orderId = str(body.orderId, 60);
  const db = admin();
  const { data: order } = await db.from("shop_orders").select("provider_ref,status,payment").eq("id", orderId).maybeSingle();
  if (!order || order.payment !== "paypal" || !order.provider_ref) return json({ error: "order_not_found" }, 404);
  if (order.status === "paid") return json({ status: "COMPLETED" });
  const r = await fetch(`${paypalBase()}/v2/checkout/orders/${encodeURIComponent(order.provider_ref)}/capture`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  const data = await r.json();
  if (data.status === "COMPLETED") await db.from("shop_orders").update({ status: "paid" }).eq("id", orderId);
  return json({ status: data.status ?? "ERROR" }, r.ok ? 200 : 502);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const body = await req.json();
    if (body.action === "checkout") return await checkout(req, body);
    if (body.action === "paypal-capture") return await paypalCapture(body);
    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "error" }, 400);
  }
});
