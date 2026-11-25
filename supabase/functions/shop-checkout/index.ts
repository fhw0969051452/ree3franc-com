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
const hashSecret = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
};
const CURRENCY = "eur";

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
  const fallback = "https://animeofficiel.com/";
  let u: URL;
  try { u = new URL(String(url || fallback)); } catch { throw new Error("URL de retour refusée"); }
  const host = u.hostname.toLowerCase();
  const allowed = ["animeofficiel.com", "lovanet.fr", "ree-3.com", "ree3franc.com"];
  const ok = (u.protocol === "https:" && (allowed.some((d) => host === d || host === `www.${d}`) || host.endsWith(".lovable.app")))
    || (u.protocol === "http:" && (host === "localhost" || host === "127.0.0.1"));
  if (!ok) throw new Error("URL de retour refusée");
  u.searchParams.set("order", order);
  return u;
}

async function stripeSession(req: Request, order: string, lines: Line[], email: string, total: number, returnUrl: unknown, cancelToken: string) {
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) return { error: "stripe_not_configured" };
  const ok = safeReturnUrl(req, returnUrl, order); ok.searchParams.set("paid", "stripe");
  const cancel = safeReturnUrl(req, returnUrl, order); cancel.searchParams.set("paid", "cancel");
  cancel.searchParams.set("cancel_token", cancelToken);
  const form = new URLSearchParams({ mode: "payment", success_url: ok.toString(), cancel_url: cancel.toString(), client_reference_id: order });
  form.set("payment_intent_data[metadata][order_id]", order);
  if (email) form.set("customer_email", email);
  const subtotal = Math.round(lines.reduce((sum, line) => sum + line.price * line.qty, 0) * 100) / 100;
  if (Math.abs(subtotal - total) < 0.005) {
    lines.forEach((l, i) => {
      form.set(`line_items[${i}][quantity]`, String(l.qty));
      form.set(`line_items[${i}][price_data][currency]`, CURRENCY);
      form.set(`line_items[${i}][price_data][unit_amount]`, String(Math.round(l.price * 100)));
      form.set(`line_items[${i}][price_data][product_data][name]`, l.name);
    });
  } else {
    form.set("line_items[0][quantity]", "1");
    form.set("line_items[0][price_data][currency]", CURRENCY);
    form.set("line_items[0][price_data][unit_amount]", String(Math.round(total * 100)));
    form.set("line_items[0][price_data][product_data][name]", `Commande boutique (${lines.length} article${lines.length === 1 ? "" : "s"})`);
  }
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

