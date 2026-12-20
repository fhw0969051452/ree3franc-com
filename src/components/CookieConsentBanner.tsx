import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import "./CookieConsentBanner.css";

type ConsentChoice = "accepted" | "refused";
type ConsentCopy = {
  title: string;
  message: string;
  accept: string;
  refuse: string;
  details: string;
  manage: string;
  storageError: string;
};

const CONSENT_STORAGE_KEY = "gtgwhte.cookie-consent.v1";
const RETRACT_DELAY_MS = 10_000;
const CONSENT_COPY: Record<string, ConsentCopy> = {
  fr: {
    title: "Préférences cookies",
    message: "Les cookies nécessaires font fonctionner le site. Les annonces et la mesure d’audience ne s’activent qu’avec votre accord.",
    accept: "Accepter",
    refuse: "Refuser",
    details: "Détails",
    manage: "Cookies",
    storageError: "Votre choix n’a pas pu être enregistré. Les services facultatifs restent désactivés.",
  },
  en: {
    title: "Cookie preferences",
    message: "Essential cookies keep the site working. Ads and audience measurement are enabled only with your permission.",
    accept: "Accept",
    refuse: "Reject",
    details: "Details",
    manage: "Cookies",
    storageError: "Your choice could not be saved. Optional services remain disabled.",
  },
  es: {
    title: "Preferencias de cookies",
    message: "Las cookies necesarias permiten que el sitio funcione. Los anuncios y la medición de audiencia solo se activan con tu permiso.",
    accept: "Aceptar",
    refuse: "Rechazar",
    details: "Detalles",
    manage: "Cookies",
    storageError: "No se pudo guardar tu elección. Los servicios opcionales siguen desactivados.",
  },
  de: {
    title: "Cookie-Einstellungen",
    message: "Notwendige Cookies halten die Website funktionsfähig. Werbung und Reichweitenmessung werden nur mit Ihrer Zustimmung aktiviert.",
    accept: "Akzeptieren",
    refuse: "Ablehnen",
    details: "Details",
    manage: "Cookies",
    storageError: "Ihre Auswahl konnte nicht gespeichert werden. Optionale Dienste bleiben deaktiviert.",
  },
  it: {
    title: "Preferenze cookie",
    message: "I cookie necessari permettono al sito di funzionare. Annunci e misurazione del pubblico si attivano solo con il tuo consenso.",
    accept: "Accetta",
    refuse: "Rifiuta",
    details: "Dettagli",
    manage: "Cookie",
    storageError: "Impossibile salvare la scelta. I servizi facoltativi restano disattivati.",
  },
  pt: {
    title: "Preferências de cookies",
    message: "Os cookies necessários mantêm o site em funcionamento. Anúncios e medição de audiência só são ativados com a sua autorização.",
    accept: "Aceitar",
    refuse: "Recusar",
    details: "Detalhes",
    manage: "Cookies",
    storageError: "Não foi possível guardar a sua escolha. Os serviços opcionais permanecem desativados.",
  },
  ja: {
    title: "Cookie の設定",
    message: "必須 Cookie はサイトの動作に使用します。広告と利用状況の測定は同意後にのみ有効になります。",
    accept: "同意する",
    refuse: "拒否する",
    details: "詳細",
    manage: "Cookie",
    storageError: "設定を保存できませんでした。任意サービスは無効のままです。",
  },
  zh: {
    title: "Cookie 偏好设置",
    message: "必要 Cookie 用于网站运行。只有在您同意后才会启用广告和访问统计。",
    accept: "接受",
    refuse: "拒绝",
    details: "详情",
    manage: "Cookie",
    storageError: "无法保存您的选择。可选服务仍保持关闭。",
  },
};

function readConsentChoice(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return stored === "accepted" || stored === "refused" ? stored : null;
  } catch {
    return null;
  }
}

function appendOptionalScripts() {
  const scripts = [
    {
      id: "cookie-consent-ads",
      src: "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6377816269623272",
    },
    { id: "cookie-consent-audience", src: "/~flock.js", proxyUrl: "/~api/analytics" },
  ];

  for (const item of scripts) {
    if (document.getElementById(item.id)) continue;
    const script = document.createElement("script");
    script.id = item.id;
    script.src = item.src;
    script.async = true;
    script.dataset.cookieOptional = "true";
    if ("proxyUrl" in item) script.dataset.proxyUrl = item.proxyUrl;
    else script.crossOrigin = "anonymous";
    document.head.appendChild(script);
  }
}

function removeOptionalScripts() {
  document.querySelectorAll('script[data-cookie-optional="true"]').forEach((script) => script.remove());
}

export function CookieConsentBanner() {
  const { locale } = useLocale();
  const language = locale.split("-")[0];
  const copy = CONSENT_COPY[language] ?? CONSENT_COPY.en;
  const [choice, setChoice] = useState<ConsentChoice | null>(readConsentChoice);
  const [expanded, setExpanded] = useState(() => choice === null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    if (choice === "accepted") appendOptionalScripts();
    else removeOptionalScripts();
  }, [choice]);

  useEffect(() => {
    if (!expanded || hovered || focused || storageError) return;
    const timer = window.setTimeout(() => setExpanded(false), RETRACT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [expanded, hovered, focused, storageError]);

  const saveChoice = (next: ConsentChoice) => {
    const previous = choice;
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, next);
    } catch {
      setStorageError(true);
      return;
    }
    setStorageError(false);
    if (previous === "accepted" && next === "refused") removeOptionalScripts();
    setChoice(next);
    setExpanded(false);
    setHovered(false);
    setFocused(false);
    if (previous === "accepted" && next === "refused") window.location.reload();
  };

  return (
    <div className="cookie-consent-anchor" data-no-text-glow>
      {expanded ? (
        <section
          className="cookie-consent-card"
          aria-label={copy.title}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
          }}
        >
          <h2 className="cookie-consent-title">{copy.title}</h2>
          <p className="cookie-consent-copy">{copy.message}</p>
          <div className="cookie-consent-actions">
            <button type="button" className="cookie-consent-button" onClick={() => saveChoice("accepted")}>
              {copy.accept}
            </button>
            <button type="button" className="cookie-consent-button" onClick={() => saveChoice("refused")}>
              {copy.refuse}
            </button>
          </div>
          <Link className="cookie-consent-details" to="/legals">{copy.details}</Link>
          {storageError && <p className="cookie-consent-error" role="alert">{copy.storageError}</p>}
        </section>
      ) : (
        <button
          type="button"
          className="cookie-consent-manage"
          aria-label={copy.title}
          onClick={() => setExpanded(true)}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
