import type { Locale } from "@/lib/seoI18n";

const EMBED_COPY: Record<Locale, { title: string; label: string; submit: string; invalid: string; notice: string }> = {
  fr: { title: "Lecteur d’une plateforme musicale", label: "URL d’intégration ou code iframe officiel", submit: "Charger le lecteur", invalid: "Lecteur non pris en charge. Collez une URL ou un code iframe officiel Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp ou YouTube.", notice: "Les scripts copiés ne sont jamais exécutés. Le lecteur officiel et ses commandes restent visibles." },
  en: { title: "Music platform player", label: "Official embed URL or iframe code", submit: "Load player", invalid: "Unsupported player. Paste an official Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp, or YouTube URL or iframe code.", notice: "Pasted scripts are never executed. The official player and its controls stay visible." },
  es: { title: "Reproductor de plataforma musical", label: "URL de inserción o código iframe oficial", submit: "Cargar reproductor", invalid: "Reproductor no compatible. Pega una URL o un iframe oficial de Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp o YouTube.", notice: "Los scripts pegados nunca se ejecutan. El reproductor oficial y sus controles permanecen visibles." },
  de: { title: "Musikplattform-Player", label: "Offizielle Embed-URL oder iframe-Code", submit: "Player laden", invalid: "Nicht unterstützter Player. Füge eine offizielle URL oder einen iframe-Code von Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp oder YouTube ein.", notice: "Eingefügte Skripte werden niemals ausgeführt. Der offizielle Player und seine Bedienelemente bleiben sichtbar." },
  it: { title: "Player della piattaforma musicale", label: "URL embed o codice iframe ufficiale", submit: "Carica player", invalid: "Player non supportato. Incolla un URL o iframe ufficiale di Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp o YouTube.", notice: "Gli script incollati non vengono mai eseguiti. Il player ufficiale e i suoi controlli restano visibili." },
  pt: { title: "Player da plataforma musical", label: "URL incorporado ou código iframe oficial", submit: "Carregar player", invalid: "Player não compatível. Cola um URL ou iframe oficial do Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp ou YouTube.", notice: "Os scripts colados nunca são executados. O player oficial e os controlos permanecem visíveis." },
  ja: { title: "音楽プラットフォームのプレーヤー", label: "公式埋め込みURLまたはiframeコード", submit: "プレーヤーを読み込む", invalid: "未対応のプレーヤーです。Amazon Music、Spotify、SoundCloud、Mixcloud、Bandcamp、YouTubeの公式URLまたはiframeを入力してください。", notice: "貼り付けたスクリプトは実行されません。公式プレーヤーと操作ボタンは表示されます。" },
  zh: { title: "音乐平台播放器", label: "官方嵌入网址或 iframe 代码", submit: "加载播放器", invalid: "不支持此播放器。请粘贴 Amazon Music、Spotify、SoundCloud、Mixcloud、Bandcamp 或 YouTube 的官方网址或 iframe 代码。", notice: "不会执行粘贴的脚本。官方播放器和控制按钮会保持可见。" },
  ko: { title: "음악 플랫폼 플레이어", label: "공식 임베드 URL 또는 iframe 코드", submit: "플레이어 불러오기", invalid: "지원되지 않는 플레이어입니다. Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp 또는 YouTube의 공식 URL이나 iframe을 입력하세요.", notice: "붙여넣은 스크립트는 실행되지 않습니다. 공식 플레이어와 컨트롤은 계속 표시됩니다." },
  ar: { title: "مشغل منصة الموسيقى", label: "رابط التضمين الرسمي أو رمز iframe", submit: "تحميل المشغل", invalid: "المشغل غير مدعوم. الصق رابطًا أو iframe رسميًا من Amazon Music أو Spotify أو SoundCloud أو Mixcloud أو Bandcamp أو YouTube.", notice: "لا يتم تشغيل السكربتات الملصقة. يظل المشغل الرسمي وعناصر التحكم ظاهرين." },
  hi: { title: "संगीत प्लेटफ़ॉर्म प्लेयर", label: "आधिकारिक एम्बेड URL या iframe कोड", submit: "प्लेयर लोड करें", invalid: "यह प्लेयर समर्थित नहीं है। Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp या YouTube का आधिकारिक URL या iframe डालें।", notice: "चिपकाए गए स्क्रिप्ट कभी नहीं चलाए जाते। आधिकारिक प्लेयर और नियंत्रण दिखाई देते हैं।" },
  ru: { title: "Плеер музыкальной платформы", label: "Официальная ссылка для встраивания или iframe-код", submit: "Загрузить плеер", invalid: "Плеер не поддерживается. Вставьте официальную ссылку или iframe Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp или YouTube.", notice: "Вставленные скрипты не запускаются. Официальный плеер и его элементы управления остаются видимыми." },
  tr: { title: "Müzik platformu oynatıcısı", label: "Resmî yerleştirme URL'si veya iframe kodu", submit: "Oynatıcıyı yükle", invalid: "Desteklenmeyen oynatıcı. Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp veya YouTube için resmî URL ya da iframe kodu girin.", notice: "Yapıştırılan komut dosyaları çalıştırılmaz. Resmî oynatıcı ve kontroller görünür kalır." },
  nl: { title: "Muziekplatformspeler", label: "Officiële embed-URL of iframe-code", submit: "Speler laden", invalid: "Niet-ondersteunde speler. Plak een officiële URL of iframe van Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp of YouTube.", notice: "Scripts worden nooit uitgevoerd. De officiële speler en bediening blijven zichtbaar." },
  pl: { title: "Odtwarzacz platformy muzycznej", label: "Oficjalny adres osadzania lub kod iframe", submit: "Wczytaj odtwarzacz", invalid: "Nieobsługiwany odtwarzacz. Wklej oficjalny adres lub iframe Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp albo YouTube.", notice: "Wklejone skrypty nie są uruchamiane. Oficjalny odtwarzacz i jego elementy sterujące pozostają widoczne." },
  id: { title: "Pemutar platform musik", label: "URL sematan resmi atau kode iframe", submit: "Muat pemutar", invalid: "Pemutar tidak didukung. Tempel URL atau iframe resmi dari Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp, atau YouTube.", notice: "Skrip yang ditempel tidak pernah dijalankan. Pemutar resmi dan kontrolnya tetap terlihat." },
  th: { title: "เครื่องเล่นแพลตฟอร์มเพลง", label: "URL ฝังหรือโค้ด iframe อย่างเป็นทางการ", submit: "โหลดเครื่องเล่น", invalid: "ไม่รองรับเครื่องเล่นนี้ โปรดวาง URL หรือ iframe อย่างเป็นทางการจาก Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp หรือ YouTube", notice: "สคริปต์ที่วางจะไม่ถูกรัน เครื่องเล่นทางการและปุ่มควบคุมยังคงแสดงอยู่" },
  vi: { title: "Trình phát nền tảng âm nhạc", label: "URL nhúng hoặc mã iframe chính thức", submit: "Tải trình phát", invalid: "Trình phát không được hỗ trợ. Hãy dán URL hoặc iframe chính thức từ Amazon Music, Spotify, SoundCloud, Mixcloud, Bandcamp hoặc YouTube.", notice: "Các tập lệnh được dán sẽ không chạy. Trình phát chính thức và các nút điều khiển vẫn hiển thị." },
};

