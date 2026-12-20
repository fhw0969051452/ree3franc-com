import type { Locale } from './seoI18n';

const copy: Record<Locale, {
  eyebrow: string;
  title: string;
  description: string;
  trailers: string;
  vertical: string;
  all: string;
  empty: string;
  play: string;
}> = {
  fr: { eyebrow: 'GTGWHTE · Vidéos importées', title: 'Trailers et vidéos verticales', description: 'Les nouvelles bandes-annonces et les vidéos explicitement publiées comme Shorts sont actualisées automatiquement.', trailers: 'Bandes-annonces', vertical: 'Shorts et vidéos verticales', all: 'Voir tous les trailers et Shorts', empty: 'Aucune vidéo importée pour le moment.', play: 'Lire' },
  en: { eyebrow: 'GTGWHTE · Imported videos', title: 'Trailers and vertical videos', description: 'New trailers and videos explicitly published as Shorts are updated automatically.', trailers: 'Trailers', vertical: 'Shorts and vertical videos', all: 'View all trailers and Shorts', empty: 'No videos imported yet.', play: 'Play' },
  es: { eyebrow: 'GTGWHTE · Vídeos importados', title: 'Tráilers y vídeos verticales', description: 'Los nuevos tráilers y vídeos publicados explícitamente como Shorts se actualizan automáticamente.', trailers: 'Tráilers', vertical: 'Shorts y vídeos verticales', all: 'Ver todos los tráilers y Shorts', empty: 'Todavía no hay vídeos importados.', play: 'Reproducir' },
  de: { eyebrow: 'GTGWHTE · Importierte Videos', title: 'Trailer und vertikale Videos', description: 'Neue Trailer und ausdrücklich als Shorts veröffentlichte Videos werden automatisch aktualisiert.', trailers: 'Trailer', vertical: 'Shorts und vertikale Videos', all: 'Alle Trailer und Shorts ansehen', empty: 'Noch keine Videos importiert.', play: 'Abspielen' },
  it: { eyebrow: 'GTGWHTE · Video importati', title: 'Trailer e video verticali', description: 'I nuovi trailer e i video pubblicati esplicitamente come Shorts si aggiornano automaticamente.', trailers: 'Trailer', vertical: 'Shorts e video verticali', all: 'Vedi tutti i trailer e gli Shorts', empty: 'Nessun video importato per ora.', play: 'Riproduci' },
  pt: { eyebrow: 'GTGWHTE · Vídeos importados', title: 'Trailers e vídeos verticais', description: 'Novos trailers e vídeos publicados explicitamente como Shorts são atualizados automaticamente.', trailers: 'Trailers', vertical: 'Shorts e vídeos verticais', all: 'Ver todos os trailers e Shorts', empty: 'Ainda não há vídeos importados.', play: 'Reproduzir' },
  ja: { eyebrow: 'GTGWHTE · 読み込み済み動画', title: '予告編と縦型動画', description: '新しい予告編とShortsとして明示的に公開された動画を自動更新します。', trailers: '予告編', vertical: 'Shorts・縦型動画', all: 'すべての予告編とShortsを見る', empty: '読み込み済みの動画はまだありません。', play: '再生' },
  zh: { eyebrow: 'GTGWHTE · 已导入视频', title: '预告片与竖屏视频', description: '新预告片和明确以 Shorts 发布的视频会自动更新。', trailers: '预告片', vertical: 'Shorts 与竖屏视频', all: '查看所有预告片和 Shorts', empty: '目前尚无导入的视频。', play: '播放' },
  ko: { eyebrow: 'GTGWHTE · 가져온 동영상', title: '예고편 및 세로 영상', description: '새 예고편과 Shorts로 명시적으로 게시된 영상이 자동으로 업데이트됩니다.', trailers: '예고편', vertical: 'Shorts 및 세로 영상', all: '모든 예고편과 Shorts 보기', empty: '아직 가져온 동영상이 없습니다.', play: '재생' },
  ar: { eyebrow: 'GTGWHTE · الفيديوهات المستوردة', title: 'الإعلانات والفيديوهات العمودية', description: 'تُحدَّث الإعلانات الجديدة والفيديوهات المنشورة صراحةً بصيغة Shorts تلقائياً.', trailers: 'الإعلانات الترويجية', vertical: 'Shorts والفيديوهات العمودية', all: 'عرض كل الإعلانات وShorts', empty: 'لا توجد فيديوهات مستوردة بعد.', play: 'تشغيل' },
  hi: { eyebrow: 'GTGWHTE · आयात किए गए वीडियो', title: 'ट्रेलर और वर्टिकल वीडियो', description: 'नए ट्रेलर और Shorts के रूप में स्पष्ट रूप से प्रकाशित वीडियो अपने-आप अपडेट होते हैं।', trailers: 'ट्रेलर', vertical: 'Shorts और वर्टिकल वीडियो', all: 'सभी ट्रेलर और Shorts देखें', empty: 'अभी तक कोई वीडियो आयात नहीं हुआ है।', play: 'चलाएँ' },
  ru: { eyebrow: 'GTGWHTE · Импортированные видео', title: 'Трейлеры и вертикальные видео', description: 'Новые трейлеры и видео, явно опубликованные как Shorts, обновляются автоматически.', trailers: 'Трейлеры', vertical: 'Shorts и вертикальные видео', all: 'Смотреть все трейлеры и Shorts', empty: 'Пока нет импортированных видео.', play: 'Воспроизвести' },
  tr: { eyebrow: 'GTGWHTE · İçe aktarılan videolar', title: 'Fragmanlar ve dikey videolar', description: 'Yeni fragmanlar ve açıkça Shorts olarak yayımlanan videolar otomatik güncellenir.', trailers: 'Fragmanlar', vertical: 'Shorts ve dikey videolar', all: 'Tüm fragmanları ve Shorts videolarını gör', empty: 'Henüz içe aktarılan video yok.', play: 'Oynat' },
  nl: { eyebrow: 'GTGWHTE · Geïmporteerde video’s', title: 'Trailers en verticale video’s', description: 'Nieuwe trailers en video’s die expliciet als Shorts zijn gepubliceerd, worden automatisch bijgewerkt.', trailers: 'Trailers', vertical: 'Shorts en verticale video’s', all: 'Alle trailers en Shorts bekijken', empty: 'Er zijn nog geen video’s geïmporteerd.', play: 'Afspelen' },
  pl: { eyebrow: 'GTGWHTE · Zaimportowane filmy', title: 'Zwiastuny i pionowe filmy', description: 'Nowe zwiastuny i filmy wyraźnie opublikowane jako Shorts są aktualizowane automatycznie.', trailers: 'Zwiastuny', vertical: 'Shorts i pionowe filmy', all: 'Zobacz wszystkie zwiastuny i Shorts', empty: 'Nie zaimportowano jeszcze żadnych filmów.', play: 'Odtwórz' },
  id: { eyebrow: 'GTGWHTE · Video yang diimpor', title: 'Trailer dan video vertikal', description: 'Trailer baru dan video yang secara khusus dipublikasikan sebagai Shorts diperbarui otomatis.', trailers: 'Trailer', vertical: 'Shorts dan video vertikal', all: 'Lihat semua trailer dan Shorts', empty: 'Belum ada video yang diimpor.', play: 'Putar' },
  th: { eyebrow: 'GTGWHTE · วิดีโอที่นำเข้า', title: 'ตัวอย่างและวิดีโอแนวตั้ง', description: 'ตัวอย่างใหม่และวิดีโอที่เผยแพร่เป็น Shorts โดยเฉพาะจะอัปเดตอัตโนมัติ', trailers: 'ตัวอย่าง', vertical: 'Shorts และวิดีโอแนวตั้ง', all: 'ดูตัวอย่างและ Shorts ทั้งหมด', empty: 'ยังไม่มีวิดีโอที่นำเข้า', play: 'เล่น' },
  vi: { eyebrow: 'GTGWHTE · Video đã nhập', title: 'Trailer và video dọc', description: 'Trailer mới và video được đăng rõ ràng dưới dạng Shorts sẽ tự động cập nhật.', trailers: 'Trailer', vertical: 'Shorts và video dọc', all: 'Xem tất cả trailer và Shorts', empty: 'Chưa có video nào được nhập.', play: 'Phát' },
};

