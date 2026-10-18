import type { Locale } from "./locales";

const KEYS = [
  "watch", "news", "shop", "trending", "season", "upcoming", "trends", "premium", "newSeries",
  "selection", "top10", "inspiration", "newReleases", "popular", "world", "ranking", "moreAnime",
  "merch", "cinema", "moments", "central", "suggestions", "forYou", "collapse", "smartNote",
] as const;
export type MobileNavKey = (typeof KEYS)[number];

const ROWS: Record<string, string[]> = {
  fr: ["Regarder", "Actus", "Magasin", "Tendance", "Saison 2025", "Bientôt -o- Nouveautés", "Tendances", "Exclu Premium", "Nouvelles séries", "Sélection", "Top 10", "Inspiration", "Nouveautés", "Populaire", "Monde", "Classement", "Plus d'anime", "Produits dérivés", "Cinéma", "Moments", "Central", "Suggestions", "Pour vous", "Réduire le menu", "Suggestions basées sur votre parcours"],
  en: ["Watch", "News", "Shop", "Trending", "Season 2025", "Soon -o- New", "Trends", "Premium exclusive", "New series", "Selection", "Top 10", "Inspiration", "New releases", "Popular", "World", "Rankings", "More anime", "Merchandise", "Cinema", "Moments", "Central", "Suggestions", "For you", "Collapse menu", "Suggestions based on your browsing"],
  es: ["Ver", "Noticias", "Tienda", "Tendencia", "Temporada 2025", "Próximamente -o- Novedades", "Tendencias", "Exclusiva Premium", "Nuevas series", "Selección", "Top 10", "Inspiración", "Novedades", "Popular", "Mundo", "Clasificación", "Más anime", "Productos", "Cine", "Momentos", "Central", "Sugerencias", "Para ti", "Reducir menú", "Sugerencias según tu recorrido"],
  de: ["Ansehen", "News", "Shop", "Im Trend", "Saison 2025", "Bald -o- Neuheiten", "Trends", "Premium-Exklusiv", "Neue Serien", "Auswahl", "Top 10", "Inspiration", "Neuheiten", "Beliebt", "Welt", "Rangliste", "Mehr Anime", "Merchandise", "Kino", "Momente", "Central", "Vorschläge", "Für dich", "Menü einklappen", "Vorschläge nach deinem Verlauf"],
  it: ["Guarda", "Notizie", "Negozio", "Di tendenza", "Stagione 2025", "Presto -o- Novità", "Tendenze", "Esclusiva Premium", "Nuove serie", "Selezione", "Top 10", "Ispirazione", "Novità", "Popolare", "Mondo", "Classifica", "Altri anime", "Merchandising", "Cinema", "Momenti", "Central", "Suggerimenti", "Per te", "Riduci menu", "Suggerimenti in base al tuo percorso"],
  pt: ["Assistir", "Notícias", "Loja", "Em alta", "Temporada 2025", "Em breve -o- Novidades", "Tendências", "Exclusivo Premium", "Novas séries", "Seleção", "Top 10", "Inspiração", "Novidades", "Popular", "Mundo", "Ranking", "Mais anime", "Produtos", "Cinema", "Momentos", "Central", "Sugestões", "Para você", "Recolher menu", "Sugestões com base no seu percurso"],
  ja: ["視聴", "ニュース", "ショップ", "トレンド", "2025年シーズン", "もうすぐ -o- 新着", "トレンド", "プレミアム限定", "新シリーズ", "セレクション", "トップ10", "インスピレーション", "新着", "人気", "ワールド", "ランキング", "もっとアニメ", "グッズ", "シネマ", "モーメント", "セントラル", "おすすめ", "あなたへ", "メニューを閉じる", "閲覧履歴に基づくおすすめ"],
  zh: ["观看", "资讯", "商店", "热门", "2025季", "即将 -o- 新作", "趋势", "高级独享", "新剧集", "精选", "前10", "灵感", "新品", "流行", "世界", "排行榜", "更多动漫", "周边", "影院", "精彩时刻", "中心", "推荐", "为你推荐", "收起菜单", "根据你的浏览推荐"],
  ko: ["시청", "뉴스", "샵", "트렌드", "2025 시즌", "곧 -o- 신작", "트렌드", "프리미엄 독점", "새 시리즈", "셀렉션", "톱 10", "영감", "신작", "인기", "월드", "랭킹", "애니 더보기", "굿즈", "시네마", "모먼트", "센트럴", "추천", "당신을 위해", "메뉴 접기", "탐색 기록 기반 추천"],
  ar: ["مشاهدة", "الأخبار", "المتجر", "رائج", "موسم 2025", "قريبًا -o- جديد", "الاتجاهات", "حصري بريميوم", "مسلسلات جديدة", "مختارات", "أفضل 10", "إلهام", "جديد", "شائع", "العالم", "التصنيف", "المزيد من الأنمي", "منتجات", "السينما", "لحظات", "المركز", "اقتراحات", "لك", "تصغير القائمة", "اقتراحات حسب تصفحك"],
  hi: ["देखें", "समाचार", "दुकान", "ट्रेंडिंग", "सीज़न 2025", "जल्द -o- नया", "ट्रेंड्स", "प्रीमियम एक्सक्लूसिव", "नई सीरीज़", "चयन", "टॉप 10", "प्रेरणा", "नया", "लोकप्रिय", "दुनिया", "रैंकिंग", "और एनीमे", "मर्चेंडाइज़", "सिनेमा", "पल", "सेंट्रल", "सुझाव", "आपके लिए", "मेनू छोटा करें", "आपकी ब्राउज़िंग पर आधारित सुझाव"],
  ru: ["Смотреть", "Новости", "Магазин", "В тренде", "Сезон 2025", "Скоро -o- Новинки", "Тренды", "Премиум-эксклюзив", "Новые сериалы", "Подборка", "Топ 10", "Вдохновение", "Новинки", "Популярное", "Мир", "Рейтинг", "Больше аниме", "Мерч", "Кино", "Моменты", "Центр", "Рекомендации", "Для вас", "Свернуть меню", "Рекомендации по вашим просмотрам"],
  tr: ["İzle", "Haberler", "Mağaza", "Trend", "2025 Sezonu", "Yakında -o- Yeni", "Trendler", "Premium özel", "Yeni diziler", "Seçki", "İlk 10", "İlham", "Yenilikler", "Popüler", "Dünya", "Sıralama", "Daha fazla anime", "Ürünler", "Sinema", "Anlar", "Merkez", "Öneriler", "Senin için", "Menüyü küçült", "Gezintine göre öneriler"],
  nl: ["Kijken", "Nieuws", "Winkel", "Trending", "Seizoen 2025", "Binnenkort -o- Nieuw", "Trends", "Premium-exclusief", "Nieuwe series", "Selectie", "Top 10", "Inspiratie", "Nieuw", "Populair", "Wereld", "Ranglijst", "Meer anime", "Merchandise", "Bioscoop", "Momenten", "Centraal", "Suggesties", "Voor jou", "Menu inklappen", "Suggesties op basis van je bezoek"],
  pl: ["Oglądaj", "Wiadomości", "Sklep", "Na czasie", "Sezon 2025", "Wkrótce -o- Nowości", "Trendy", "Ekskluzywne Premium", "Nowe serie", "Wybór", "Top 10", "Inspiracja", "Nowości", "Popularne", "Świat", "Ranking", "Więcej anime", "Gadżety", "Kino", "Chwile", "Centrum", "Propozycje", "Dla ciebie", "Zwiń menu", "Propozycje na podstawie przeglądania"],
  id: ["Tonton", "Berita", "Toko", "Tren", "Musim 2025", "Segera -o- Baru", "Tren", "Eksklusif Premium", "Serial baru", "Pilihan", "10 Teratas", "Inspirasi", "Terbaru", "Populer", "Dunia", "Peringkat", "Anime lainnya", "Merchandise", "Bioskop", "Momen", "Pusat", "Saran", "Untukmu", "Ciutkan menu", "Saran berdasarkan penjelajahanmu"],
  th: ["รับชม", "ข่าว", "ร้านค้า", "มาแรง", "ซีซัน 2025", "เร็วๆ นี้ -o- มาใหม่", "เทรนด์", "พรีเมียมพิเศษ", "ซีรีส์ใหม่", "คัดสรร", "10 อันดับ", "แรงบันดาลใจ", "มาใหม่", "ยอดนิยม", "โลก", "อันดับ", "อนิเมะเพิ่มเติม", "สินค้า", "โรงภาพยนตร์", "โมเมนต์", "เซ็นทรัล", "แนะนำ", "สำหรับคุณ", "ย่อเมนู", "คำแนะนำตามการเข้าชมของคุณ"],
  vi: ["Xem", "Tin tức", "Cửa hàng", "Thịnh hành", "Mùa 2025", "Sắp ra mắt -o- Mới", "Xu hướng", "Độc quyền Premium", "Phim bộ mới", "Tuyển chọn", "Top 10", "Cảm hứng", "Mới", "Phổ biến", "Thế giới", "Bảng xếp hạng", "Thêm anime", "Hàng lưu niệm", "Điện ảnh", "Khoảnh khắc", "Trung tâm", "Gợi ý", "Dành cho bạn", "Thu gọn menu", "Gợi ý dựa trên lượt xem của bạn"],
};

export const mobileNavText = (locale: Locale | string, key: MobileNavKey) => {
  const row = ROWS[locale] ?? ROWS.fr;
  return row[KEYS.indexOf(key)] ?? ROWS.fr[KEYS.indexOf(key)];
};