export function getMusicEmbedCopy(locale: Locale) {
  return EMBED_COPY[locale];
}

const CONSENT_COPY: Record<Locale, { title: string; message: string; confirm: string; cancel: string }> = {
  fr: { title: "Autoriser la connexion au lecteur ?", message: "Le lecteur intégré de {platform} va se charger. Cette plateforme peut recevoir votre adresse IP et des données de navigateur. Une éventuelle connexion à votre compte se fera uniquement sur le lecteur du fournisseur, jamais sur ce site.", confirm: "Autoriser et charger", cancel: "Annuler" },
  en: { title: "Allow this player to connect?", message: "The embedded {platform} player will load. The platform may receive your IP address and browser data. Any account sign-in happens only on the provider's player, never on this site.", confirm: "Allow and load", cancel: "Cancel" },
  es: { title: "¿Permitir la conexión del reproductor?", message: "Se cargará el reproductor integrado de {platform}. La plataforma puede recibir tu dirección IP y datos del navegador. Si hace falta iniciar sesión, será solo en el reproductor del proveedor, nunca en este sitio.", confirm: "Permitir y cargar", cancel: "Cancelar" },
  de: { title: "Verbindung des Players erlauben?", message: "Der eingebettete {platform}-Player wird geladen. Die Plattform kann deine IP-Adresse und Browserdaten erhalten. Eine Anmeldung erfolgt ausschließlich beim Anbieter, niemals auf dieser Website.", confirm: "Erlauben und laden", cancel: "Abbrechen" },
  it: { title: "Consentire la connessione del player?", message: "Verrà caricato il player integrato di {platform}. La piattaforma può ricevere il tuo indirizzo IP e dati del browser. L'eventuale accesso avviene solo sul player del fornitore, mai su questo sito.", confirm: "Consenti e carica", cancel: "Annulla" },
  pt: { title: "Permitir a ligação do player?", message: "O player integrado de {platform} será carregado. A plataforma pode receber o teu endereço IP e dados do navegador. Qualquer início de sessão ocorre apenas no player do fornecedor, nunca neste site.", confirm: "Permitir e carregar", cancel: "Cancelar" },
  ja: { title: "プレーヤーへの接続を許可しますか？", message: "{platform}の埋め込みプレーヤーを読み込みます。プラットフォームにIPアドレスやブラウザー情報が送信される場合があります。ログインが必要な場合も、このサイトではなく提供元のプレーヤーで行います。", confirm: "許可して読み込む", cancel: "キャンセル" },
  zh: { title: "允许连接此播放器？", message: "即将加载 {platform} 嵌入播放器。该平台可能会接收你的 IP 地址和浏览器数据。如需登录，也只会在平台播放器中进行，不会在本站进行。", confirm: "允许并加载", cancel: "取消" },
  ko: { title: "플레이어 연결을 허용할까요?", message: "{platform} 임베드 플레이어가 로드됩니다. 플랫폼에 IP 주소와 브라우저 데이터가 전달될 수 있습니다. 로그인이 필요한 경우 이 사이트가 아닌 제공업체 플레이어에서만 진행됩니다.", confirm: "허용하고 불러오기", cancel: "취소" },
  ar: { title: "هل تسمح بالاتصال بالمشغل؟", message: "سيتم تحميل مشغل {platform} المضمن. قد تتلقى المنصة عنوان IP وبيانات المتصفح. إذا لزم تسجيل الدخول فسيكون داخل مشغل المزود فقط، وليس على هذا الموقع.", confirm: "السماح والتحميل", cancel: "إلغاء" },
  hi: { title: "प्लेयर को कनेक्ट करने की अनुमति दें?", message: "{platform} का एम्बेडेड प्लेयर लोड होगा। प्लेटफ़ॉर्म को आपका IP पता और ब्राउज़र डेटा मिल सकता है। यदि लॉगिन आवश्यक है, तो वह केवल प्रदाता के प्लेयर में होगा, इस साइट पर नहीं।", confirm: "अनुमति दें और लोड करें", cancel: "रद्द करें" },
  ru: { title: "Разрешить подключение плеера?", message: "Загрузится встроенный плеер {platform}. Платформа может получить ваш IP-адрес и данные браузера. Если потребуется вход, он будет выполнен только в плеере сервиса, не на этом сайте.", confirm: "Разрешить и загрузить", cancel: "Отмена" },
  tr: { title: "Oynatıcının bağlanmasına izin verilsin mi?", message: "{platform} yerleşik oynatıcısı yüklenecek. Platform IP adresinizi ve tarayıcı verilerinizi alabilir. Giriş gerekirse yalnızca sağlayıcının oynatıcısında yapılır, bu sitede değil.", confirm: "İzin ver ve yükle", cancel: "İptal" },
  nl: { title: "Verbinding met deze speler toestaan?", message: "De ingesloten {platform}-speler wordt geladen. Het platform kan je IP-adres en browsergegevens ontvangen. Inloggen gebeurt alleen in de speler van de aanbieder, nooit op deze site.", confirm: "Toestaan en laden", cancel: "Annuleren" },
  pl: { title: "Zezwolić na połączenie odtwarzacza?", message: "Zostanie wczytany osadzony odtwarzacz {platform}. Platforma może otrzymać Twój adres IP i dane przeglądarki. Logowanie, jeśli będzie wymagane, odbywa się wyłącznie w odtwarzaczu dostawcy.", confirm: "Zezwól i wczytaj", cancel: "Anuluj" },
  id: { title: "Izinkan pemutar terhubung?", message: "Pemutar {platform} akan dimuat. Platform dapat menerima alamat IP dan data browser Anda. Jika perlu masuk, proses hanya berlangsung di pemutar penyedia, bukan di situs ini.", confirm: "Izinkan dan muat", cancel: "Batal" },
  th: { title: "อนุญาตให้เชื่อมต่อเครื่องเล่นหรือไม่", message: "เครื่องเล่น {platform} แบบฝังจะโหลด แพลตฟอร์มอาจได้รับ IP และข้อมูลเบราว์เซอร์ของคุณ หากต้องเข้าสู่ระบบ จะทำในเครื่องเล่นของผู้ให้บริการเท่านั้น ไม่ใช่เว็บไซต์นี้", confirm: "อนุญาตและโหลด", cancel: "ยกเลิก" },
  vi: { title: "Cho phép kết nối trình phát?", message: "Trình phát nhúng {platform} sẽ được tải. Nền tảng có thể nhận địa chỉ IP và dữ liệu trình duyệt của bạn. Nếu cần đăng nhập, việc đó chỉ diễn ra trong trình phát của nhà cung cấp, không phải trên trang này.", confirm: "Cho phép và tải", cancel: "Hủy" },
};

