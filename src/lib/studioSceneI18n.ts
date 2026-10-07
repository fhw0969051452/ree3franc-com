const locales = ["fr", "en", "es", "de", "it", "pt", "ja", "zh", "ko", "ar", "hi", "ru", "tr", "nl", "pl", "id", "th", "vi"];
const words = {
  atrium: ["Atrium", "Atrium", "Atrio", "Atrium", "Atrio", "Átrio", "アトリウム", "中庭", "아트리움", "البهو", "प्रांगण", "Атриум", "Atriyum", "Atrium", "Atrium", "Atrium", "โถงกลาง", "Sảnh"],
  terrace: ["Terrasse", "Terrace", "Terraza", "Terrasse", "Terrazza", "Terraço", "テラス", "露台", "테라스", "الشرفة", "छत", "Терраса", "Teras", "Terras", "Taras", "Teras", "ระเบียง", "Sân hiên"],
  garden: ["Jardin", "Garden", "Jardín", "Garten", "Giardino", "Jardim", "庭園", "花园", "정원", "الحديقة", "बगीचा", "Сад", "Bahçe", "Tuin", "Ogród", "Taman", "สวน", "Vườn"],
  rotate: ["Rotation des décors", "Scenery rotation", "Rotación de escenarios", "Kulissenwechsel", "Rotazione scenari", "Rotação de cenários", "風景の切り替え", "场景轮换", "배경 순환", "تبديل المشاهد", "दृश्य परिवर्तन", "Смена декораций", "Sahne değişimi", "Decorwisseling", "Zmiana scenerii", "Pergantian pemandangan", "สลับฉาก", "Luân chuyển cảnh"],
  decors: ["Décors", "Scenery", "Escenarios", "Kulissen", "Scenari", "Cenários", "風景", "场景", "배경", "المشاهد", "दृश्य", "Декорации", "Sahneler", "Decors", "Sceneria", "Pemandangan", "ฉาก", "Phong cảnh"],
  link: ["Relier le lecteur à la scène", "Link player to scene", "Conectar reproductor y escena", "Player mit Szene verbinden", "Collega lettore alla scena", "Conectar leitor à cena", "プレーヤーとシーンを連携", "将播放器连接到场景", "플레이어를 장면에 연결", "ربط المشغل بالمشهد", "प्लेयर को दृश्य से जोड़ें", "Связать плеер со сценой", "Oynatıcıyı sahneye bağla", "Speler aan scène koppelen", "Połącz odtwarzacz ze sceną", "Hubungkan pemutar ke adegan", "เชื่อมเครื่องเล่นกับฉาก", "Kết nối trình phát với cảnh"],
  unlink: ["Désactiver la scène musicale", "Unlink musical scene", "Desconectar escena musical", "Musikszene trennen", "Scollega scena musicale", "Desconectar cena musical", "音楽連携を解除", "关闭音乐场景联动", "음악 장면 연결 해제", "إيقاف ربط المشهد الموسيقي", "संगीत दृश्य अलग करें", "Отключить музыкальную сцену", "Müzik sahnesini ayır", "Muziekscène ontkoppelen", "Odłącz scenę muzyczną", "Putuskan adegan musik", "ยกเลิกฉากดนตรี", "Ngắt cảnh âm nhạc"],
};
export function studioSceneText(locale: string, key: keyof typeof words) {
  const index = locales.indexOf(locale);
  return words[key][index < 0 ? 0 : index];
}