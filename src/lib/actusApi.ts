import { API_BASE } from "@/lib/apiBase";

const DEFAULT_BACKUP_URL = "https://yyicrucipesxrjonhjvg.supabase.co";
export const BACKUP_URL = (import.meta.env.VITE_ACTUS_BACKUP_URL ||
  DEFAULT_BACKUP_URL).replace(/\/+$/, "");
export const BACKUP_KEY = import.meta.env.VITE_ACTUS_BACKUP_PUBLISHABLE_KEY ||
  (BACKUP_URL === DEFAULT_BACKUP_URL ? "sb_publishable_CJKz7fxAGPFDS54FaWWWXw_uJm-ImCt" : "");

export function backupHeaders(key = BACKUP_KEY): Headers {
  const headers = new Headers();
  if (key) {
    headers.set("apikey", key);
    headers.set("Authorization", `Bearer ${key}`);
  }
  return headers;
}

type FetchConfig = {
  primaryBase: string;
  backupBase: string;
  backupKey: string;
};

const defaultConfig: FetchConfig = {
  primaryBase: API_BASE,
  backupBase: BACKUP_URL,
  backupKey: BACKUP_KEY,
};

function appendPath(base: string, path: string) {
  return `${base.replace(/\/+$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

function isAbortError(error: unknown) {
  return typeof error === "object" && error !== null && "name" in error && error.name === "AbortError";
}

function isSuccessfulJson(response: Response | undefined): response is Response {
  if (!response?.ok) return false;
  const contentType = response.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  return contentType === "application/json" || Boolean(contentType?.endsWith("+json"));
}

export async function fetchActus(
  path: string,
  init?: RequestInit,
  config: FetchConfig = defaultConfig,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  let primaryResponse: Response | undefined;
  let primaryError: unknown;

  try {
    primaryResponse = await fetcher(appendPath(config.primaryBase, path), init);
    if (isSuccessfulJson(primaryResponse)) return primaryResponse;
  } catch (error) {
    if (isAbortError(error)) throw error;
    primaryError = error;
  }

  const headers = new Headers(init?.headers);
  headers.delete("apikey");
  headers.delete("Authorization");
  backupHeaders(config.backupKey).forEach((value, key) => headers.set(key, value));

  try {
    const backupResponse = await fetcher(
      appendPath(`${config.backupBase}/functions/v1/actus-backup`, path),
      { ...init, headers },
    );
    if (isSuccessfulJson(backupResponse)) return backupResponse;
    return primaryResponse?.ok ? backupResponse : primaryResponse ?? backupResponse;
  } catch (error) {
    if (isAbortError(error)) throw error;
    if (primaryResponse && !primaryResponse.ok) return primaryResponse;
    throw primaryError ?? error;
  }
}
