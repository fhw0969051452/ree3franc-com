import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// Webhook Stripe : seul moyen de marquer une commande « payée » (secret STRIPE_WEBHOOK_SECRET).
const enc = new TextEncoder();
async function validSignature(payload: string, header: string, secret: string) {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = parts.t, v1 = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !v1.length || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${t}.${payload}`)));
  const hex = Array.from(sig).map((b) => b.toString(16).padStart(2, "0")).join("");
  return v1.some((candidate) => candidate.length === hex.length && candidate === hex);
}

Deno.serve(async (req) => {
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (req.method !== "POST" || !secret) return new Response("not configured", { status: 501 });
  const payload = await req.text();
  if (!(await validSignature(payload, req.headers.get("stripe-signature") ?? "", secret))) return new Response("bad signature", { status: 400 });
  const event = JSON.parse(payload);
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    if (session.payment_status === "paid" && session.client_reference_id) {
      const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
      const { data: order } = await db.from("shop_orders").select("total").eq("id", session.client_reference_id).maybeSingle();
      if (order && Math.round(Number(order.total) * 100) === session.amount_total) {
        await db.from("shop_orders").update({ status: "paid" }).eq("id", session.client_reference_id);
      }
    }
  }
  return new Response("ok");
});
