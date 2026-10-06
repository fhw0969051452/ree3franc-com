import type { Locale } from "@/lib/seoI18n";

type Copy = {
  homeTitle: string;
  homeIntro: string;
  industryLabel: string;
  industryTitle: string;
  industryIntro: string;
  topics: [string, string][];
};

const topics = (anime: string, manga: string, cinema: string, gaming: string, culture: string): [string, string][] => [
  [anime, `${anime} : séries, nouveautés, bandes-annonces, doublages et sous-titres.`],
  [manga, `${manga} : œuvres, éditions, adaptations et objets de collection.`],
  [cinema, `${cinema} : films, séries, sorties et plateformes de diffusion.`],
  [gaming, `${gaming} : jeux vidéo, univers interactifs et culture numérique.`],
  [culture, `${culture} : tendances, créations, musique, mode et communautés.`],
];

export const PAGE_COPY: Record<Locale, Copy> = {
  fr:{homeTitle:"Central 20158 : anime, manga, cinéma et gaming",homeIntro:"Explorez les bandes-annonces, nouveautés, sélections, actualités et créations de Central 20158.",industryLabel:"Thématiques",industryTitle:"Anime, manga, cinéma, gaming et pop culture",industryIntro:"Un guide clair des univers couverts par Central 20158, avec un accès direct aux contenus, sorties et sélections.",topics:topics("Anime","Manga","Cinéma et séries","Gaming","Pop culture")},
  en:{homeTitle:"Central 20158: anime, manga, cinema and gaming",homeIntro:"Explore trailers, new releases, selections, news and creations from Central 20158.",industryLabel:"Topics",industryTitle:"Anime, manga, cinema, gaming and pop culture",industryIntro:"A clear guide to the worlds covered by Central 20158, with direct access to content, releases and selections.",topics:topics("Anime","Manga","Movies and series","Gaming","Pop culture")},
  es:{homeTitle:"Central 20158: anime, manga, cine y gaming",homeIntro:"Explora tráileres, novedades, selecciones, noticias y creaciones de Central 20158.",industryLabel:"Temas",industryTitle:"Anime, manga, cine, gaming y cultura pop",industryIntro:"Una guía clara de los universos de Central 20158 con acceso directo a contenidos y estrenos.",topics:topics("Anime","Manga","Cine y series","Gaming","Cultura pop")},
  de:{homeTitle:"Central 20158: Anime, Manga, Kino und Gaming",homeIntro:"Entdecke Trailer, Neuheiten, Auswahlen, Nachrichten und Kreationen von Central 20158.",industryLabel:"Themen",industryTitle:"Anime, Manga, Kino, Gaming und Popkultur",industryIntro:"Ein klarer Leitfaden zu den Welten von Central 20158 mit direktem Zugang zu Inhalten und Neuheiten.",topics:topics("Anime","Manga","Filme und Serien","Gaming","Popkultur")},
  it:{homeTitle:"Central 20158: anime, manga, cinema e gaming",homeIntro:"Esplora trailer, novità, selezioni, notizie e creazioni di Central 20158.",industryLabel:"Temi",industryTitle:"Anime, manga, cinema, gaming e cultura pop",industryIntro:"Una guida chiara agli universi di Central 20158 con accesso diretto a contenuti e uscite.",topics:topics("Anime","Manga","Cinema e serie","Gaming","Cultura pop")},
  pt:{homeTitle:"Central 20158: anime, mangá, cinema e gaming",homeIntro:"Explore trailers, novidades, seleções, notícias e criações da Central 20158.",industryLabel:"Temas",industryTitle:"Anime, mangá, cinema, gaming e cultura pop",industryIntro:"Um guia claro dos universos da Central 20158 com acesso direto a conteúdos e lançamentos.",topics:topics("Anime","Mangá","Cinema e séries","Gaming","Cultura pop")},
  ja:{homeTitle:"セントラル 20158：アニメ・漫画・映画・ゲーム",homeIntro:"セントラル 20158 の予告編、新作、セレクション、ニュース、クリエーションを探索できます。",industryLabel:"テーマ",industryTitle:"アニメ・漫画・映画・ゲーム・ポップカルチャー",industryIntro:"セントラル 20158 が扱う世界を、作品、最新情報、セレクションへ直接つながる形で紹介します。",topics:topics("アニメ","漫画","映画・シリーズ","ゲーム","ポップカルチャー")},
  zh:{homeTitle:"中心 20158：动漫、漫画、影视与游戏",homeIntro:"探索中心 20158 的预告片、新作、精选、新闻与创作。",industryLabel:"主题",industryTitle:"动漫、漫画、影视、游戏与流行文化",industryIntro:"清晰了解中心 20158 涵盖的领域，并直接访问内容、新作与精选。",topics:topics("动漫","漫画","电影与剧集","游戏","流行文化")},
  ko:{homeTitle:"센트럴 20158: 애니메이션, 만화, 영화와 게임",homeIntro:"센트럴 20158의 예고편, 신작, 추천, 뉴스와 창작물을 살펴보세요.",industryLabel:"주제",industryTitle:"애니메이션, 만화, 영화, 게임과 대중문화",industryIntro:"센트럴 20158이 다루는 세계와 콘텐츠, 신작, 추천을 한곳에서 안내합니다.",topics:topics("애니메이션","만화","영화와 시리즈","게임","대중문화")},
  ar:{homeTitle:"سنترال 20158: الأنمي والمانغا والسينما والألعاب",homeIntro:"استكشف الإعلانات والإصدارات والمختارات والأخبار وإبداعات سنترال 20158.",industryLabel:"المواضيع",industryTitle:"الأنمي والمانغا والسينما والألعاب والثقافة الشعبية",industryIntro:"دليل واضح لعوالم سنترال 20158 مع وصول مباشر إلى المحتوى والإصدارات والمختارات.",topics:topics("الأنمي","المانغا","الأفلام والمسلسلات","الألعاب","الثقافة الشعبية")},
  hi:{homeTitle:"सेंट्रल 20158: एनीमे, मंगा, सिनेमा और गेमिंग",homeIntro:"सेंट्रल 20158 के ट्रेलर, नई रिलीज़, चयन, समाचार और रचनाएँ देखें।",industryLabel:"विषय",industryTitle:"एनीमे, मंगा, सिनेमा, गेमिंग और पॉप संस्कृति",industryIntro:"सेंट्रल 20158 की दुनियाओं, सामग्री, रिलीज़ और चयन की स्पष्ट मार्गदर्शिका।",topics:topics("एनीमे","मंगा","फ़िल्में और सीरीज़","गेमिंग","पॉप संस्कृति")},
  ru:{homeTitle:"Central 20158: аниме, манга, кино и игры",homeIntro:"Смотрите трейлеры, новинки, подборки, новости и проекты Central 20158.",industryLabel:"Темы",industryTitle:"Аниме, манга, кино, игры и поп-культура",industryIntro:"Путеводитель по направлениям Central 20158 с прямым доступом к контенту и новинкам.",topics:topics("Аниме","Манга","Фильмы и сериалы","Игры","Поп-культура")},
  tr:{homeTitle:"Central 20158: anime, manga, sinema ve oyun",homeIntro:"Central 20158 fragmanlarını, yeniliklerini, seçkilerini ve haberlerini keşfedin.",industryLabel:"Konular",industryTitle:"Anime, manga, sinema, oyun ve popüler kültür",industryIntro:"Central 20158 dünyalarına, içeriklere ve yeni çıkışlara doğrudan erişim sağlayan rehber.",topics:topics("Anime","Manga","Film ve diziler","Oyun","Popüler kültür")},
  nl:{homeTitle:"Central 20158: anime, manga, film en gaming",homeIntro:"Ontdek trailers, nieuwe releases, selecties, nieuws en creaties van Central 20158.",industryLabel:"Thema's",industryTitle:"Anime, manga, film, gaming en popcultuur",industryIntro:"Een duidelijke gids voor de werelden van Central 20158 met directe toegang tot content en releases.",topics:topics("Anime","Manga","Films en series","Gaming","Popcultuur")},
  pl:{homeTitle:"Central 20158: anime, manga, kino i gry",homeIntro:"Odkrywaj zwiastuny, premiery, wybory, wiadomości i twórczość Central 20158.",industryLabel:"Tematy",industryTitle:"Anime, manga, kino, gry i popkultura",industryIntro:"Przewodnik po światach Central 20158 z dostępem do treści, premier i wyborów.",topics:topics("Anime","Manga","Filmy i seriale","Gry","Popkultura")},
  id:{homeTitle:"Central 20158: anime, manga, film dan gaming",homeIntro:"Jelajahi trailer, rilisan, pilihan, berita, dan kreasi Central 20158.",industryLabel:"Topik",industryTitle:"Anime, manga, film, gaming dan budaya pop",industryIntro:"Panduan dunia Central 20158 dengan akses langsung ke konten, rilisan, dan pilihan.",topics:topics("Anime","Manga","Film dan serial","Gaming","Budaya pop")},
  th:{homeTitle:"เซ็นทรัล 20158: อนิเมะ มังงะ ภาพยนตร์ และเกม",homeIntro:"สำรวจตัวอย่าง ผลงานใหม่ รายการคัดสรร ข่าว และผลงานสร้างสรรค์จากเซ็นทรัล 20158",industryLabel:"หัวข้อ",industryTitle:"อนิเมะ มังงะ ภาพยนตร์ เกม และป๊อปคัลเจอร์",industryIntro:"คู่มือสู่โลกของเซ็นทรัล 20158 พร้อมเข้าถึงเนื้อหา ผลงานใหม่ และรายการคัดสรร",topics:topics("อนิเมะ","มังงะ","ภาพยนตร์และซีรีส์","เกม","ป๊อปคัลเจอร์")},
  vi:{homeTitle:"Trung tâm 20158: anime, manga, điện ảnh và game",homeIntro:"Khám phá trailer, nội dung mới, tuyển chọn, tin tức và sáng tạo của Trung tâm 20158.",industryLabel:"Chủ đề",industryTitle:"Anime, manga, điện ảnh, game và văn hóa đại chúng",industryIntro:"Hướng dẫn rõ ràng về thế giới Central 20158 với lối vào trực tiếp nội dung và bản phát hành.",topics:topics("Anime","Manga","Phim và sê-ri","Game","Văn hóa đại chúng")},
};

export const pageCopy = (locale: Locale) => PAGE_COPY[locale] ?? PAGE_COPY.fr;