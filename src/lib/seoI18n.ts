// SEO i18n dictionary — controls the title / description / og:* that Google
// serves in the SERP snippet for each supported UI language. Selection is
// driven by `?hl=<code>` (explicit) or `navigator.language` (implicit).

import { EXTRA_LOCALES, EXTRA_SEO, type ExtraLocale } from "./seoI18nExtra";
import { pageCopy } from "./pageCopy";
import { PARTNER_LABELS } from "./serviceLinks";
import {
  BASE_LOCALES,
  DEFAULT_LOCALE,
  type BaseLocale,
  type Locale,
} from "./locales";

export { BASE_LOCALES, DEFAULT_LOCALE };
export type { Locale, BaseLocale };
export type { ExtraLocale } from "./seoI18nExtra";

export const SUPPORTED_LOCALES = [...BASE_LOCALES, ...EXTRA_LOCALES] as const;

export type RouteKey =
  | "/"
  | "/moments"
  | "/monde"
  | "/magasin"
  | "/hub-gare"
  | "/selection"
  | "/prochainement"
  | "/trailers"
  | "/cinema"
  | "/actus"
  | "/studio-ia"
  | "/podium"
  | "/profil"
  | "/login"
  | "/connexion"
  | "/reset-password"
  | "/nous-ecrire"
  | "/thematiques"
  | "/partenaires"
  | "/legals";

export const ROUTES: RouteKey[] = [
  "/",
  "/moments",
  "/monde",
  "/magasin",
  "/hub-gare",
  "/selection",
  "/prochainement",
  "/trailers",
  "/cinema",
  "/actus",
  "/studio-ia",
  "/podium",
  "/profil",
  "/login",
  "/connexion",
  "/nous-ecrire",
  "/thematiques",
  "/partenaires",
  "/legals",
];

type Meta = { title: string; description: string };
type BaseSeoRoute = Exclude<RouteKey, "/thematiques" | "/partenaires" | "/connexion" | "/hub-gare" | "/reset-password" | "/trailers">;

const TRAILER_PAGE_META: Record<Locale, Meta> = {
  fr: { title: "Trailers, Shorts et vidéos verticales | Central 20158", description: "Retrouvez les bandes-annonces, Shorts et vidéos verticales importés automatiquement depuis les chaînes officielles." },
  en: { title: "Trailers, Shorts and vertical videos | Central 20158", description: "Browse trailers, Shorts and vertical videos automatically imported from official channels." },
  es: { title: "Tráilers, Shorts y vídeos verticales | Central 20158", description: "Descubre tráilers, Shorts y vídeos verticales importados automáticamente desde canales oficiales." },
  de: { title: "Trailer, Shorts und vertikale Videos | Central 20158", description: "Entdecke Trailer, Shorts und vertikale Videos, die automatisch von offiziellen Kanälen importiert werden." },
  it: { title: "Trailer, Shorts e video verticali | Central 20158", description: "Scopri trailer, Shorts e video verticali importati automaticamente dai canali ufficiali." },
  pt: { title: "Trailers, Shorts e vídeos verticais | Central 20158", description: "Descubra trailers, Shorts e vídeos verticais importados automaticamente de canais oficiais." },
  ja: { title: "予告編・Shorts・縦型動画 | Central 20158", description: "公式チャンネルから自動で取り込んだ予告編、Shorts、縦型動画をご覧ください。" },
  zh: { title: "预告片、Shorts 与竖屏视频 | Central 20158", description: "浏览从官方频道自动导入的预告片、Shorts 和竖屏视频。" },
  ko: { title: "예고편, Shorts 및 세로 영상 | Central 20158", description: "공식 채널에서 자동으로 가져온 예고편, Shorts 및 세로 영상을 확인하세요." },
  ar: { title: "إعلانات وShorts وفيديوهات عمودية | Central 20158", description: "تصفّح الإعلانات وShorts والفيديوهات العمودية المستوردة تلقائياً من القنوات الرسمية." },
  hi: { title: "ट्रेलर, Shorts और वर्टिकल वीडियो | Central 20158", description: "आधिकारिक चैनलों से अपने-आप आयात किए गए ट्रेलर, Shorts और वर्टिकल वीडियो देखें।" },
  ru: { title: "Трейлеры, Shorts и вертикальные видео | Central 20158", description: "Смотрите трейлеры, Shorts и вертикальные видео, автоматически импортированные с официальных каналов." },
  tr: { title: "Fragmanlar, Shorts ve dikey videolar | Central 20158", description: "Resmî kanallardan otomatik olarak içe aktarılan fragmanları, Shorts videolarını ve dikey videoları keşfet." },
  nl: { title: "Trailers, Shorts en verticale video's | Central 20158", description: "Bekijk trailers, Shorts en verticale video's die automatisch van officiële kanalen zijn geïmporteerd." },
  pl: { title: "Zwiastuny, Shorts i pionowe filmy | Central 20158", description: "Odkrywaj zwiastuny, Shorts i pionowe filmy automatycznie importowane z oficjalnych kanałów." },
  id: { title: "Trailer, Shorts, dan video vertikal | Central 20158", description: "Jelajahi trailer, Shorts, dan video vertikal yang diimpor otomatis dari kanal resmi." },
  th: { title: "ตัวอย่าง Shorts และวิดีโอแนวตั้ง | Central 20158", description: "รับชมตัวอย่าง Shorts และวิดีโอแนวตั้งที่นำเข้าจากช่องทางการโดยอัตโนมัติ" },
  vi: { title: "Trailer, Shorts và video dọc | Central 20158", description: "Khám phá trailer, Shorts và video dọc được tự động nhập từ các kênh chính thức." },
};

