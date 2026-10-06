// SEO i18n dictionary — controls the title / description / og:* that Google
// serves in the SERP snippet for each supported UI language. Selection is
// driven by `?hl=<code>` (explicit) or `navigator.language` (implicit).

import { EXTRA_LOCALES, EXTRA_SEO, type ExtraLocale } from "./seoI18nExtra";

export const BASE_LOCALES = ["fr", "en", "es", "de", "it", "pt", "ja", "zh"] as const;
type BaseLocale = (typeof BASE_LOCALES)[number];
export const SUPPORTED_LOCALES = [...BASE_LOCALES, ...EXTRA_LOCALES] as const;
export type Locale = BaseLocale | ExtraLocale;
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
const ROUTE_DESCRIPTIONS: Record<BaseLocale, Record<RouteKey, string>> = {
  fr: {
    "/": "Toute la culture anime et manga sur ree3franc : cinéma, prochaines sorties, sélections, prépare ta Game Station et explore les jeux et les avantages à venir.",
    "/moments": "Retrouvez les Moments Anime de ree3franc : sélections, scènes marquantes, nouveautés et découvertes autour de vos univers préférés.",
    "/monde": "Explorez le Monde ree3franc : vidéos anime, formats courts, catalogue et boutique réunis dans un seul univers.",
    "/magasin": "Magasin ree3franc : affiches anime, objets de collection et vêtements pour les fans d'anime et de manga.",
    "/selection": "Parcourez la Sélection ree3franc : fiches, bandes-annonces et recherche de séries et films anime à découvrir.",
    "/prochainement": "Suivez les prochaines sorties anime sur ree3franc avec le calendrier et les comptes à rebours des épisodes et saisons.",
    "/cinema": "Cinéma ree3franc : films, séries et animés avec bandes-annonces, langues, sous-titres et recherche par plateforme.",
    "/actus": "Toute l'actualité et les nouveautés ree3franc.",
    "/studio-ia": "Prépare ta Game Station avec le Studio IA ree3franc et explore les jeux, créations et avantages à venir.",
    "/podium": "Podium ree3franc : le classement de la communauté, les meilleurs scores et les membres les plus actifs.",
    "/profil": "Espace client ree3franc : profil, préférences, favoris et paramètres de compte utilisateur.",
    "/login": "Connexion ree3franc : accès sécurisé à votre compte, à vos favoris et à vos services personnalisés.",
    "/nous-ecrire": "Support client et assistance technique pour la communauté ree3franc.",
    "/legals": "Informations légales et politique de confidentialité dédiées à ree3franc.",
  },
  en: {
    "/": "ree3franc home page.",
    "/moments": "Explore ree3franc Anime Moments: curated scenes, new releases and discoveries from your favorite worlds.",
    "/monde": "Discover the ree3franc world.",
    "/magasin": "Shop anime posters, collectibles and apparel at ree3franc.",
    "/selection": "Browse the ree3franc anime selection with show pages, trailers and search for series and films.",
    "/prochainement": "Track upcoming anime releases on ree3franc with episode and season countdowns.",
    "/cinema": "ree3franc: anime films, series and streaming.",
    "/actus": "Anime news and the latest ree3franc updates.",
    "/studio-ia": "Prepare your Game Station with the ree3franc AI Studio and explore upcoming games, creations and benefits.",
    "/podium": "The ree3franc ranking podium.",
    "/profil": "Your ree3franc account area: profile, preferences, favorites and account settings.",
    "/login": "Sign in to ree3franc securely to access your account, favorites and personalized services.",
    "/nous-ecrire": "Customer support and technical assistance for the ree3franc community.",
    "/legals": "Legal information and privacy policy for ree3franc.",
  },
  es: {
    "/": "Página de inicio de ree3franc.",
    "/moments": "Descubre los Moments Anime de ree3franc: selecciones, escenas destacadas, novedades y descubrimientos de tus mundos favoritos.",
    "/monde": "Descubre el mundo de ree3franc.",
    "/magasin": "Compra pósteres, coleccionables y ropa anime en ree3franc.",
    "/selection": "Explora la selección anime de ree3franc con fichas, tráilers y búsqueda de series y películas.",
    "/prochainement": "Sigue los próximos estrenos anime en ree3franc con cuentas atrás de episodios y temporadas.",
    "/cinema": "ree3franc: películas, series y streaming de anime.",
    "/actus": "Noticias anime y las últimas novedades de ree3franc.",
    "/studio-ia": "Prepara tu Game Station con el Estudio IA de ree3franc y descubre próximos juegos, creaciones y ventajas.",
    "/podium": "El ranking de ree3franc.",
    "/profil": "Tu espacio de cliente ree3franc: perfil, preferencias, favoritos y configuración de la cuenta.",
    "/login": "Inicia sesión en ree3franc para acceder de forma segura a tu cuenta, favoritos y servicios personalizados.",
    "/nous-ecrire": "Soporte al cliente y asistencia técnica para la comunidad de ree3franc.",
    "/legals": "Información legal y política de privacidad de ree3franc.",
  },
  de: {
    "/": "Startseite von ree3franc.",
    "/moments": "Entdecke die Anime-Momente von ree3franc: Auswahl, besondere Szenen, Neuheiten und Entdeckungen aus deinen Lieblingswelten.",
    "/monde": "Entdecke die Welt von ree3franc.",
    "/magasin": "Anime-Poster, Sammlerstücke und Kleidung im ree3franc Shop.",
    "/selection": "Durchsuche die Anime-Auswahl von ree3franc mit Serienseiten, Trailern und Filmen.",
    "/prochainement": "Verfolge kommende Anime-Veröffentlichungen auf ree3franc mit Countdowns für Episoden und Staffeln.",
    "/cinema": "ree3franc: Anime-Filme, Serien und Streaming.",
    "/actus": "Anime-News und aktuelle Neuigkeiten von ree3franc.",
    "/studio-ia": "Bereite deine Game Station mit dem KI-Studio von ree3franc vor und entdecke kommende Spiele, Kreationen und Vorteile.",
    "/podium": "Das ree3franc-Ranking.",
    "/profil": "Dein ree3franc-Kundenbereich: Profil, Einstellungen, Favoriten und Kontodaten.",
    "/login": "Sicher bei ree3franc anmelden und auf Konto, Favoriten und personalisierte Dienste zugreifen.",
    "/nous-ecrire": "Kundensupport und technische Hilfe für die ree3franc-Community.",
    "/legals": "Rechtliche Informationen und Datenschutzrichtlinie von ree3franc.",
  },
  it: {
    "/": "Homepage di ree3franc.",
    "/moments": "Scopri i Moments Anime di ree3franc: selezioni, scene memorabili, novità e scoperte dai tuoi mondi preferiti.",
    "/monde": "Scopri il mondo di ree3franc.",
    "/magasin": "Acquista poster, articoli da collezione e abbigliamento anime su ree3franc.",
    "/selection": "Esplora la selezione anime di ree3franc con schede, trailer e ricerca di serie e film.",
    "/prochainement": "Segui le prossime uscite anime su ree3franc con il conto alla rovescia di episodi e stagioni.",
    "/cinema": "ree3franc: film, serie e streaming anime.",
    "/actus": "News anime e ultime novità di ree3franc.",
    "/studio-ia": "Prepara la tua Game Station con lo Studio IA di ree3franc e scopri giochi, creazioni e vantaggi in arrivo.",
    "/podium": "La classifica di ree3franc.",
    "/profil": "La tua area cliente ree3franc: profilo, preferenze, preferiti e impostazioni dell'account.",
    "/login": "Accedi a ree3franc in modo sicuro per usare account, preferiti e servizi personalizzati.",
    "/nous-ecrire": "Assistenza clienti e supporto tecnico per la community di ree3franc.",
    "/legals": "Informazioni legali e politica sulla privacy di ree3franc.",
  },
  pt: {
    "/": "Página inicial da ree3franc.",
    "/moments": "Descubra os Moments Anime da ree3franc: seleções, cenas marcantes, novidades e descobertas dos seus universos favoritos.",
    "/monde": "Descubra o mundo da ree3franc.",
    "/magasin": "Compre pôsteres, colecionáveis e roupas anime na ree3franc.",
    "/selection": "Explore a seleção de anime da ree3franc com fichas, trailers e pesquisa de séries e filmes.",
    "/prochainement": "Acompanhe os próximos lançamentos de anime na ree3franc com contagens regressivas de episódios e temporadas.",
    "/cinema": "ree3franc: filmes, séries e streaming de anime.",
    "/actus": "Notícias de anime e as últimas novidades da ree3franc.",
    "/studio-ia": "Prepare sua Game Station com o Estúdio IA da ree3franc e explore jogos, criações e benefícios futuros.",
    "/podium": "O ranking da ree3franc.",
    "/profil": "Sua área de cliente ree3franc: perfil, preferências, favoritos e configurações da conta.",
    "/login": "Entre na ree3franc com segurança para acessar sua conta, favoritos e serviços personalizados.",
    "/nous-ecrire": "Atendimento ao cliente e suporte técnico para a comunidade ree3franc.",
    "/legals": "Informações legais e política de privacidade da ree3franc.",
  },
  ja: {
    "/": "ree3francのホームページ。",
    "/moments": "ree3francのアニメモーメントで、お気に入りの世界の名場面、セレクション、新作を発見しましょう。",
    "/monde": "ree3francの世界を発見しましょう。",
    "/magasin": "ree3francでアニメポスター、コレクション、アパレルを購入できます。",
    "/selection": "ree3francのアニメセレクションで、作品情報、予告編、シリーズや映画を検索できます。",
    "/prochainement": "ree3francで今後配信されるアニメを、エピソードやシーズンのカウントダウンとともに確認できます。",
    "/cinema": "ree3franc：アニメ映画、シリーズ、ストリーミング。",
    "/actus": "アニメニュースとree3francの最新情報。",
    "/studio-ia": "ree3francのAIスタジオでGame Stationを準備し、今後のゲームや作品、特典を探索しましょう。",
    "/podium": "ree3francのランキング。",
    "/profil": "ree3francの会員ページ：プロフィール、設定、お気に入り、アカウント管理。",
    "/login": "ree3francに安全にログインして、アカウント、お気に入り、パーソナルサービスを利用しましょう。",
    "/nous-ecrire": "ree3francコミュニティ向けのカスタマーサポートと技術サポート。",
    "/legals": "ree3francの法的情報とプライバシーポリシー。",
  },
  zh: {
    "/": "ree3franc首页。",
    "/moments": "探索 ree3franc 动漫时刻：精选内容、精彩场景、新作以及你喜爱世界中的新发现。",
    "/monde": "探索 ree3franc 的世界。",
    "/magasin": "在 ree3franc 购买动漫海报、收藏品和服饰。",
    "/selection": "浏览 ree3franc 动漫精选，查看作品信息、预告片并搜索系列和电影。",
    "/prochainement": "在 ree3franc 关注即将上线的动漫，并查看剧集和季度倒计时。",
    "/cinema": "ree3franc：动漫电影、系列和流媒体。",
    "/actus": "动漫新闻与 ree3franc 最新动态。",
    "/studio-ia": "使用 ree3franc AI 工作室准备你的 Game Station，探索即将推出的游戏、作品和福利。",
    "/podium": "ree3franc 排行榜。",
    "/profil": "你的 ree3franc 用户空间：个人资料、偏好、收藏和账户设置。",
    "/login": "安全登录 ree3franc，访问你的账户、收藏和个性化服务。",
    "/nous-ecrire": "为 ree3franc 社区提供客户支持和技术协助。",
    "/legals": "ree3franc 法律信息与隐私政策。",
  },
};

