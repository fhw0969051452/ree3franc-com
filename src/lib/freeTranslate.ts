/**
 * Free translation helper.
 *
 * Strategy (no paid AI, no credit usage):
 *  1. Ask our own edge endpoint (shared cache, free public providers).
 *  2. Anything the server could not translate is retried directly from the
 *     visitor's browser — their IP is not rate-limited like the shared server
 *     IP, so MyMemory / Lingva answer normally.
 *
 * Everything is cached in sessionStorage so nothing needs a page refresh.
 */
import { API_BASE, API_HEADERS } from "@/lib/apiBase";

const CACHE_PREFIX = "ree3franc.tr.";

export function detectSourceLang(text: string): string {
  const value = text.trim();
  if (!value) return "en";
  if (/[\u3040-\u30ff\u4e00-\u9faf]/.test(value)) return "ja";
  if (/[\uac00-\ud7af]/.test(value)) return "ko";
  if (/[\u0600-\u06ff]/.test(value)) return "ar";
  if (/[\u0400-\u04ff]/.test(value)) return "ru";
  const fr = /(^|\s)(le|la|les|des|une|un|est|dans|pour|avec|sur|qui|que|sont|plus|cette|leur|ses|aux|où|à)(\s|$)/gi;
  const frHits = (value.match(fr) || []).length;
  const en = /(^|\s)(the|and|with|from|that|this|his|her|their|for|are|was|when|after)(\s|$)/gi;
  const enHits = (value.match(en) || []).length;
  if (frHits > enHits) return "fr";
  if (enHits > frHits) return "en";
  return /[àâçéèêëîïôûùüÿœ]/i.test(value) ? "fr" : "en";
}

function cacheGet(target: string, text: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(`${CACHE_PREFIX}${target}::${text}`);
  } catch {
    return null;
  }
}

function cacheSet(target: string, text: string, translated: string) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(`${CACHE_PREFIX}${target}::${text}`, translated);
  } catch {
    /* ignore quota */
  }
}

async function myMemoryBrowser(text: string, target: string, source: string): Promise<string> {
  if (source === target) throw new Error("mm-same");
  const url =
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}` +
    `&langpair=${encodeURIComponent(source)}|${encodeURIComponent(target)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`mm-${res.status}`);
  const data = await res.json();
  const out = String(data?.responseData?.translatedText || "");
  if (!out || /MYMEMORY WARNING|INVALID|SELECT TWO DISTINCT|QUOTA/i.test(out)) throw new Error("mm-bad");
  return out;
}