export function importedVideoText(locale: Locale) {
  return copy[locale] ?? copy.fr;
}

const channelCopy: Record<Locale, [string, string, string, string, string]> = {
  fr: ['Clips et Shorts de nos chaînes', 'Shorts des chaînes officielles', 'Voir nos chaînes', 'Les publications de nos chaînes sont momentanément indisponibles.', 'Les Shorts officiels sont momentanément indisponibles.'],
  en: ['Clips and Shorts from our channels', 'Shorts from official channels', 'View our channels', 'Our channel publications are temporarily unavailable.', 'Official Shorts are temporarily unavailable.'],
  es: ['Clips y Shorts de nuestros canales', 'Shorts de canales oficiales', 'Ver nuestros canales', 'Las publicaciones de nuestros canales no están disponibles temporalmente.', 'Los Shorts oficiales no están disponibles temporalmente.'],
  de: ['Clips und Shorts unserer Kanäle', 'Shorts offizieller Kanäle', 'Unsere Kanäle ansehen', 'Die Beiträge unserer Kanäle sind vorübergehend nicht verfügbar.', 'Offizielle Shorts sind vorübergehend nicht verfügbar.'],
  it: ['Clip e Shorts dei nostri canali', 'Shorts dei canali ufficiali', 'Vedi i nostri canali', 'I contenuti dei nostri canali sono temporaneamente non disponibili.', 'Gli Shorts ufficiali sono temporaneamente non disponibili.'],
  pt: ['Clipes e Shorts dos nossos canais', 'Shorts de canais oficiais', 'Ver nossos canais', 'As publicações dos nossos canais estão temporariamente indisponíveis.', 'Os Shorts oficiais estão temporariamente indisponíveis.'],
  ja: ['チャンネルの動画とShorts', '公式チャンネルのShorts', 'チャンネルを見る', 'チャンネルの投稿を一時的に利用できません。', '公式Shortsを一時的に利用できません。'],
  zh: ['我们的频道视频和 Shorts', '官方频道 Shorts', '查看我们的频道', '频道内容暂时不可用。', '官方 Shorts 暂时不可用。'],
  ko: ['우리 채널의 클립과 Shorts', '공식 채널의 Shorts', '채널 보기', '채널 게시물을 일시적으로 이용할 수 없습니다.', '공식 Shorts를 일시적으로 이용할 수 없습니다.'],
  ar: ['مقاطع وShorts قنواتنا', 'Shorts القنوات الرسمية', 'عرض قنواتنا', 'منشورات قنواتنا غير متاحة مؤقتاً.', 'Shorts الرسمية غير متاحة مؤقتاً.'],
  hi: ['हमारे चैनलों की क्लिप और Shorts', 'आधिकारिक चैनलों के Shorts', 'हमारे चैनल देखें', 'हमारे चैनलों की पोस्ट फिलहाल उपलब्ध नहीं हैं।', 'आधिकारिक Shorts फिलहाल उपलब्ध नहीं हैं।'],
  ru: ['Клипы и Shorts наших каналов', 'Shorts официальных каналов', 'Наши каналы', 'Публикации наших каналов временно недоступны.', 'Официальные Shorts временно недоступны.'],
  tr: ['Kanallarımızın klipleri ve Shorts videoları', 'Resmî kanalların Shorts videoları', 'Kanallarımızı gör', 'Kanal yayınlarımız geçici olarak kullanılamıyor.', 'Resmî Shorts videoları geçici olarak kullanılamıyor.'],
  nl: ['Clips en Shorts van onze kanalen', 'Shorts van officiële kanalen', 'Bekijk onze kanalen', 'De publicaties van onze kanalen zijn tijdelijk niet beschikbaar.', 'Officiële Shorts zijn tijdelijk niet beschikbaar.'],
  pl: ['Klipy i Shorts z naszych kanałów', 'Shorts oficjalnych kanałów', 'Zobacz nasze kanały', 'Publikacje naszych kanałów są tymczasowo niedostępne.', 'Oficjalne Shorts są tymczasowo niedostępne.'],
  id: ['Klip dan Shorts dari kanal kami', 'Shorts dari kanal resmi', 'Lihat kanal kami', 'Publikasi kanal kami sementara tidak tersedia.', 'Shorts resmi sementara tidak tersedia.'],
  th: ['คลิปและ Shorts จากช่องของเรา', 'Shorts จากช่องทางการ', 'ดูช่องของเรา', 'เนื้อหาของช่องไม่พร้อมใช้งานชั่วคราว', 'Shorts ทางการไม่พร้อมใช้งานชั่วคราว'],
  vi: ['Clip và Shorts từ các kênh của chúng tôi', 'Shorts từ các kênh chính thức', 'Xem các kênh của chúng tôi', 'Bài đăng của các kênh tạm thời không khả dụng.', 'Shorts chính thức tạm thời không khả dụng.'],
};

export function channelVideoText(locale: Locale) {
  const [channels, official, viewChannels, channelsError, officialError] = channelCopy[locale] ?? channelCopy.fr;
  return { channels, official, viewChannels, channelsError, officialError };
}