async function paypalSession(req: Request, order: string, total: number, returnUrl: unknown, cancelToken: string) {
  const token = await paypalToken();
  if (!token) return { error: "paypal_not_configured" };
  const ok = safeReturnUrl(req, returnUrl, order); ok.searchParams.set("paid", "paypal");
  const cancel = safeReturnUrl(req, returnUrl, order); cancel.searchParams.set("paid", "cancel");
  cancel.searchParams.set("cancel_token", cancelToken);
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
  const db = admin();
  const productIds = [...new Set(lines.map(line => line.id))];
  const { data: storedProducts, error: productError } = await db.from("shop_products")
    .select("id,data").in("id", productIds);
  if (productError) return json({ error: "catalog_unavailable" }, 503);
  const productsById = new Map<string, Record<string, unknown>>(
    (storedProducts ?? []).map((row: { id: string; data: Record<string, unknown> }) => [row.id, row.data]),
  );
  for (const line of lines) {
    const product = productsById.get(line.id);
    const price = Number(product?.price);
    if (!product || !Number.isFinite(price) || price <= 0) return json({ error: "product_unavailable" }, 400);
    line.price = Math.round(price * 100) / 100;
    line.name = str(product.name, 120) || line.name;
    line.marketplace = str(product.marketplace, 20) || undefined;
    line.affiliateUrl = /^https?:\/\//.test(str(product.affiliateUrl, 500)) ? str(product.affiliateUrl, 500) : undefined;
  }
  const c = (body.customer ?? {}) as Record<string, unknown>;
  const customer = { name: str(c.name, 100), email: str(c.email, 150), phone: str(c.phone, 40), address: str(c.address, 200), city: str(c.city, 100), zip: str(c.zip, 20), country: str(c.country, 60) };
  if (!customer.name || !/^\S+@\S+\.\S+$/.test(customer.email) || !customer.address) throw new Error("Coordonnées incomplètes");
  const subtotal = Math.round(lines.reduce((t, l) => t + l.price * l.qty, 0) * 100) / 100;
  if (subtotal > 100000) return json({ error: "order_total_invalid" }, 400);
  const id = `CMD-${Date.now().toString(36).toUpperCase()}${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
  const authorization = req.headers.get("authorization");
  let userId: string | null = null;
  if (authorization) {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !anonKey) return json({ error: "auth_not_configured" }, 503);
    const authClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } });
    const { data: authData, error: authError } = await authClient.auth.getUser();
    if (authError || !authData.user) return json({ error: "invalid_session" }, 401);
    userId = authData.user.id;
  }
  const hashCode = async (value: unknown) => {
    const normalized = str(value, 100).toUpperCase().replace(/\s+/g, "");
    if (!normalized) return null;
    return hashSecret(normalized);
  };
  const [couponHash, giftCardHash] = await Promise.all([hashCode(body.couponCode), hashCode(body.giftCardCode)]);
  const rawGiftCardId = str(body.giftCardId, 60);
  const giftCardId = /^[0-9a-f-]{36}$/i.test(rawGiftCardId) ? rawGiftCardId : null;
  if (giftCardId && !userId) return json({ error: "gift_card_login_required" }, 400);
  const cancelToken = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, "0")).join("");
  const cancelTokenHash = await hashSecret(cancelToken);
  const { data: prepared, error: prepareError } = await db.rpc("prepare_shop_checkout", {
    p_order: {
      id, payment, subtotal, customer, lines, note: str(body.note, 500) || null, cancel_token_hash: cancelTokenHash,
    },
    p_user_id: userId,
    p_coupon_hash: couponHash,
    p_gift_card_id: giftCardId,
    p_gift_card_hash: giftCardHash,
  });
  if (prepareError || !prepared) {
    const reason = prepareError?.message ?? "order_failed";
    const publicReason = reason.includes("coupon_invalid") ? "coupon_invalid"
      : reason.includes("gift_card_invalid") ? "gift_card_invalid"
      : reason.includes("gift_card_already_claimed") ? "gift_card_already_claimed"
      : reason.includes("gift_card_login_required") ? "gift_card_login_required"
      : reason.includes("authentication_required") ? "authentication_required"
      : "order_failed";
    return json({ error: publicReason }, publicReason === "order_failed" ? 500 : 400);
  }
  const result = prepared as {
    total_cents: number;
    coupon_discount_cents: number;
    gift_card_discount_cents: number;
  };
  const total = result.total_cents / 100;
  const discounts = {
    couponDiscountCents: result.coupon_discount_cents,
    giftCardDiscountCents: result.gift_card_discount_cents,
  };
  if (total === 0) return json({ orderId: id, total, ...discounts, paid: true });
  if (payment === "transfer" || payment === "cod") return json({ orderId: id, total, ...discounts });
  const session = payment === "card"
    ? await stripeSession(req, id, lines, customer.email, total, body.returnUrl, cancelToken)
    : await paypalSession(req, id, total, body.returnUrl, cancelToken);
  if ("error" in session) {
    await db.from("shop_orders").update({ status: "cancelled" }).eq("id", id);
    return json({ orderId: id, error: session.error }, session.error.endsWith("_not_configured") ? 200 : 502);
  }
  await db.from("shop_orders").update({ provider_ref: session.ref }).eq("id", id);
  return json({ orderId: id, url: session.url, total, ...discounts });
}

async function paypalCapture(body: Record<string, unknown>) {
  const token = await paypalToken();
  if (!token) return json({ error: "paypal_not_configured" }, 501);
  const orderId = str(body.orderId, 60);
  const db = admin();
  const { data: order } = await db.from("shop_orders").select("provider_ref,status,payment").eq("id", orderId).maybeSingle();
  const paypalOrderToken = str(body.paypalToken, 60);
  if (!order || order.payment !== "paypal" || !order.provider_ref) return json({ error: "order_not_found" }, 404);
  // Only the buyer returning from PayPal knows the PayPal order token for this order.
  if (!paypalOrderToken || paypalOrderToken !== order.provider_ref) return json({ error: "order_not_found" }, 404);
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
    if (body.action === "cancel-order") {
      const id = str(body.orderId, 60);
      const cancelToken = str(body.cancelToken, 128);
      if (!id || !cancelToken) return json({ error: "cancel_token_required" }, 400);
      const db = admin();
      const { data: order, error: lookupError } = await db.from("shop_orders")
        .select("id,status").eq("id", id).eq("cancel_token_hash", await hashSecret(cancelToken)).maybeSingle();
      if (lookupError) return json({ error: "cancel_failed" }, 500);
      if (!order) return json({ error: "order_not_found" }, 404);
      if (order.status !== "pending_payment") return json({ ok: true });
      const { error } = await db.from("shop_orders").update({ status: "cancelled" }).eq("id", id);
      if (error) return json({ error: "cancel_failed" }, 500);
      return json({ ok: true });
    }
    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "error" }, 400);
  }
});
