import type { Locale } from "@/lib/seoI18n";

const YOUTUBE_PLAYLIST_KEY = "central20158.floating-banner.youtube-playlist.v1";

const playlistCopy: Record<Locale, { title: string; urlLabel: string; play: string; change: string; invalid: string; notice: string; importTitle: string; importDescription: string; chooseFile: string; removeFile: string }> = {
  fr: { title: "Playlist dubstep YouTube", urlLabel: "URL de playlist YouTube", play: "Enregistrer et lire", change: "Changer de playlist", invalid: "Saisissez l’URL d’une playlist YouTube valide.", notice: "Lecture dans le lecteur officiel YouTube. Ajoutez une playlist que vous êtes autorisé à écouter.", importTitle: "Musique importée", importDescription: "Le fichier reste sur cet appareil. Importez uniquement une musique que vous avez le droit d’utiliser.", chooseFile: "Choisir un fichier audio", removeFile: "Supprimer la piste" },
  en: { title: "YouTube dubstep playlist", urlLabel: "YouTube playlist URL", play: "Save and play", change: "Change playlist", invalid: "Enter a valid YouTube playlist URL.", notice: "Plays in the official YouTube player. Add a playlist you are authorized to listen to.", importTitle: "Imported music", importDescription: "The file stays on this device. Only import music you have permission to use.", chooseFile: "Choose an audio file", removeFile: "Remove track" },
  es: { title: "Lista dubstep de YouTube", urlLabel: "URL de la lista de YouTube", play: "Guardar y reproducir", change: "Cambiar lista", invalid: "Introduce una URL válida de una lista de YouTube.", notice: "Se reproduce en el reproductor oficial de YouTube. Añade una lista que tengas permiso para escuchar.", importTitle: "Música importada", importDescription: "El archivo permanece en este dispositivo. Importa solo música que tengas permiso para usar.", chooseFile: "Elegir un archivo de audio", removeFile: "Eliminar pista" },
  de: { title: "YouTube-Dubstep-Playlist", urlLabel: "YouTube-Playlist-URL", play: "Speichern und abspielen", change: "Playlist ändern", invalid: "Gib eine gültige YouTube-Playlist-URL ein.", notice: "Wiedergabe im offiziellen YouTube-Player. Füge eine Playlist hinzu, die du anhören darfst.", importTitle: "Importierte Musik", importDescription: "Die Datei bleibt auf diesem Gerät. Importiere nur Musik, die du verwenden darfst.", chooseFile: "Audiodatei auswählen", removeFile: "Titel entfernen" },
  it: { title: "Playlist dubstep YouTube", urlLabel: "URL playlist YouTube", play: "Salva e riproduci", change: "Cambia playlist", invalid: "Inserisci un URL valido di una playlist YouTube.", notice: "Riproduzione nel player ufficiale di YouTube. Aggiungi una playlist che puoi ascoltare.", importTitle: "Musica importata", importDescription: "Il file resta su questo dispositivo. Importa solo musica che hai il diritto di usare.", chooseFile: "Scegli un file audio", removeFile: "Rimuovi traccia" },
  pt: { title: "Playlist dubstep do YouTube", urlLabel: "URL da playlist do YouTube", play: "Guardar e reproduzir", change: "Alterar playlist", invalid: "Introduz um URL válido de uma playlist do YouTube.", notice: "Reproduz no player oficial do YouTube. Adiciona uma playlist que tens autorização para ouvir.", importTitle: "Música importada", importDescription: "O ficheiro permanece neste dispositivo. Importa apenas música que tens autorização para usar.", chooseFile: "Escolher ficheiro de áudio", removeFile: "Remover faixa" },
  ja: { title: "YouTubeのダブステップ再生リスト", urlLabel: "YouTube再生リストのURL", play: "保存して再生", change: "リストを変更", invalid: "有効なYouTube再生リストのURLを入力してください。", notice: "YouTube公式プレーヤーで再生します。再生権限のあるリストを追加してください。", importTitle: "インポートした音楽", importDescription: "ファイルはこの端末に保存されます。使用権限のある音楽のみをインポートしてください。", chooseFile: "音声ファイルを選択", removeFile: "トラックを削除" },
  zh: { title: "YouTube Dubstep 播放列表", urlLabel: "YouTube 播放列表网址", play: "保存并播放", change: "更换播放列表", invalid: "请输入有效的 YouTube 播放列表网址。", notice: "通过 YouTube 官方播放器播放。请添加你有权收听的播放列表。", importTitle: "已导入音乐", importDescription: "文件仅保存在此设备。请仅导入你有权使用的音乐。", chooseFile: "选择音频文件", removeFile: "删除曲目" },
  ko: { title: "YouTube 덥스텝 재생목록", urlLabel: "YouTube 재생목록 URL", play: "저장 후 재생", change: "재생목록 변경", invalid: "유효한 YouTube 재생목록 URL을 입력하세요.", notice: "공식 YouTube 플레이어에서 재생됩니다. 청취 권한이 있는 재생목록을 추가하세요.", importTitle: "가져온 음악", importDescription: "파일은 이 기기에 저장됩니다. 사용할 권한이 있는 음악만 가져오세요.", chooseFile: "오디오 파일 선택", removeFile: "트랙 삭제" },
  ar: { title: "قائمة دوبستيب على YouTube", urlLabel: "رابط قائمة YouTube", play: "حفظ وتشغيل", change: "تغيير القائمة", invalid: "أدخل رابط قائمة YouTube صالحًا.", notice: "يُشغّل عبر مشغل YouTube الرسمي. أضف قائمة يحق لك الاستماع إليها.", importTitle: "موسيقى مستوردة", importDescription: "يبقى الملف على هذا الجهاز. استورد فقط الموسيقى المسموح لك باستخدامها.", chooseFile: "اختر ملفًا صوتيًا", removeFile: "إزالة المقطوعة" },
  hi: { title: "YouTube डबस्टेप प्लेलिस्ट", urlLabel: "YouTube प्लेलिस्ट URL", play: "सहेजें और चलाएँ", change: "प्लेलिस्ट बदलें", invalid: "एक मान्य YouTube प्लेलिस्ट URL दर्ज करें।", notice: "आधिकारिक YouTube प्लेयर में चलेगा। केवल वही प्लेलिस्ट जोड़ें जिसे सुनने की आपको अनुमति है।", importTitle: "इंपोर्ट किया गया संगीत", importDescription: "फ़ाइल इसी डिवाइस पर रहती है। केवल वही संगीत इंपोर्ट करें जिसे इस्तेमाल करने की अनुमति है।", chooseFile: "ऑडियो फ़ाइल चुनें", removeFile: "ट्रैक हटाएँ" },
  ru: { title: "Дабстеп-плейлист YouTube", urlLabel: "Ссылка на плейлист YouTube", play: "Сохранить и включить", change: "Сменить плейлист", invalid: "Введите действительную ссылку на плейлист YouTube.", notice: "Воспроизводится в официальном плеере YouTube. Добавляйте плейлист, который разрешено слушать.", importTitle: "Импортированная музыка", importDescription: "Файл хранится на этом устройстве. Импортируйте только музыку, которую разрешено использовать.", chooseFile: "Выбрать аудиофайл", removeFile: "Удалить трек" },
  tr: { title: "YouTube dubstep çalma listesi", urlLabel: "YouTube çalma listesi URL'si", play: "Kaydet ve oynat", change: "Çalma listesini değiştir", invalid: "Geçerli bir YouTube çalma listesi URL'si girin.", notice: "Resmî YouTube oynatıcısında açılır. Dinleme izniniz olan bir liste ekleyin.", importTitle: "İçe aktarılan müzik", importDescription: "Dosya bu cihazda kalır. Yalnızca kullanma izniniz olan müziği içe aktarın.", chooseFile: "Ses dosyası seç", removeFile: "Parçayı kaldır" },
  nl: { title: "YouTube-dubstep-afspeellijst", urlLabel: "URL van YouTube-afspeellijst", play: "Opslaan en afspelen", change: "Afspeellijst wijzigen", invalid: "Voer een geldige YouTube-afspeellijst-URL in.", notice: "Speelt af in de officiële YouTube-speler. Voeg een afspeellijst toe die je mag beluisteren.", importTitle: "Geïmporteerde muziek", importDescription: "Het bestand blijft op dit apparaat. Importeer alleen muziek die je mag gebruiken.", chooseFile: "Audiobestand kiezen", removeFile: "Nummer verwijderen" },
  pl: { title: "Playlista dubstep YouTube", urlLabel: "Adres playlisty YouTube", play: "Zapisz i odtwórz", change: "Zmień playlistę", invalid: "Wpisz prawidłowy adres playlisty YouTube.", notice: "Odtwarzanie w oficjalnym odtwarzaczu YouTube. Dodaj playlistę, której możesz słuchać.", importTitle: "Zaimportowana muzyka", importDescription: "Plik pozostaje na tym urządzeniu. Importuj tylko muzykę, której możesz używać.", chooseFile: "Wybierz plik audio", removeFile: "Usuń utwór" },
  id: { title: "Playlist dubstep YouTube", urlLabel: "URL playlist YouTube", play: "Simpan dan putar", change: "Ganti playlist", invalid: "Masukkan URL playlist YouTube yang valid.", notice: "Diputar di pemutar resmi YouTube. Tambahkan playlist yang boleh Anda dengarkan.", importTitle: "Musik yang diimpor", importDescription: "File tetap di perangkat ini. Impor hanya musik yang boleh Anda gunakan.", chooseFile: "Pilih file audio", removeFile: "Hapus lagu" },
  th: { title: "เพลย์ลิสต์ Dubstep บน YouTube", urlLabel: "URL เพลย์ลิสต์ YouTube", play: "บันทึกและเล่น", change: "เปลี่ยนเพลย์ลิสต์", invalid: "ป้อน URL เพลย์ลิสต์ YouTube ที่ถูกต้อง", notice: "เล่นผ่านเครื่องเล่น YouTube อย่างเป็นทางการ โปรดเพิ่มเพลย์ลิสต์ที่คุณได้รับอนุญาตให้ฟัง", importTitle: "เพลงที่นำเข้า", importDescription: "ไฟล์จะอยู่ในอุปกรณ์นี้เท่านั้น โปรดนำเข้าเฉพาะเพลงที่ได้รับอนุญาตให้ใช้", chooseFile: "เลือกไฟล์เสียง", removeFile: "ลบเพลง" },
  vi: { title: "Danh sách Dubstep trên YouTube", urlLabel: "URL danh sách phát YouTube", play: "Lưu và phát", change: "Đổi danh sách phát", invalid: "Hãy nhập URL danh sách phát YouTube hợp lệ.", notice: "Phát bằng trình phát YouTube chính thức. Chỉ thêm danh sách bạn được phép nghe.", importTitle: "Nhạc đã nhập", importDescription: "Tệp chỉ lưu trên thiết bị này. Chỉ nhập nhạc bạn được phép sử dụng.", chooseFile: "Chọn tệp âm thanh", removeFile: "Xóa bản nhạc" },
};

export function getYouTubePlaylistCopy(locale: Locale) {
  return playlistCopy[locale];
}

export function parseYouTubePlaylistId(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (!["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(url.hostname)) return null;
    if (url.pathname !== "/playlist") return null;
    const id = url.searchParams.get("list");
    return id && /^[A-Za-z0-9_-]{10,}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function readYouTubePlaylistId(): string {
  try {
    const value = localStorage.getItem(YOUTUBE_PLAYLIST_KEY) ?? "";
    return parseYouTubePlaylistId(value) ?? "";
  } catch {
    return "";
  }
}

export function saveYouTubePlaylist(value: string): string | null {
  const id = parseYouTubePlaylistId(value);
  if (!id) return null;
  try {
    localStorage.setItem(YOUTUBE_PLAYLIST_KEY, value.trim());
  } catch {
    // The playlist remains usable for this session when storage is unavailable.
  }
  return id;
}
