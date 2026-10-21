import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useLocale } from "@/contexts/LocaleContext";
import { normalizeRoute } from "@/lib/seoI18n";
import { translateFree } from "@/lib/freeTranslate";

/**
 * Translates every French text (text nodes, placeholders, titles, aria-labels, alt)
 * of the pages that are not covered by the static dictionaries, following the
 * language selector. The French original is kept so switching back restores it.
 */
const ROUTES = new Set(["/magasin", "/nous-ecrire"]);
const ATTRS = ["placeholder", "title", "aria-label", "alt"];
const SKIP = "script,style,code,pre,svg,[data-no-translate],[contenteditable=true]";
const SKIP_TEXT = "textarea";

type Rec = { orig: string; shown: string };
const cache = new Map<string, string>();
const nodeRec = new WeakMap<Node, Rec>();
const attrRec = new WeakMap<Element, Record<string, Rec>>();

const translatable = (s: string) => /\p{L}{2,}/u.test(s);
const skipped = (el: Element | null, forced = false, text = false) => {
  if (!el) return true;
  if (el.closest(SKIP) || (text && el.closest(SKIP_TEXT))) return true;
  return !forced && !!el.closest("header") && !el.closest("[data-tr-force]");
};

export function AutoTranslateScope() {
  const { pathname } = useLocation();
  const { locale } = useLocale();
  const active = ROUTES.has(normalizeRoute(pathname));

  useEffect(() => {
    if (!active) return;
    const pending = new Set<string>();
    let timer: number | undefined;
    let alive = true;

    const resolve = (rec: Rec): string => {
      if (locale === "fr") return rec.orig;
      const hit = cache.get(`${locale}|${rec.orig.trim()}`);
      if (hit) {
        const lead = rec.orig.match(/^\s*/)?.[0] ?? "";
        const tail = rec.orig.match(/\s*$/)?.[0] ?? "";
        return lead + hit + tail;
      }
      pending.add(rec.orig.trim());
      return rec.orig;
    };

    const fixNode = (node: Text) => {
      const value = node.nodeValue ?? "";
      const prev = nodeRec.get(node);
      const rec: Rec = prev && prev.shown === value ? prev : { orig: value, shown: value };
      if (!translatable(rec.orig)) return;
      const next = resolve(rec);
      rec.shown = next;
      nodeRec.set(node, rec);
      if (next !== value) node.nodeValue = next;
    };

    const fixAttrs = (el: Element) => {
      const forced = el.hasAttribute("data-tr-force");
      if (skipped(el, forced)) return;
      const recs = attrRec.get(el) ?? {};
      for (const name of ATTRS) {
        const value = el.getAttribute(name);
        if (value == null) continue;
        const prev = recs[name];
        const rec: Rec = prev && prev.shown === value ? prev : { orig: value, shown: value };
        if (!translatable(rec.orig)) continue;
        const next = resolve(rec);
        rec.shown = next;
        recs[name] = rec;
        if (next !== value) el.setAttribute(name, next);
      }
      attrRec.set(el, recs);
    };

    const scan = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) {
        if (!skipped(root.parentElement, false, true)) fixNode(root as Text);
        return;
      }
      if (root.nodeType !== Node.ELEMENT_NODE) return;
      const el = root as Element;
      fixAttrs(el);
      el.querySelectorAll("*").forEach(fixAttrs);
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!skipped(n.parentElement, false, true)) fixNode(n as Text);
      }
    };

    const flush = async () => {
      if (locale === "fr" || !pending.size) return;
      const batch = [...pending];
      pending.clear();
      const jobs: Promise<void>[] = [];
      for (let i = 0; i < batch.length; i += 6) {
        const slice = batch.slice(i, i + 6);
        jobs.push(translateFree(slice, locale).then(map => {
          for (const text of slice) {
            const value = map[text];
            if (value && value.trim() && !(text.length < 20 && value.length > text.length * 4 + 20)) cache.set(`${locale}|${text}`, value);
          }
          if (alive) scan(document.body);
        }).catch(() => undefined));
      }
      await Promise.all(jobs);
    };

    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { void flush(); }, 150);
    };

    const observer = new MutationObserver(records => {
      for (const r of records) {
        if (r.type === "childList") r.addedNodes.forEach(n => scan(n));
        else if (r.type === "characterData") { if (!skipped(r.target.parentElement, false, true)) fixNode(r.target as Text); }
        else if (r.type === "attributes" && r.target instanceof Element) fixAttrs(r.target);
      }
      if (pending.size) schedule();
    });

    scan(document.body);
    if (pending.size) schedule();
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => { alive = false; window.clearTimeout(timer); observer.disconnect(); };
  }, [active, locale]);

  return null;
}