export function getMusicConsentCopy(locale: Locale) {
  return CONSENT_COPY[locale];
}

function isApprovedEmbed(url: URL): boolean {
  if (url.protocol !== "https:") return false;
  if (url.hostname === "w.soundcloud.com") {
    const source = url.searchParams.get("url") ?? "";
    return url.pathname === "/player/" && /^https:\/\/(api\.)?soundcloud\.com\//.test(source);
  }
  if (url.hostname === "www.mixcloud.com") return url.pathname.startsWith("/widget/iframe/") && Boolean(url.searchParams.get("feed"));
  if (url.hostname === "bandcamp.com") return /^\/EmbeddedPlayer\/(track|album)=\d+/.test(url.pathname);
  if (url.hostname === "open.spotify.com") return /^\/embed\/(track|album|playlist|artist)\/[A-Za-z0-9]+\/?$/.test(url.pathname);
  if (/^music\.amazon\.(com|co\.uk|de|fr|co\.jp)$/.test(url.hostname)) return /^\/embed\/[A-Za-z0-9/_-]+\/?$/.test(url.pathname);
  if (url.hostname === "www.youtube-nocookie.com") return /^\/embed\/(videoseries|[A-Za-z0-9_-]{11})$/.test(url.pathname);
  if (url.hostname === "www.youtube.com") return /^\/embed\/(videoseries|[A-Za-z0-9_-]{11})$/.test(url.pathname);
  return false;
}

export function parseOfficialMusicEmbed(value: string): string | null {
  let candidate = value.trim();
  if (!candidate) return null;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^\/\//.test(candidate)) candidate = `https:${candidate}`;
    else {
      const document = new DOMParser().parseFromString(candidate, "text/html");
      const source = document.querySelector("iframe[src]")?.getAttribute("src");
      if (!source) return null;
      candidate = source.startsWith("//") ? `https:${source}` : source;
    }
  }

  try {
    const url = new URL(candidate);
    return isApprovedEmbed(url) ? url.href : null;
  } catch {
    return null;
  }
}

export function getOfficialMusicPlatform(url: string): string {
  const hostname = new URL(url).hostname;
  if (hostname.includes("amazon.")) return "Amazon Music";
  if (hostname === "open.spotify.com") return "Spotify";
  if (hostname === "w.soundcloud.com") return "SoundCloud";
  if (hostname === "www.mixcloud.com") return "Mixcloud";
  if (hostname === "bandcamp.com") return "Bandcamp";
  return "YouTube";
}
