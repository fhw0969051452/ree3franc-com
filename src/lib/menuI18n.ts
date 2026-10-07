import type { Locale } from "@/lib/seoI18n";

const ORDER = ["fr", "en", "es", "de", "it", "pt", "ja", "zh", "ko", "ar", "hi", "ru", "tr", "nl", "pl", "id", "th", "vi"] as const;

const D = {
  layout: ["Disposition du menu", "Menu layout", "Disposición del menú", "Menü-Anordnung", "Disposizione del menu", "Disposição do menu", "メニュー配置", "菜单布局", "메뉴 배치", "تخطيط القائمة", "मेनू लेआउट", "Расположение меню", "Menü düzeni", "Menu-indeling", "Układ menu", "Tata letak menu", "รูปแบบเมนู", "Bố cục menu"],
  top: ["Haut", "Top", "Arriba", "Oben", "Alto", "Topo", "上", "上", "위", "أعلى", "ऊपर", "Сверху", "Üst", "Boven", "Góra", "Atas", "บน", "Trên"],
  bottom: ["Bas", "Bottom", "Abajo", "Unten", "Basso", "Baixo", "下", "下", "아래", "أسفل", "नीचे", "Снизу", "Alt", "Onder", "Dół", "Bawah", "ล่าง", "Dưới"],
  left: ["Gauche", "Left", "Izquierda", "Links", "Sinistra", "Esquerda", "左", "左", "왼쪽", "يسار", "बाएँ", "Слева", "Sol", "Links", "Lewo", "Kiri", "ซ้าย", "Trái"],
  right: ["Droite", "Right", "Derecha", "Rechts", "Destra", "Direita", "右", "右", "오른쪽", "يمين", "दाएँ", "Справа", "Sağ", "Rechts", "Prawo", "Kanan", "ขวา", "Phải"],
  pin: ["Fixer la barre", "Pin the bar", "Fijar la barra", "Leiste fixieren", "Fissa la barra", "Fixar a barra", "バーを固定", "固定栏", "바 고정", "تثبيت الشريط", "बार पिन करें", "Закрепить панель", "Çubuğu sabitle", "Balk vastzetten", "Przypnij pasek", "Sematkan bilah", "ตรึงแถบ", "Ghim thanh"],
  unpin: ["Détacher", "Unpin", "Soltar", "Lösen", "Sblocca", "Soltar", "固定解除", "取消固定", "고정 해제", "إلغاء التثبيت", "अनपिन", "Открепить", "Serbest bırak", "Losmaken", "Odepnij", "Lepas", "เลิกตรึง", "Bỏ ghim"],
  menu: ["Menu", "Menu", "Menú", "Menü", "Menu", "Menu", "メニュー", "菜单", "메뉴", "القائمة", "मेनू", "Меню", "Menü", "Menu", "Menu", "Menu", "เมนู", "Menu"],
  position: ["Position du menu", "Menu position", "Posición del menú", "Menüposition", "Posizione del menu", "Posição do menu", "メニュー位置", "菜单位置", "메뉴 위치", "موضع القائمة", "मेनू स्थिति", "Положение меню", "Menü konumu", "Menupositie", "Pozycja menu", "Posisi menu", "ตำแหน่งเมนู", "Vị trí menu"],
  finish: ["Aspect des boutons et du carrousel", "Button and carousel style", "Estilo de botones y carrusel", "Stil der Schaltflächen und des Karussells", "Stile pulsanti e carosello", "Estilo dos botões e do carrossel", "ボタンとカルーセルの外観", "按钮和轮播样式", "버튼 및 캐러셀 스타일", "مظهر الأزرار والدوّار", "बटन और कैरोसेल शैली", "Вид кнопок и карусели", "Düğme ve karusel görünümü", "Stijl van knoppen en carrousel", "Wygląd przycisków i karuzeli", "Gaya tombol dan karusel", "รูปแบบปุ่มและภาพหมุน", "Kiểu nút và băng chuyền"],
  buttons: ["Boutons du menu", "Menu buttons", "Botones del menú", "Menüschaltflächen", "Pulsanti del menu", "Botões do menu", "メニューボタン", "菜单按钮", "메뉴 버튼", "أزرار القائمة", "मेनू बटन", "Кнопки меню", "Menü düğmeleri", "Menuknoppen", "Przyciski menu", "Tombol menu", "ปุ่มเมนู", "Nút menu"],
  carousel: ["Carrousel au-dessus", "Carousel above", "Carrusel superior", "Karussell oben", "Carosello sopra", "Carrossel acima", "上部カルーセル", "上方轮播", "위쪽 캐러셀", "الدوّار العلوي", "ऊपर का कैरोसेल", "Карусель сверху", "Üstteki karusel", "Carrousel boven", "Karuzela u góry", "Karusel atas", "ภาพหมุนด้านบน", "Băng chuyền phía trên"],
  dark: ["Sombre", "Dark", "Oscuro", "Dunkel", "Scuro", "Escuro", "ダーク", "深色", "어두운", "داكن", "गहरा", "Тёмный", "Koyu", "Donker", "Ciemny", "Gelap", "มืด", "Tối"],
  pearl: ["Blanc nacré", "Pearl white", "Blanco nacarado", "Perlweiß", "Bianco perla", "Branco pérola", "パールホワイト", "珍珠白", "펄 화이트", "أبيض لؤلؤي", "मोती सफ़ेद", "Перламутровый", "İnci beyazı", "Parelwit", "Perłowa biel", "Putih mutiara", "ขาวมุก", "Trắng ngọc trai"],
  directory: ["Répertoire", "Directory", "Directorio", "Verzeichnis", "Repertorio", "Repertório", "ディレクトリ", "目录", "디렉터리", "الدليل", "निर्देशिका", "Каталог", "Dizin", "Overzicht", "Katalog", "Direktori", "สารบัญ", "Danh mục"],
  films: ["Films", "Movies", "Películas", "Filme", "Film", "Filmes", "映画", "电影", "영화", "أفلام", "फ़िल्में", "Фильмы", "Filmler", "Films", "Filmy", "Film", "ภาพยนตร์", "Phim"],
  tv: ["Séries TV", "TV series", "Series de TV", "TV-Serien", "Serie TV", "Séries de TV", "TVシリーズ", "电视剧", "TV 시리즈", "مسلسلات", "टीवी सीरीज़", "Сериалы", "Diziler", "Tv-series", "Seriale", "Serial TV", "ซีรีส์ทีวี", "Phim truyền hình"],
  animeSeries: ["Séries anime", "Anime series", "Series anime", "Anime-Serien", "Serie anime", "Séries anime", "アニメシリーズ", "动漫剧集", "애니 시리즈", "مسلسلات أنمي", "एनीमे सीरीज़", "Аниме-сериалы", "Anime dizileri", "Animeseries", "Seriale anime", "Serial anime", "ซีรีส์อนิเมะ", "Phim bộ anime"],
  animeFilms: ["Films anime", "Anime movies", "Películas anime", "Anime-Filme", "Film anime", "Filmes anime", "アニメ映画", "动漫电影", "애니 영화", "أفلام أنمي", "एनीमे फ़िल्में", "Аниме-фильмы", "Anime filmleri", "Animefilms", "Filmy anime", "Film anime", "ภาพยนตร์อนิเมะ", "Phim lẻ anime"],
} as const;

export type MenuKey = keyof typeof D;
export function menuText(locale: Locale | string, key: MenuKey): string {
  const i = ORDER.indexOf(locale as (typeof ORDER)[number]);
  return D[key][i < 0 ? 0 : i];
}
