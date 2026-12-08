import { useEffect, useRef, type ReactNode } from "react";
import { translateFree } from "@/lib/freeTranslate";
import { useNewsTranslation } from "./NewsTranslation";

/** Translate only displayed editorial text, preserving React's nodes and source text. */
export default function NewsPageTranslation({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const originals = useRef(new WeakMap<Text, { source: string; last: string }>());
  const { lang } = useNewsTranslation();
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let alive = true;
    let running = false;
    let timer = 0;
    const translated = new Map<string, string>();
    const excluded = 'script,style,nav,header,input,textarea,select,[contenteditable="true"],[data-testid="news-language-bar"],.news-article-artwork-label';
    const scan = async () => {
      if (!alive || running) return;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const nodes: { node: Text; source: string }[] = [];
      let current = walker.nextNode();
      while (current) {
        const node = current as Text;
        const parent = node.parentElement;
        if (parent && !parent.closest(excluded)) {
          const rect = parent.getBoundingClientRect();
          if (rect.width && rect.height && rect.bottom > -100 && rect.top < innerHeight + 100) {
            let record = originals.current.get(node);
            if (!record || (node.data !== record.last && node.data !== record.source)) {
              record = { source: node.data, last: node.data };
              originals.current.set(node, record);
            }
            const source = record.source.trim();
            if (parent.closest('[data-news-source-lang="fr"]') && lang === "fr") {
              record.last = record.source;
              node.data = record.source;
              current = walker.nextNode();
              continue;
            }
            if (source.length > 1 && /[\p{L}]/u.test(source)) {
              const cached = translated.get(source);
              if (cached) {
                const next = record.source.replace(source, cached);
                if (record.last !== next) { record.last = next; node.data = next; }
              } else nodes.push({ node, source });
            }
          }
        }
        current = walker.nextNode();
      }
      if (!nodes.length) return;
      running = true;
      const batch = nodes.slice(0, 16);
      try {
        const map = await translateFree(batch.map((item) => item.source), lang, { browserOnly: true });
        if (!alive) return;
        for (const { node, source } of batch) {
          const record = originals.current.get(node);
          if (!record || !node.isConnected || node.data !== record.last) continue;
          const value = map[source] || source;
          record.last = record.source.replace(source, value);
          node.data = record.last;
          translated.set(source, value);
        }
      } finally { running = false; if (alive) timer = window.setTimeout(scan, 350); }
    };
    const schedule = () => { window.clearTimeout(timer); timer = window.setTimeout(scan, 250); };
    const observer = new MutationObserver(schedule);
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    window.addEventListener("scroll", schedule, true);
    schedule();
    return () => { alive = false; window.clearTimeout(timer); observer.disconnect(); window.removeEventListener("scroll", schedule, true); };
  }, [lang]);
  return <div ref={ref} dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>{children}</div>;
}