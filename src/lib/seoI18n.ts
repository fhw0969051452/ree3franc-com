// SEO i18n dictionary — controls the title / description / og:* that Google
// serves in the SERP snippet for each supported UI language. Selection is
// driven by `?hl=<code>` (explicit) or `navigator.language` (implicit).

export const SUPPORTED_LOCALES = ["fr", "en", "es", "de", "it", "pt", "ja", "zh"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";

export type RouteKey =
  | "/"
  | "/moments"
  | "/monde"
  | "/magasin"
  | "/selection"
  | "/prochainement"
  | "/cinema"
  | "/actus"
  | "/studio-ia"
  | "/podium"
  | "/profil"
  | "/login"
  | "/nous-ecrire"
  | "/legals";

export const ROUTES: RouteKey[] = [
  "/",
  "/moments",
  "/monde",
  "/magasin",
  "/selection",
  "/prochainement",
  "/cinema",
  "/actus",
  "/studio-ia",
  "/podium",
  "/profil",
  "/login",
  "/nous-ecrire",
  "/legals",
];

type Meta = { title: string; description: string };

// Route-level snippets used by search engines for each service page.
const ROUTE_DESCRIPTIONS: Record<RouteKey, string> = {
  "/": "Toute la culture anime et manga sur ree3franc : cinéma, prochaines sorties, sélections, prépare ta Game Station et explore les jeux et les avantages à venir.",
  "/moments": "Retrouvez les Moments Anime de ree3franc : sélections, scènes marquantes, nouveautés et découvertes autour de vos univers préférés.",
  "/monde": "Explorez le Monde ree3franc : anime, manga, cinéma, jeux, sélections, actualités et expériences réunis au même endroit.",
  "/magasin": "Découvrez le Magasin ree3franc : posters, collectors, vêtements et produits inspirés de la culture anime et manga.",
  "/selection": "Parcourez la Sélection ree3franc : fiches, bandes-annonces et recherche de séries et films anime à découvrir.",
  "/prochainement": "Suivez les prochaines sorties anime sur ree3franc avec le calendrier et les comptes à rebours des épisodes et saisons.",
  "/cinema": "Découvrez le Cinéma ree3franc : une sélection de films, séries anime et recommandations par univers.",
  "/actus": "Suivez les Actus ree3franc : nouveautés anime, manga, gaming, cinéma et culture pop japonaise.",
  "/studio-ia": "Prépare ta Game Station avec le Studio IA ree3franc et explore les jeux, créations et avantages à venir.",
  "/podium": "Découvrez le Podium ree3franc : classements, points, progression et activités de la communauté.",
  "/profil": "Espace client ree3franc : profil, préférences, favoris et paramètres de compte utilisateur.",
  "/login": "Connexion ree3franc : accès sécurisé à votre compte, à vos favoris et à vos services personnalisés.",
  "/nous-ecrire": "Écrivez à ree3franc pour toute demande liée au site, au compte, au magasin ou aux informations générales.",
  "/legals": "Mentions légales ree3franc : informations éditeur, conditions d'utilisation et politique de confidentialité.",
};

// Titles use " : " as separator (never em-dash). Homepage title matches the
// exact wording requested by the brand.
const TITLES: Record<Locale, Record<RouteKey, string>> = {
  fr: {
    "/": "ree3franc : anime, manga, cinéma et gaming",
    "/moments": "Moments Anime : sélections et nouveautés | ree3franc",
    "/monde": "Monde anime et manga | ree3franc",
    "/magasin": "Magasin anime et manga | ree3franc",
    "/selection": "Sélection anime : séries et films | ree3franc",
    "/prochainement": "Prochainement : sorties anime | ree3franc",
    "/cinema": "Cinéma anime : films et séries | ree3franc",
    "/actus": "Actus anime, manga et gaming | ree3franc",
    "/studio-ia": "Studio IA et Game Station | ree3franc",
    "/podium": "Podium de la communauté | ree3franc",
    "/profil": "Espace client : Profil ree3franc",
    "/login": "Connexion : Compte ree3franc",
    "/nous-ecrire": "Nous écrire | ree3franc",
    "/legals": "Mentions légales | ree3franc",
  },
  en: {
    "/": "ree3franc : official anime manga portal",
    "/moments": "ree3franc : official ree3franc page",
    "/monde": "ree3franc World : anime videos, shorts, catalog and shop",
    "/magasin": "ree3franc Shop : anime posters, collectors and apparel",
    "/selection": "Anime Catalog : 1500+ shows with trailers",
    "/prochainement": "Upcoming Anime : Live release countdown",
    "/cinema": "Cinéma : ree3franc streaming",
    "/actus": "Anime News : videos, products and manga updates",
    "/studio-ia": "AI Studio and Game Station | ree3franc",
    "/podium": "Podium : ree3franc ranking",
    "/profil": "Client Area : ree3franc profile",
    "/login": "Sign in : ree3franc account",
    "/nous-ecrire": "Contact : ree3franc ree3franc",
    "/legals": "Legal notice : ree3franc ree3franc",
  },
  es: {
    "/": "ree3franc : portal oficial de anime y manga",
    "/moments": "ree3franc : página oficial ree3franc",
    "/monde": "Mundo ree3franc : vídeos anime, shorts, catálogo y tienda",
    "/magasin": "Tienda ree3franc : pósteres, coleccionables y ropa anime",
    "/selection": "Catálogo Anime : 1500+ series con tráilers",
    "/prochainement": "Próximos anime : cuenta atrás en directo",
    "/cinema": "Cinéma : ree3franc streaming",
    "/actus": "Noticias Anime : novedades de vídeos, productos y manga",
    "/studio-ia": "Estudio IA y Game Station | ree3franc",
    "/podium": "Podium : clasificación ree3franc",
    "/profil": "Área cliente : perfil ree3franc",
    "/login": "Iniciar sesión : cuenta ree3franc",
    "/nous-ecrire": "Contacto : ree3franc ree3franc",
    "/legals": "Aviso legal : ree3franc ree3franc",
  },
  de: {
    "/": "ree3franc : offizielles Anime- und Manga-Portal",
    "/moments": "ree3franc : offizielle ree3franc-Seite",
    "/monde": "ree3franc-Welt : Anime-Videos, Shorts, Katalog und Shop",
    "/magasin": "ree3franc Shop : Anime-Poster, Sammlerstuecke und Kleidung",
    "/selection": "Anime-Katalog : 1500+ Serien mit Trailern",
    "/prochainement": "Kommende Anime : Live-Countdown",
    "/cinema": "Cinéma : ree3franc Streaming",
    "/actus": "Anime News : Videos, Produkte und Manga Updates",
    "/studio-ia": "KI-Studio und Game Station | ree3franc",
    "/podium": "Podium : ree3franc Rangliste",
    "/profil": "Kundenbereich : ree3franc Profil",
    "/login": "Anmeldung : ree3franc Konto",
    "/nous-ecrire": "Kontakt : ree3franc ree3franc",
    "/legals": "Impressum : ree3franc ree3franc",
  },
  it: {
    "/": "ree3franc : portale ufficiale anime e manga",
    "/moments": "ree3franc : pagina ufficiale ree3franc",
    "/monde": "Mundo ree3franc : video anime, shorts, catalogo e shop",
    "/magasin": "Shop ree3franc : poster, collector e abbigliamento anime",
    "/selection": "Catalogo Anime : 1500+ serie con trailer",
    "/prochainement": "Anime in arrivo : countdown live",
    "/cinema": "Cinéma : ree3franc streaming",
    "/actus": "News Anime : novità video, prodotti e manga",
    "/studio-ia": "Studio IA e Game Station | ree3franc",
    "/podium": "Podium : classifica ree3franc",
    "/profil": "Area cliente : profilo ree3franc",
    "/login": "Accesso : account ree3franc",
    "/nous-ecrire": "Contatti : ree3franc ree3franc",
    "/legals": "Note legali : ree3franc ree3franc",
  },
  pt: {
    "/": "ree3franc : portal oficial de anime e manga",
    "/moments": "ree3franc : página oficial ree3franc",
    "/monde": "Mundo ree3franc : vídeos anime, shorts, catálogo e loja",
    "/magasin": "Loja ree3franc : pôsteres, colecionáveis e roupas anime",
    "/selection": "Catálogo Anime : 1500+ séries com trailers",
    "/prochainement": "Próximos anime : contagem regressiva ao vivo",
    "/cinema": "Cinéma : ree3franc streaming",
    "/actus": "Notícias Anime : novidades de vídeos, produtos e manga",
    "/studio-ia": "Estúdio de IA e Game Station | ree3franc",
    "/podium": "Podium : ranking ree3franc",
    "/profil": "Área do cliente : perfil ree3franc",
    "/login": "Entrar : conta ree3franc",
    "/nous-ecrire": "Contato : ree3franc ree3franc",
    "/legals": "Aviso legal : ree3franc ree3franc",
  },
  ja: {
    "/": "ree3franc : 公式アニメ・マンガポータル",
    "/moments": "ree3franc : ree3franc 公式ページ",
    "/monde": "ree3francの世界 : アニメ動画、ショート、カタログ、ショップ",
    "/magasin": "ree3franc ショップ : アニメポスター・コレクション・アパレル",
    "/selection": "アニメカタログ : 1500本以上・予告編付き",
    "/prochainement": "配信予定アニメ : ライブ カウントダウン",
    "/cinema": "Cinéma : ree3franc 配信",
    "/actus": "アニメニュース : 動画・商品・マンガ最新情報",
    "/studio-ia": "AIスタジオとゲームステーション | ree3franc",
    "/podium": "Podium : ree3franc ランキング",
    "/profil": "会員ページ : ree3franc プロフィール",
    "/login": "ログイン : ree3franc アカウント",
    "/nous-ecrire": "お問い合わせ : ree3franc ree3franc",
    "/legals": "法的通知 : ree3franc ree3franc",
  },
  zh: {
    "/": "ree3franc : 官方动漫漫画门户",
    "/moments": "ree3franc : ree3franc 官方页面",
    "/monde": "ree3franc宇宙 : 动漫视频、短片、目录与商店",
    "/magasin": "ree3franc 商店 : 动漫海报、收藏品与服饰",
    "/selection": "动漫目录 : 1500+ 部作品含预告",
    "/prochainement": "即将上线动漫 : 实时倒计时",
    "/cinema": "Cinéma : ree3franc 流媒体",
    "/actus": "动漫新闻 : 视频、商品与漫画更新",
    "/studio-ia": "AI 工作室与游戏空间 | ree3franc",
    "/podium": "Podium : ree3franc 排行榜",
    "/profil": "用户空间 : ree3franc 个人资料",
    "/login": "登录 : ree3franc 账户",
    "/nous-ecrire": "联系我们 : ree3franc ree3franc",
    "/legals": "法律声明 : ree3franc ree3franc",
  },
};

function buildLocale(locale: Locale): Record<RouteKey, Meta> {
  const out = {} as Record<RouteKey, Meta>;
  for (const r of ROUTES) out[r] = { title: TITLES[locale][r], description: ROUTE_DESCRIPTIONS[r] };
  return out;
}

export const SEO_I18N: Record<Locale, Record<RouteKey, Meta>> = {
  fr: buildLocale("fr"),
  en: buildLocale("en"),
  es: buildLocale("es"),
  de: buildLocale("de"),
  it: buildLocale("it"),
  pt: buildLocale("pt"),
  ja: buildLocale("ja"),
  zh: buildLocale("zh"),
};

export const HREFLANG_MAP: Record<Locale, string> = {
  fr: "fr", en: "en", es: "es", de: "de", it: "it", pt: "pt", ja: "ja", zh: "zh",
};

export function detectLocale(search: string, navLang: string | undefined): Locale {
  const params = new URLSearchParams(search);
  const hl = params.get("hl")?.toLowerCase();
  if (hl && (SUPPORTED_LOCALES as readonly string[]).includes(hl)) return hl as Locale;
  const nav = (navLang || "").slice(0, 2).toLowerCase();
  if ((SUPPORTED_LOCALES as readonly string[]).includes(nav)) return nav as Locale;
  return DEFAULT_LOCALE;
}

export function normalizeRoute(pathname: string): RouteKey {
  let key = pathname.split("?")[0].replace(/\/+$/, "") || "/";
  const parts = key.split("/").filter(Boolean);
  if (parts.length > 0 && (SUPPORTED_LOCALES as readonly string[]).includes(parts[0].toLowerCase())) {
    key = "/" + parts.slice(1).join("/");
    if (key === "/") return "/";
  }
  if (key.startsWith("/actus/")) return "/actus";
  return (ROUTES.includes(key as RouteKey) ? (key as RouteKey) : "/");
}

export function localeFromPathname(pathname: string): Locale | null {
  const parts = pathname.split("?")[0].split("/").filter(Boolean);
  const first = parts[0]?.toLowerCase();
  if (first && (SUPPORTED_LOCALES as readonly string[]).includes(first)) return first as Locale;
  return null;
}

export function metaFor(locale: Locale, route: RouteKey): Meta {
  return SEO_I18N[locale][route] ?? SEO_I18N[DEFAULT_LOCALE][route];
}