// Titles use " : " as separator (never em-dash). Homepage title matches the
// exact wording requested by the brand.
const TITLES: Record<BaseLocale, Record<RouteKey, string>> = {
  fr: {
    "/": "Central ree3franc",
    "/moments": "Moments Anime : sélections et nouveautés | ree3franc",
    "/monde": "Monde ree3franc",
    "/magasin": "Magasin ree3franc",
    "/selection": "Sélection anime : séries et films | ree3franc",
    "/prochainement": "Prochainement : sorties anime | ree3franc",
    "/cinema": "Cinéma ree3franc : films, séries et animés",
    "/actus": "Actus nouveautés | ree3franc",
    "/studio-ia": "Studio IA et Game Station | ree3franc",
    "/podium": "Podium ree3franc",
    "/profil": "Espace client : Profil ree3franc",
    "/login": "Connexion : Compte ree3franc",
    "/nous-ecrire": "Support client ree3franc",
    "/legals": "Informations légales | ree3franc",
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
  for (const r of ROUTES) {
    if ((BASE_LOCALES as readonly string[]).includes(locale)) {
      out[r] = { title: TITLES[locale as BaseLocale][r], description: ROUTE_DESCRIPTIONS[locale as BaseLocale][r] };
    } else {
      const [title, description] = EXTRA_SEO[locale as ExtraLocale][r];
      out[r] = { title, description };
    }
  }
  return out;
}

export const SEO_I18N = Object.fromEntries(
  SUPPORTED_LOCALES.map((l) => [l, buildLocale(l)]),
) as Record<Locale, Record<RouteKey, Meta>>;

export const HREFLANG_MAP = Object.fromEntries(SUPPORTED_LOCALES.map((l) => [l, l])) as Record<Locale, string>;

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
