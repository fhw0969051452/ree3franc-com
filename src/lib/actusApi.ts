import { API_BASE } from "@/lib/apiBase";

const BACKUP_URL = (import.meta.env.VITE_ACTUS_BACKUP_URL ||
  "https://yyicrucipesxrjonhjvg.supabase.co").replace(/\/+$/, "");
const BACKUP_KEY = import.meta.env.VITE_ACTUS_BACKUP_PUBLISHABLE_KEY || "";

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
    if (primaryResponse.ok || !config.backupKey) return primaryResponse;
  } catch (error) {
    if (isAbortError(error)) throw error;
    primaryError = error;
    if (!config.backupKey) throw error;
  }

  const headers = new Headers(init?.headers);
  headers.set("apikey", config.backupKey);
  headers.set("Authorization", `Bearer ${config.backupKey}`);

  try {
    const backupResponse = await fetcher(
      appendPath(`${config.backupBase}/functions/v1/actus-backup`, path),
      { ...init, headers },
    );
    return backupResponse.ok ? backupResponse : primaryResponse ?? backupResponse;
  } catch (error) {
    if (isAbortError(error)) throw error;
    if (primaryResponse) return primaryResponse;
    throw primaryError ?? error;
  }
}
