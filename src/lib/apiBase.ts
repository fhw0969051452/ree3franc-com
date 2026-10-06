// Base URL for the Central 20158 backend API (edge function `api`).
// Falls back to the legacy VITE_BACKEND_URL when explicitly provided.
const legacyBase = (import.meta.env.VITE_BACKEND_URL ?? "") as string;
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? ((globalThis as any).LOVABLE_SUPABASE_URL ?? "")) as string;

export const API_BASE = legacyBase
  ? `${legacyBase}/api`
  : supabaseUrl
    ? `${supabaseUrl}/functions/v1/api`
    : "/api";

const publishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  (globalThis as any).LOVABLE_SUPABASE_PUBLISHABLE_KEY ??
  "") as string;

// Edge functions require an API key; without it the gateway answers 401.
export const API_HEADERS: Record<string, string> = publishableKey
  ? { apikey: publishableKey, Authorization: `Bearer ${publishableKey}` }
  : {};