/** Editorial rubric wording only: never apply this to URLs or imported work titles. */
export function cleanRubricSeo(value: string): string {
  return value
    .replace(/bandes?[\s-]+annonces?|répertoire|affiches/gi, "")
    .replace(/[-–—]/g, " ")
    .replace(/\s+([,.:;])/g, "$1")
    .replace(/([,:;])\s*([,:;])/g, "$2")
    .replace(/\s+/g, " ")
    .trim();
}

/** Primary searchable site name; Central 20158 remains a public brand alias. */
export const SITE_BRAND = "gtgwhte.com";

export function cleanSearchMetadata(value: string): string {
  return value.replace(/[|—]/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Home-page title exactly as the owner wrote it: the brand, then the rubric rail.
 * It replaces the older "domain — topics | Central 20158" wording on every locale.
 */
export const HOME_TITLE =
  "GTGWHTE : Films ↴ Séries ↴ Actus ↴ Musique ↴ Vidéos ↴ Magasin ↴ Connexion.";

const HOME_TOPIC: Partial<Record<Locale, string>> & { en: string } = {
  fr: "films, séries, anime, bandes-annonces et actus",
  en: "films, series, anime, trailers and news",
  es: "películas, series, anime, tráileres y noticias",
  de: "Filme, Serien, Anime, Trailer und News",
  it: "film, serie, anime, trailer e notizie",
  pt: "filmes, séries, anime, trailers e notícias",
};

const HOME_DESCRIPTION: Partial<Record<Locale, string>> = {
  fr: "Central 20158 : films, séries et anime, actus anime et manga, musique, vidéos et magasin en ligne : achat, vente et nouveautés.",
  en: "Central 20158: film, series and anime directory, posters, trailers, anime and manga news, music, videos and shop.",
};

// Route-level snippets used by search engines for each service page.
const ROUTE_DESCRIPTIONS: Record<BaseLocale, Record<BaseSeoRoute, string>> = {
  fr: {
    "/": "Central 20158",
    "/moments": "Retrouvez les ^^=^^ de Central 20158 : sélections, scènes marquantes, nouveautés et découvertes autour de vos univers préférés.",
    "/monde": "Explorez le Monde Central 20158 : vidéos anime, formats courts, catalogue et boutique réunis dans un seul univers.",
    "/magasin": "Magasin Central 20158 : boutique en ligne, objets de collection et vêtements pour les fans d'anime et de manga.",
    "/selection": "Parcourez la Sélection Central 20158 : films, séries et anime, nouveautés et recherche par genre.",
    "/prochainement": "Central 20158 : prochaines sorties anime, nouveaux épisodes, saisons à venir et comptes à rebours en direct.",
    "/cinema": "Cinéma Central 20158 : films, séries et animés, langues, sous-titres et recherche par plateforme.",
    "/actus": "Toute l'actualité et les nouveautés Central 20158.",
    "/studio-ia": "Prépare ta Game Station avec le Centralc20158 Central 20158 et explore les jeux, créations et avantages à venir.",
    "/podium": "Classement Central 20158 : le classement de la communauté, les meilleurs scores et les membres les plus actifs.",
    "/profil": "Espace client Central 20158 : profil, préférences, favoris et paramètres de compte utilisateur.",
    "/login": "Connexion Central 20158 : accès sécurisé à votre compte, à vos favoris et à vos services personnalisés.",
    "/nous-ecrire": "Support client et assistance technique pour la communauté Central 20158.",
    "/legals": "Informations légales et politique de confidentialité dédiées à Central 20158.",
  },
  en: {
    "/": "Central 20158",
    "/moments": "Explore Central 20158 Anime Moments: curated scenes, new releases and discoveries from your favorite worlds.",
    "/monde": "Discover the Central 20158 world.",
    "/magasin": "Shop anime posters, collectibles and apparel at Central 20158.",
    "/selection": "Browse the Central 20158 anime selection with show pages, trailers and search for series and films.",
    "/prochainement": "Track upcoming anime releases on Central 20158 with episode and season countdowns.",
    "/cinema": "Central 20158: anime films, series and streaming.",
    "/actus": "Anime news and the latest Central 20158 updates.",
    "/studio-ia": "Prepare your Game Station with the Central 20158 AI Studio and explore upcoming games, creations and benefits.",
    "/podium": "The Central 20158 rankings.",
    "/profil": "Your Central 20158 account area: profile, preferences, favorites and account settings.",
    "/login": "Sign in or create a Central 20158 account to access your profile, favorites and personalized services.",
    "/nous-ecrire": "Customer support and technical assistance for the Central 20158 community.",
    "/legals": "Legal information and privacy policy for Central 20158.",
  },
  es: {
    "/": "Central 20158",
    "/moments": "Descubre los ^^=^^ de Central 20158: selecciones, escenas destacadas, novedades y descubrimientos de tus mundos favoritos.",
    "/monde": "Descubre el mundo de Central 20158.",
    "/magasin": "Compra pósteres, coleccionables y ropa anime en Central 20158.",
    "/selection": "Explora la selección anime de Central 20158 con fichas, tráilers y búsqueda de series y películas.",
    "/prochainement": "Sigue los próximos estrenos anime en Central 20158 con cuentas atrás de episodios y temporadas.",
    "/cinema": "Central 20158: películas, series y streaming de anime.",
    "/actus": "Noticias anime y las últimas novedades de Central 20158.",
    "/studio-ia": "Prepara tu Game Station con el Estudio IA de Central 20158 y descubre próximos juegos, creaciones y ventajas.",
    "/podium": "El ranking de Central 20158.",
    "/profil": "Tu espacio de cliente Central 20158: perfil, preferencias, favoritos y configuración de la cuenta.",
    "/login": "Inicia sesión en Central 20158 para acceder de forma segura a tu cuenta, favoritos y servicios personalizados.",
    "/nous-ecrire": "Soporte al cliente y asistencia técnica para la comunidad de Central 20158.",
    "/legals": "Información legal y política de privacidad de Central 20158.",
  },
  de: {
    "/": "Zentrale 20158",
    "/moments": "Entdecke die Anime-Momente von Central 20158: Auswahl, besondere Szenen, Neuheiten und Entdeckungen aus deinen Lieblingswelten.",
    "/monde": "Entdecke die Welt von Central 20158.",
    "/magasin": "Anime-Poster, Sammlerstücke und Kleidung im Central 20158 Shop.",
    "/selection": "Durchsuche die Anime-Auswahl von Central 20158 mit Serienseiten, Trailern und Filmen.",
    "/prochainement": "Verfolge kommende Anime-Veröffentlichungen auf Central 20158 mit Countdowns für Episoden und Staffeln.",
    "/cinema": "Central 20158: Anime-Filme, Serien und Streaming.",
    "/actus": "Anime-News und aktuelle Neuigkeiten von Central 20158.",
    "/studio-ia": "Bereite deine Game Station mit dem KI-Studio von Central 20158 vor und entdecke kommende Spiele, Kreationen und Vorteile.",
    "/podium": "Das Central 20158-Ranking.",
    "/profil": "Dein Central 20158-Kundenbereich: Profil, Einstellungen, Favoriten und Kontodaten.",
    "/login": "Sicher bei Central 20158 anmelden und auf Konto, Favoriten und personalisierte Dienste zugreifen.",
    "/nous-ecrire": "Kundensupport und technische Hilfe für die Central 20158-Community.",
    "/legals": "Rechtliche Informationen und Datenschutzrichtlinie von Central 20158.",
  },
  it: {
    "/": "Centrale 20158",
    "/moments": "Scopri i ^^=^^ di Central 20158: selezioni, scene memorabili, novità e scoperte dai tuoi mondi preferiti.",
    "/monde": "Scopri il mondo di Central 20158.",
    "/magasin": "Acquista poster, articoli da collezione e abbigliamento anime su Central 20158.",
    "/selection": "Esplora la selezione anime di Central 20158 con schede, trailer e ricerca di serie e film.",
    "/prochainement": "Segui le prossime uscite anime su Central 20158 con il conto alla rovescia di episodi e stagioni.",
    "/cinema": "Central 20158: film, serie e streaming anime.",
    "/actus": "News anime e ultime novità di Central 20158.",
    "/studio-ia": "Prepara la tua Game Station con lo Centralc20158 di Central 20158 e scopri giochi, creazioni e vantaggi in arrivo.",
    "/podium": "La classifica di Central 20158.",
    "/profil": "La tua area cliente Central 20158: profilo, preferenze, preferiti e impostazioni dell'account.",
    "/login": "Accedi a Central 20158 in modo sicuro per usare account, preferiti e servizi personalizzati.",
    "/nous-ecrire": "Assistenza clienti e supporto tecnico per la community di Central 20158.",
    "/legals": "Informazioni legali e politica sulla privacy di Central 20158.",
  },
  pt: {
    "/": "Central 20158",
    "/moments": "Descubra os ^^=^^ da Central 20158: seleções, cenas marcantes, novidades e descobertas dos seus universos favoritos.",
    "/monde": "Descubra o mundo da Central 20158.",
    "/magasin": "Compre pôsteres, colecionáveis e roupas anime na Central 20158.",
    "/selection": "Explore a seleção de anime da Central 20158 com fichas, trailers e pesquisa de séries e filmes.",
    "/prochainement": "Acompanhe os próximos lançamentos de anime na Central 20158 com contagens regressivas de episódios e temporadas.",
    "/cinema": "Central 20158: filmes, séries e streaming de anime.",
    "/actus": "Notícias de anime e as últimas novidades da Central 20158.",
    "/studio-ia": "Prepare sua Game Station com o Estúdio IA da Central 20158 e explore jogos, criações e benefícios futuros.",
    "/podium": "O ranking da Central 20158.",
    "/profil": "Sua área de cliente Central 20158: perfil, preferências, favoritos e configurações da conta.",
    "/login": "Entre na Central 20158 com segurança para acessar sua conta, favoritos e serviços personalizados.",
    "/nous-ecrire": "Atendimento ao cliente e suporte técnico para a comunidade Central 20158.",
    "/legals": "Informações legais e política de privacidade da Central 20158.",
  },
  ja: {
    "/": "セントラル 20158",
    "/moments": "Central 20158のアニメモーメントで、お気に入りの世界の名場面、セレクション、新作を発見しましょう。",
    "/monde": "Central 20158の世界を発見しましょう。",
    "/magasin": "Central 20158でアニメポスター、コレクション、アパレルを購入できます。",
    "/selection": "Central 20158のアニメセレクションで、作品情報、予告編、シリーズや映画を検索できます。",
    "/prochainement": "Central 20158で今後配信されるアニメを、エピソードやシーズンのカウントダウンとともに確認できます。",
    "/cinema": "Central 20158：アニメ映画、シリーズ、ストリーミング。",
    "/actus": "アニメニュースとCentral 20158の最新情報。",
    "/studio-ia": "Central 20158のAIスタジオでGame Stationを準備し、今後のゲームや作品、特典を探索しましょう。",
    "/podium": "Central 20158のランキング。",
    "/profil": "Central 20158の会員ページ：プロフィール、設定、お気に入り、アカウント管理。",
    "/login": "Central 20158に安全にログインして、アカウント、お気に入り、パーソナルサービスを利用しましょう。",
    "/nous-ecrire": "Central 20158コミュニティ向けのカスタマーサポートと技術サポート。",
    "/legals": "Central 20158の法的情報とプライバシーポリシー。",
  },
  zh: {
    "/": "中心 20158",
    "/moments": "探索 Central 20158 动漫时刻：精选内容、精彩场景、新作以及你喜爱世界中的新发现。",
    "/monde": "探索 Central 20158 的世界。",
    "/magasin": "在 Central 20158 购买动漫海报、收藏品和服饰。",
    "/selection": "浏览 Central 20158 动漫精选，查看作品信息、预告片并搜索系列和电影。",
    "/prochainement": "在 Central 20158 关注即将上线的动漫，并查看剧集和季度倒计时。",
    "/cinema": "Central 20158：动漫电影、系列和流媒体。",
    "/actus": "动漫新闻与 Central 20158 最新动态。",
    "/studio-ia": "使用 Central 20158 AI 工作室准备你的 Game Station，探索即将推出的游戏、作品和福利。",
    "/podium": "Central 20158 排行榜。",
    "/profil": "你的 Central 20158 用户空间：个人资料、偏好、收藏和账户设置。",
    "/login": "安全登录 Central 20158，访问你的账户、收藏和个性化服务。",
    "/nous-ecrire": "为 Central 20158 社区提供客户支持和技术协助。",
    "/legals": "Central 20158 法律信息与隐私政策。",
  },
};

// Titles use " : " as separator (never em-dash). Homepage title matches the
// exact wording requested by the brand.
const TITLES: Record<BaseLocale, Record<BaseSeoRoute, string>> = {
  fr: {
"/": "Central 20158 | Central 20158",
    "/moments": "^^=^^ : sélections et nouveautés | Central 20158",
    "/monde": "Monde Central 20158",
    "/magasin": "Magasin Central 20158",
    "/selection": "Sélection anime : séries et films | Central 20158",
    "/prochainement": "Bientôt ↴ Nouveautés ↴ Calendrier anime | Central 20158",
    "/cinema": "Cinéma Central 20158 : films, séries et animés",
    "/actus": "Actus nouveautés | Central 20158",
    "/studio-ia": "Centralc20158 et Game Station | Central 20158",
    "/podium": "Classement Central 20158",
    "/profil": "Espace client : Profil Central 20158",
    "/login": "Connexion : Compte Central 20158",
    "/nous-ecrire": "Support client Central 20158",
    "/legals": "Informations légales | Central 20158",
  },
  en: {
"/": "Central 20158 | Central 20158",
    "/moments": "Central 20158 : official Central 20158 page",
    "/monde": "Central 20158 World : anime videos, shorts, catalog and shop",
    "/magasin": "Central 20158 Shop : anime posters, collectors and apparel",
    "/selection": "Anime Catalog : 1500+ shows with trailers",
    "/prochainement": "Upcoming Anime : Live release countdown",
    "/cinema": "Cinéma : Central 20158 streaming",
    "/actus": "Anime News : videos, products and manga updates",
    "/studio-ia": "AI Studio and Game Station | Central 20158",
    "/podium": "Rankings : Central 20158",
    "/profil": "Client Area : Central 20158 profile",
    "/login": "Sign in or create an account | Central 20158",
    "/nous-ecrire": "Contact | Central 20158",
    "/legals": "Legal notice | Central 20158",
  },
  es: {
"/": "Central 20158 | Central 20158",
    "/moments": "Central 20158 : página oficial Central 20158",
    "/monde": "Mundo Central 20158 : vídeos anime, shorts, catálogo y tienda",
    "/magasin": "Tienda Central 20158 : pósteres, coleccionables y ropa anime",
    "/selection": "Catálogo Anime : 1500+ series con tráilers",
    "/prochainement": "Próximos anime : cuenta atrás en directo",
    "/cinema": "Cinéma : Central 20158 streaming",
    "/actus": "Noticias Anime : novedades de vídeos, productos y manga",
    "/studio-ia": "Estudio IA y Game Station | Central 20158",
    "/podium": "Palmarés : clasificación Central 20158",
    "/profil": "Área cliente : perfil Central 20158",
    "/login": "Iniciar sesión : cuenta Central 20158",
    "/nous-ecrire": "Contacto | Central 20158",
    "/legals": "Aviso legal | Central 20158",
  },
  de: {
"/": "Zentrale 20158 | Central 20158",
    "/moments": "Central 20158 : offizielle Central 20158-Seite",
    "/monde": "Central 20158-Welt : Anime-Videos, Shorts, Katalog und Shop",
    "/magasin": "Central 20158 Shop : Anime-Poster, Sammlerstuecke und Kleidung",
    "/selection": "Anime-Katalog : 1500+ Serien mit Trailern",
    "/prochainement": "Kommende Anime : Live-Countdown",
    "/cinema": "Cinéma : Central 20158 Streaming",
    "/actus": "Anime News : Videos, Produkte und Manga Updates",
    "/studio-ia": "KI-Studio und Game Station | Central 20158",
    "/podium": "Rangliste : Central 20158",
    "/profil": "Kundenbereich : Central 20158 Profil",
    "/login": "Anmeldung : Central 20158 Konto",
    "/nous-ecrire": "Kontakt | Central 20158",
    "/legals": "Impressum | Central 20158",
  },
  it: {
"/": "Centrale 20158 | Central 20158",
    "/moments": "Central 20158 : pagina ufficiale Central 20158",
    "/monde": "Mundo Central 20158 : video anime, shorts, catalogo e shop",
    "/magasin": "Shop Central 20158 : poster, collector e abbigliamento anime",
    "/selection": "Catalogo Anime : 1500+ serie con trailer",
    "/prochainement": "Anime in arrivo : countdown live",
    "/cinema": "Cinéma : Central 20158 streaming",
    "/actus": "News Anime : novità video, prodotti e manga",
    "/studio-ia": "Centralc20158 e Game Station | Central 20158",
    "/podium": "Classifica : Central 20158",
    "/profil": "Area cliente : profilo Central 20158",
    "/login": "Accesso : account Central 20158",
    "/nous-ecrire": "Contatti | Central 20158",
    "/legals": "Note legali | Central 20158",
  },
  pt: {
"/": "Central 20158 | Central 20158",
    "/moments": "Central 20158 : página oficial Central 20158",
    "/monde": "Mundo Central 20158 : vídeos anime, shorts, catálogo e loja",
    "/magasin": "Loja Central 20158 : pôsteres, colecionáveis e roupas anime",
    "/selection": "Catálogo Anime : 1500+ séries com trailers",
    "/prochainement": "Próximos anime : contagem regressiva ao vivo",
    "/cinema": "Cinéma : Central 20158 streaming",
    "/actus": "Notícias Anime : novidades de vídeos, produtos e manga",
    "/studio-ia": "Estúdio de IA e Game Station | Central 20158",
    "/podium": "Classificação : Central 20158",
    "/profil": "Área do cliente : perfil Central 20158",
    "/login": "Entrar : conta Central 20158",
    "/nous-ecrire": "Contato | Central 20158",
    "/legals": "Aviso legal | Central 20158",
  },
  ja: {
"/": "セントラル 20158 | Central 20158",
    "/moments": "Central 20158 : Central 20158 公式ページ",
    "/monde": "Central 20158の世界 : アニメ動画、ショート、カタログ、ショップ",
    "/magasin": "Central 20158 ショップ : アニメポスター・コレクション・アパレル",
    "/selection": "アニメカタログ : 1500本以上・予告編付き",
    "/prochainement": "配信予定アニメ : ライブ カウントダウン",
    "/cinema": "Cinéma : Central 20158 配信",
    "/actus": "アニメニュース : 動画・商品・マンガ最新情報",
    "/studio-ia": "AIスタジオとゲームステーション | Central 20158",
    "/podium": "Central 20158 ランキング",
    "/profil": "会員ページ : Central 20158 プロフィール",
    "/login": "ログイン : Central 20158 アカウント",
    "/nous-ecrire": "お問い合わせ | Central 20158",
    "/legals": "法的通知 | Central 20158",
  },
  zh: {
"/": "中心 20158 | Central 20158",
    "/moments": "Central 20158 : Central 20158 官方页面",
    "/monde": "Central 20158宇宙 : 动漫视频、短片、目录与商店",
    "/magasin": "Central 20158 商店 : 动漫海报、收藏品与服饰",
    "/selection": "动漫目录 : 1500+ 部作品含预告",
    "/prochainement": "即将上线动漫 : 实时倒计时",
    "/cinema": "Cinéma : Central 20158 流媒体",
    "/actus": "动漫新闻 : 视频、商品与漫画更新",
    "/studio-ia": "AI 工作室与游戏空间 | Central 20158",
    "/podium": "Central 20158 排行榜",
    "/profil": "用户空间 : Central 20158 个人资料",
    "/login": "登录 : Central 20158 账户",
    "/nous-ecrire": "联系我们 | Central 20158",
    "/legals": "法律声明 | Central 20158",
  },
};

function buildLocale(locale: Locale): Record<RouteKey, Meta> {
  const out = {} as Record<RouteKey, Meta>;
  for (const r of ROUTES) {
    if (r === "/trailers") {
      out[r] = TRAILER_PAGE_META[locale];
      continue;
    }
    if (r === "/hub-gare") {
      out[r] = {
        title: "Gare Centrale | Central 20158",
        description: locale === "fr"
          ? "Explorez la Gare Centrale Central 20158 : gare, ville et quai littoral réunis dans un monde interactif à navigation libre."
          : `Gare Centrale Central 20158 — ${pageCopy(locale).homeIntro}`,
      };
      continue;
    }
    if (r === "/connexion") {
      out[r] = locale === "fr"
        ? { title: "Connexion ↴ Inscription ↴ Compte | Central 20158", description: "Central 20158 : connexion, inscription, profil, favoris et accès sécurisé à vos services." }
        : (BASE_LOCALES as readonly string[]).includes(locale)
          ? { title: TITLES[locale as BaseLocale]["/login"], description: ROUTE_DESCRIPTIONS[locale as BaseLocale]["/login"] }
          : { title: EXTRA_SEO[locale as ExtraLocale]["/login"][0], description: EXTRA_SEO[locale as ExtraLocale]["/login"][1] };
      continue;
    }
    if (r === "/partenaires") {
      out[r] = { title: `${PARTNER_LABELS[locale]} | Central 20158`, description: `${PARTNER_LABELS[locale]} : Central 20158 — ${pageCopy(locale).homeIntro}` };
      continue;
    }
    if (r === "/thematiques") {
      const copy = pageCopy(locale);
      out[r] = { title: `${copy.industryTitle} | Central 20158`, description: copy.industryIntro };
      continue;
    }
    if (r === "/reset-password") {
      out[r] = { title: "Nouveau mot de passe | Central 20158", description: "Choisissez un nouveau mot de passe pour votre compte Central 20158." };
      continue;
    }
    if ((BASE_LOCALES as readonly string[]).includes(locale)) {
      const baseRoute = r as BaseSeoRoute;
      out[r] = { title: TITLES[locale as BaseLocale][baseRoute], description: ROUTE_DESCRIPTIONS[locale as BaseLocale][baseRoute] };
    } else {
      const [title, description] = EXTRA_SEO[locale as ExtraLocale][r as BaseSeoRoute];
      out[r] = { title, description };
    }
  }
  for (const route of ROUTES) {
    const meta = out[route];
    const topic = meta.title.replace(/Central\s*20158/g, "").replace(/^\s*[|:—]\s*|\s*[|:—]\s*$/g, "").trim();
    const home = route === "/";
    out[route] = {
      // The primary domain (animeofficiel.com) names every page so brand searches
      // match it; legacy names (ree-3, ree3franc, Lovanet) remain secondary aliases.
      title: home
        ? HOME_TITLE
        : cleanRubricSeo(`${topic || HOME_TOPIC[locale] || HOME_TOPIC.en} | ${SITE_BRAND} | Central 20158`),
      description: home
        ? cleanRubricSeo(`${(HOME_DESCRIPTION[locale] ?? out["/selection"].description).replace(/\s*[.。]?\s*$/, "")}. ${SITE_BRAND}`)
        : cleanRubricSeo(`${meta.description.replace(/\s*[.。]?\s*$/, "")}. ${SITE_BRAND}`),
    };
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
  if (key === "/reset-password") return key;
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