async function gtxBrowser(text: string, target: string, source: string): Promise<string> {
  if (source === target) throw new Error("gtx-same");
  const res = await fetch(
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(source || "auto")}&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(text.slice(0, 1800))}`,
    { signal: AbortSignal.timeout(6000) },
  );
  if (!res.ok) throw new Error(`gtx-${res.status}`);
  const data = await res.json();
  const out = (Array.isArray(data?.[0]) ? data[0] : []).map((c: unknown) => (Array.isArray(c) ? String(c[0] ?? "") : "")).join("");
  if (!out.trim() || out.trim() === text.trim()) throw new Error("gtx-noop");
  return out;
}

async function lingvaBrowser(text: string, target: string, source: string): Promise<string> {
  if (source === target) throw new Error("lingva-same");
  const bases = ["https://lingva.ml/api/v1", "https://lingva.garudalinux.org/api/v1"];
  let lastError: unknown = null;
  for (const base of bases) {
    try {
      const res = await fetch(`${base}/${source}/${target}/${encodeURIComponent(text.slice(0, 1800))}`);
      if (!res.ok) throw new Error(`lingva-${res.status}`);
      const data = await res.json();
      const out = String(data?.translation || "");
      if (!out || out.trim() === text.trim()) throw new Error("lingva-noop");
      return out;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("lingva-failed");
}

/** Split long texts so MyMemory's 500-char limit does not truncate descriptions. */
export function splitText(text: string, size = 450): string[] {
  if (text.length <= size) return [text];
  const parts: string[] = [];
  let current = "";
  for (const sentence of text.split(/(?<=[.!?…])\s+/)) {
    if (sentence.length > size) {
      if (current.trim()) parts.push(current.trim());
      current = "";
      for (let offset = 0; offset < sentence.length; offset += size) parts.push(sentence.slice(offset, offset + size));
      continue;
    }
    if ((current + " " + sentence).trim().length > size) {
      if (current) parts.push(current.trim());
      current = sentence;
    } else {
      current = `${current} ${sentence}`.trim();
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts.length ? parts : [text.slice(0, size)];
}

async function browserTranslate(text: string, target: string): Promise<string> {
  const source = detectSourceLang(text);
  if (source === target) return text;
  const chunks = splitText(text);
  const out: string[] = [];
  for (const chunk of chunks) {
    let done = "";
    for (const run of [
      () => gtxBrowser(chunk, target, source),
      () => myMemoryBrowser(chunk, target, source),
      () => lingvaBrowser(chunk, target, source),
    ]) {
      try {
        const value = await run();
        if (value && value.trim() && value.trim() !== chunk.trim()) {
          done = value;
          break;
        }
      } catch {
        /* next provider */
      }
    }
    // Pivot through English when the direct pair fails (e.g. fr -> ja).
    if (!done && target !== "en" && source !== "en") {
      let pivot = "";
      for (const run of [
        () => gtxBrowser(chunk, "en", source),
        () => myMemoryBrowser(chunk, "en", source),
        () => lingvaBrowser(chunk, "en", source),
      ]) {
        try {
          const value = await run();
          if (value && value.trim() && value.trim() !== chunk.trim()) {
            pivot = value;
            break;
          }
        } catch {
          /* next provider */
        }
      }
      if (pivot) {
        for (const run of [
          () => myMemoryBrowser(pivot, target, "en"),
          () => lingvaBrowser(pivot, target, "en"),
        ]) {
          try {
            const value = await run();
            if (value && value.trim() && value.trim() !== pivot.trim()) {
              done = value;
              break;
            }
          } catch {
            /* next provider */
          }
        }
      }
    }
    if (!done) throw new Error("browser-translate-failed");
    out.push(done);
  }
  return out.join(" ");
}

/**
 * Translate a batch of texts into `target`. Returns a map original -> translated.
 * Texts already in the target language are returned unchanged.
 */
export async function translateFree(
  texts: Array<string | null | undefined>,
  target: string,
  options: { browserOnly?: boolean } = {},
): Promise<Record<string, string>> {
  const targetLang = (target || "fr").toLowerCase();
  const clean = Array.from(
    new Set(texts.map((value) => String(value || "").trim()).filter(Boolean)),
  );
  if (!clean.length) return {};

  const result: Record<string, string> = {};
  const missing: string[] = [];
  for (const text of clean) {
    const cached = cacheGet(targetLang, text);
    if (cached) result[text] = cached;
    else if (detectSourceLang(text) === targetLang) result[text] = text;
    else missing.push(text);
  }
  if (!missing.length) return result;

  const pending: string[] = [];
  if (options.browserOnly) pending.push(...missing);
  else try {
    const res = await fetch(`${API_BASE}/translate`, {
      signal: AbortSignal.timeout(8000),
      method: "POST",
      headers: { "Content-Type": "application/json", ...API_HEADERS },
      body: JSON.stringify({ texts: missing, target_lang: targetLang, source_lang: "auto" }),
    });
    const json = await res.json();
    const rows: Array<{ original_text: string; translated_text: string }> = json?.translations || [];
    const map = new Map(rows.map((row) => [row.original_text, row.translated_text]));
    for (const text of missing) {
      const value = map.get(text);
      if (value && value.trim() && value.trim() !== text.trim()) {
        result[text] = value;
        cacheSet(targetLang, text, value);
      } else {
        pending.push(text);
      }
    }
  } catch {
    pending.push(...missing);
  }

  // Browser-side fallback, 4 at a time to stay friendly with free providers.
  for (let i = 0; i < pending.length; i += 4) {
    const slice = pending.slice(i, i + 4);
    await Promise.all(
      slice.map(async (text) => {
        try {
          const value = await browserTranslate(text, targetLang);
          result[text] = value;
          cacheSet(targetLang, text, value);
        } catch {
          result[text] = text;
        }
      }),
    );
  }

  return result;
}
