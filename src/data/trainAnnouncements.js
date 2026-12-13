import { SEO_NEWS } from './seoNews';
import { IMPORTED_VIDEOS } from './importedVideos';

/**
 * Générateur d'annonces de gare multilingues et humoristiques.
 *
 * Objectif : un réservoir de plus de 10 000 annonces uniques (langues x voix x
 * destinations x trains x quais x textes) afin que le Hub Navigation libre ne
 * répète jamais deux fois la même annonce de suite.
 */

// Profils internationaux : la langue guide le choix de la meilleure voix système
// disponible, le débit et la hauteur donnent des timbres distincts et naturels.
const BASE_VOICE_PROFILES = [
  { id: 'lina-fr', lang: 'fr-FR', label: 'Lina (jeune)', gender: 'female', age: 'young', tone: 'energetic', rate: 1.02, pitch: 1.16 },
  { id: 'claire-fr', lang: 'fr-FR', label: 'Claire (Paris)', gender: 'female', tone: 'warm', rate: 0.93, pitch: 1.06 },
  { id: 'marc-fr', lang: 'fr-FR', label: 'Marc (Lyon)', gender: 'male', tone: 'proud', rate: 0.9, pitch: 0.86 },
  { id: 'andre-fr', lang: 'fr-FR', label: 'André (voix posée)', gender: 'male', age: 'senior', tone: 'calm', rate: 0.82, pitch: 0.76 },
  { id: 'mia-en', lang: 'en-GB', label: 'Mia (young)', gender: 'female', age: 'young', tone: 'energetic', rate: 1.03, pitch: 1.15 },
  { id: 'emma-en', lang: 'en-GB', label: 'Emma (London)', gender: 'female', tone: 'soft', rate: 0.94, pitch: 1.08 },
  { id: 'oliver-en', lang: 'en-US', label: 'Oliver (New York)', gender: 'male', tone: 'energetic', rate: 1.0, pitch: 0.92 },
  { id: 'george-en', lang: 'en-GB', label: 'George (calm)', gender: 'male', age: 'senior', tone: 'calm', rate: 0.84, pitch: 0.78 },
  { id: 'lena-de', lang: 'de-DE', label: 'Lena (Berlin)', gender: 'female', tone: 'proud', rate: 0.92, pitch: 1.03 },
  { id: 'sofia-es', lang: 'es-ES', label: 'Sofía (Madrid)', gender: 'female', tone: 'energetic', rate: 1.02, pitch: 1.06 },
  { id: 'giulia-it', lang: 'it-IT', label: 'Giulia (Milano)', gender: 'female', tone: 'warm', rate: 0.98, pitch: 1.08 },
  { id: 'daan-nl', lang: 'nl-NL', label: 'Daan (Amsterdam)', gender: 'male', tone: 'calm', rate: 0.92, pitch: 0.9 },
  { id: 'hana-ja', lang: 'ja-JP', label: 'Hana (Tokyo)', gender: 'female', tone: 'soft', rate: 0.92, pitch: 1.1 },
  { id: 'rafael-pt', lang: 'pt-PT', label: 'Rafael (Lisboa)', gender: 'male', tone: 'warm', rate: 0.94, pitch: 0.88 },
  { id: 'mei-zh', lang: 'zh-CN', label: 'Mei (Shanghai)', gender: 'female', tone: 'warm', rate: 0.92, pitch: 1.06 },
  { id: 'wei-zh', lang: 'zh-CN', label: 'Wei (Beijing)', gender: 'male', tone: 'proud', rate: 0.9, pitch: 0.9 },
  { id: 'seo-yeon-ko', lang: 'ko-KR', label: 'Seo-yeon (Seoul)', gender: 'female', tone: 'energetic', rate: 0.94, pitch: 1.06 },
  { id: 'min-jun-ko', lang: 'ko-KR', label: 'Min-jun (Busan)', gender: 'male', tone: 'calm', rate: 0.9, pitch: 0.9 },
  { id: 'layla-ar', lang: 'ar-SA', label: 'Layla (Riyadh)', gender: 'female', tone: 'warm', rate: 0.9, pitch: 1.04 },
  { id: 'omar-ar', lang: 'ar-SA', label: 'Omar (Jeddah)', gender: 'male', tone: 'proud', rate: 0.88, pitch: 0.88 },
  { id: 'ananya-hi', lang: 'hi-IN', label: 'Ananya (Delhi)', gender: 'female', tone: 'soft', rate: 0.9, pitch: 1.06 },
  { id: 'arjun-hi', lang: 'hi-IN', label: 'Arjun (Mumbai)', gender: 'male', tone: 'energetic', rate: 0.94, pitch: 0.9 },
  { id: 'zofia-pl', lang: 'pl-PL', label: 'Zofia (Warszawa)', gender: 'female', tone: 'warm', rate: 0.91, pitch: 1.04 },
  { id: 'jakub-pl', lang: 'pl-PL', label: 'Jakub (Kraków)', gender: 'male', tone: 'calm', rate: 0.89, pitch: 0.9 },
  { id: 'alina-ru', lang: 'ru-RU', label: 'Alina (Moskva)', gender: 'female', tone: 'proud', rate: 0.9, pitch: 1.03 },
  { id: 'mikhail-ru', lang: 'ru-RU', label: 'Mikhail (Sankt-Peterburg)', gender: 'male', tone: 'warm', rate: 0.88, pitch: 0.87 },
];

const EXTRA_VOICE_LANGUAGES = [
  'fr-FR', 'en-GB', 'en-US', 'de-DE', 'es-ES', 'it-IT', 'nl-NL', 'ja-JP',
  'pt-PT', 'zh-CN', 'ko-KR', 'ar-SA', 'hi-IN', 'pl-PL', 'ru-RU',
];

const VOICE_PERSONAS = [
  { gender: 'female', age: 'child', rate: 1.02, pitch: 1.18 },
  { gender: 'male', age: 'child', rate: 1.01, pitch: 1.16 },
  { gender: 'female', age: 'young', rate: 1.01, pitch: 1.1 },
  { gender: 'male', age: 'young', rate: 0.99, pitch: 0.96 },
  { gender: 'female', age: 'adult', rate: 0.96, pitch: 1.04 },
  { gender: 'male', age: 'adult', rate: 0.94, pitch: 0.9 },
  { gender: 'female', age: 'senior', rate: 0.88, pitch: 0.98 },
  { gender: 'male', age: 'senior', rate: 0.85, pitch: 0.8 },
];

const VOICE_TONES = ['warm', 'proud', 'soft', 'energetic', 'calm'];

const createHubVoiceProfiles = (hubType) => {
  const hubOffset = hubType === 'ferry' ? 7 : 0;
  return Array.from({ length: 50 }, (_, index) => {
    const persona = VOICE_PERSONAS[index % VOICE_PERSONAS.length];
    const rateVariation = ((index % 5) - 2) * 0.025;
    const pitchVariation = (((index * 3) % 5) - 2) * 0.035;
    return {
      id: `${hubType}-voice-${String(index + 1).padStart(2, '0')}`,
      lang: EXTRA_VOICE_LANGUAGES[(index + hubOffset) % EXTRA_VOICE_LANGUAGES.length],
      label: `Profil ${String(index + 1).padStart(2, '0')} (${persona.gender} ${persona.age})`,
      gender: persona.gender,
      age: persona.age,
      tone: VOICE_TONES[(index * 3 + hubOffset) % VOICE_TONES.length],
      rate: Math.max(0.78, Math.min(1.12, Number((persona.rate + rateVariation).toFixed(2)))),
      pitch: Math.max(0.72, Math.min(1.3, Number((persona.pitch + pitchVariation).toFixed(2)))),
      hubType,
    };
  });
};

export const VOICE_PROFILES = [
  ...BASE_VOICE_PROFILES,
  ...createHubVoiceProfiles('train'),
  ...createHubVoiceProfiles('ferry'),
];

export const getHubVoiceProfiles = (hubType) =>
  !hubType || hubType === 'both'
    ? VOICE_PROFILES
    : VOICE_PROFILES.filter((profile) => !profile.hubType || profile.hubType === hubType);

const VOICE_GENDER_LABELS = { female: 'féminine', male: 'masculine' };
const VOICE_AGE_LABELS = { child: 'enfant', young: 'jeune adulte', adult: 'adulte', senior: 'senior' };
const VOICE_TONE_LABELS = { warm: 'chaleureuse', proud: 'assurée', soft: 'douce', energetic: 'énergique', calm: 'calme' };

export const getVoiceProfileOptionLabel = (profile, index) => [
  `Voix ${String(index + 1).padStart(2, '0')}`,
  VOICE_GENDER_LABELS[profile.gender] || 'neutre',
  VOICE_AGE_LABELS[profile.age] || 'adulte',
  VOICE_TONE_LABELS[profile.tone] || 'naturelle',
].join(' · ');

export const ANNOUNCEMENT_LANGUAGES = [
  ['auto', 'Automatique'], ['fr-FR', 'Français'], ['en-GB', 'English UK'], ['en-US', 'English US'],
  ['de-DE', 'Deutsch'], ['es-ES', 'Español'], ['it-IT', 'Italiano'], ['nl-NL', 'Nederlands'],
  ['ja-JP', '日本語'], ['pt-PT', 'Português'], ['zh-CN', '中文'], ['ko-KR', '한국어'],
  ['ar-SA', 'العربية'], ['hi-IN', 'हिन्दी'], ['pl-PL', 'Polski'], ['ru-RU', 'Русский'],
].map(([code, label]) => ({ code, label }));

const PREFERENCES_KEY = 'Central 20158-hub-announcement-preferences';
let announcementPreferences = { language: 'auto', voiceId: 'auto', voiceIds: {} };

try {
  const saved = JSON.parse(globalThis.localStorage?.getItem(PREFERENCES_KEY) || '{}');
  announcementPreferences = {
    ...announcementPreferences,
    ...saved,
    voiceIds: saved.voiceIds && typeof saved.voiceIds === 'object' && !Array.isArray(saved.voiceIds)
      ? saved.voiceIds
      : {},
  };
} catch { /* stockage facultatif */ }

export const setAnnouncementPreferences = (next, hubType) => {
  const voiceIds = hubType && Object.prototype.hasOwnProperty.call(next, 'voiceId')
    ? { ...announcementPreferences.voiceIds, [hubType]: next.voiceId }
    : announcementPreferences.voiceIds;
  announcementPreferences = { ...announcementPreferences, ...next, voiceIds };
  try { globalThis.localStorage?.setItem(PREFERENCES_KEY, JSON.stringify(announcementPreferences)); } catch { /* stockage facultatif */ }
};

export const getAnnouncementPreferences = (hubType) => ({
  ...announcementPreferences,
  voiceId: hubType
    ? announcementPreferences.voiceIds?.[hubType] ?? announcementPreferences.voiceId
    : announcementPreferences.voiceId,
});

const CONTENT_SPOTLIGHTS = [
  ...SEO_NEWS.slice(0, 24).map((item) => ({ title: item.title, kind: 'actualité' })),
  ...IMPORTED_VIDEOS.slice(0, 18).map((item) => ({ title: item.title, kind: 'cinéma et séries' })),
].filter((item) => item.title);

const POSITIVE_THEMES = [
  'un sourire partagé', 'une découverte inattendue', 'un voyage qui commence bien',
  'une belle rencontre', 'un moment de calme', 'une histoire à raconter',
  'un coup de main entre voyageurs', 'une promenade au grand air',
  'le plaisir du sport', 'un appétit joyeux', 'la curiosité en mouvement',
  'une élégance féminine ou masculine assumée avec respect',
];

// Lieux et activités réellement représentés dans les deux scènes 3D.
// Les annonces locales restent cohérentes avec le Hub où elles sont diffusées.
const HUB_PLACES = {
  train: [
    { name: 'Hall de la Gare Centrale', activity: 'retrouver les départs et préparer son voyage' },
    { name: 'Quai central', activity: 'observer les trains internationaux' },
    { name: 'Place Sud et son jardin', activity: 'marcher, respirer et profiter des bancs' },
    { name: 'Grand Boulevard', activity: 'faire une promenade sportive en ville' },
    { name: 'Stade', activity: 'bouger, courir et partager l’énergie du sport' },
    { name: 'Mega Mall', activity: 'découvrir les boutiques et les nouveautés' },
    { name: 'Aurora Palace', activity: 'profiter d’une sortie élégante' },
    { name: 'Arena Live', activity: 'retrouver la musique et les spectacles' },
    { name: 'Kiosque Presse et Cadeaux', activity: 'trouver une lecture ou un souvenir' },
    { name: 'Lounge Café et Snacks', activity: 'réveiller son appétit avant le départ' },
    { name: 'City Lifestyle District', activity: 'découvrir les styles et les rencontres de la ville' },
    { name: 'Passage souterrain', activity: 'rejoindre rapidement les autres quais' },
    { name: 'arrêt City Bus et Tram A', activity: 'continuer la découverte de la ville' },
    { name: 'Gares Nord, Est, Sud et Ouest', activity: 'explorer les différents quartiers du réseau urbain' },
    { name: 'Place Cinéma', activity: 'partager une séance et découvrir les films du moment' },
    { name: 'Pavillon Anime', activity: 'retrouver les prochaines sorties et les passionnés' },
  ],
  ferry: [
    { name: 'Marina', activity: 'admirer les bateaux et commencer une promenade maritime' },
    { name: 'Yacht Club', activity: 'découvrir les activités nautiques' },
    { name: 'Sea Dining', activity: 'profiter des saveurs face à la mer' },
    { name: 'Bar Plage', activity: 'faire une pause gourmande au bord de l’eau' },
    { name: 'Plage Sud', activity: 'marcher, jouer et respirer l’air marin' },
    { name: 'Baie Azure', activity: 'observer la mer et les traversées' },
    { name: 'Quai Est', activity: 'rejoindre les départs et contempler le littoral' },
    { name: 'promenade maritime', activity: 'courir doucement ou flâner au grand air' },
    { name: 'club nautique', activity: 'essayer un sport sur l’eau' },
    { name: 'restaurant flottant', activity: 'ouvrir l’appétit avec une vue panoramique' },
    { name: 'grande scène', activity: 'profiter des concerts et du festival' },
    { name: 'ponton de la Baie', activity: 'rencontrer les voyageurs et partager un sourire' },
    { name: 'pont piscine et solarium', activity: 'nager, se détendre et profiter du soleil' },
    { name: 'fête du pont', activity: 'danser, écouter le concert et rencontrer les visiteurs' },
    { name: 'Quai Littoral', activity: 'découvrir les départs maritimes et la vie du port' },
  ],
};

const LOCAL_LIFE = {
  'fr-FR': [
    'Annonce locale de {announcer} : rendez-vous à {location} pour {activity}. {partner} reprend le micro : venez comme vous êtes, votre bonne humeur est déjà la meilleure tenue.',
    '{announcer}, avec une voix {voiceTone}, recommande {location} pour {activity}. Message de {partner} : élégance féminine, charme masculin ou style bien à vous, chacun rayonne quand chacun est respecté.',
    'Défi positif à {location} : {activity}, puis offrir un sourire à une personne rencontrée. {partner} confirme que les sourires améliorent les performances sportives de cent pour cent, selon une étude menée sur ce quai. Ha ha ha !',
    'Votre appétit fait une annonce : direction {location} pour {activity}. {announcer} précise que courir après son repas ne compte comme sport que si le dessert tente de s’échapper. Ha ha ha !',
    '{announcer} passe la parole à {partner}. Première idée : {activity} à {location}. Deuxième idée : inviter quelqu’un à partager la découverte. Troisième idée : garder ce beau souvenir.',
  ],
  'en-GB': ['Local tip from {announcer}: visit {location} to {activity}. {partner} adds: bring your energy, curiosity and your own confident style.'],
  'en-US': ['Positive city update from {announcer}: head to {location} to {activity}. {partner} says sport, discovery and a good appetite make excellent travel companions.'],
  'de-DE': ['Lokaler Tipp von {announcer}: Besuchen Sie {location}, um {activity}. {partner} ergänzt: Bewegung, Neugier und ein Lächeln stehen allen gut.'],
  'es-ES': ['Consejo local de {announcer}: visita {location} para {activity}. {partner} añade: deporte, curiosidad y estilo propio hacen sonreír a la ciudad.'],
  'it-IT': ['Consiglio locale di {announcer}: raggiungete {location} per {activity}. {partner} aggiunge: sport, curiosità e stile personale fanno bene alla città.'],
  'nl-NL': ['Lokale tip van {announcer}: ga naar {location} om {activity}. {partner} voegt toe: beweging, nieuwsgierigheid en een glimlach staan iedereen goed.'],
  'ja-JP': ['{announcer}から街のおすすめです。{location}で{activity}を楽しみましょう。{partner}より、運動と好奇心と笑顔をお忘れなく。'],
  'pt-PT': ['Sugestão local de {announcer}: visite {location} para {activity}. {partner} acrescenta: desporto, curiosidade e estilo próprio ficam bem a toda a gente.'],
  'zh-CN': ['{announcer}为您推荐本地好去处：前往{location}，体验{activity}。{partner}提醒大家，运动、好奇心和笑容都能让旅程更精彩。'],
  'ko-KR': ['{announcer}의 지역 추천입니다. {location}에서 {activity}을 즐겨 보세요. {partner}가 운동과 호기심, 환한 미소도 함께 챙기라고 전합니다.'],
  'ar-SA': ['نصيحة محلية من {announcer}: توجّهوا إلى {location} من أجل {activity}. ويضيف {partner}: الرياضة والفضول والابتسامة تجعل الرحلة أجمل.'],
  'hi-IN': ['{announcer} की स्थानीय सलाह: {activity} के लिए {location} जाएँ। {partner} कहते हैं कि खेल, जिज्ञासा और मुस्कान हर यात्रा को बेहतर बनाते हैं।'],
  'pl-PL': ['Lokalna rada od {announcer}: odwiedź {location}, aby {activity}. {partner} dodaje: ruch, ciekawość i uśmiech pasują każdemu.'],
  'ru-RU': ['Местный совет от {announcer}: посетите {location}, чтобы {activity}. {partner} добавляет: спорт, любопытство и улыбка украшают любое путешествие.'],
};

// Événements réellement présents dans les espaces du parc virtuel.
const PARK_EVENTS = [
  { name: 'ouverture de la promenade maritime', place: 'Baie', startHour: 9, endHour: 22 },
  { name: 'festival musical de la grande scène', place: 'Grande scène', startHour: 18, endHour: 23 },
  { name: 'rencontre des voyageurs', place: 'Quai central', startHour: 11, endHour: 19 },
  { name: 'projection Cinéma du parc', place: 'Place Cinéma', startHour: 16, endHour: 23 },
  { name: 'rendez-vous des prochaines sorties anime', place: 'Pavillon Anime', startHour: 14, endHour: 21 },
];

const EVENT_INTROS = {
  'fr-FR': 'Événement du parc : {event}, à {place}, {eventTime}.',
  'en-GB': 'Park event: {event}, at {place}, {eventTime}.',
  'en-US': 'Park event: {event}, at {place}, {eventTime}.',
  'de-DE': 'Parkveranstaltung: {event}, bei {place}, {eventTime}.',
  'es-ES': 'Evento del parque: {event}, en {place}, {eventTime}.',
  'it-IT': 'Evento del parco: {event}, presso {place}, {eventTime}.',
  'nl-NL': 'Parkevenement: {event}, bij {place}, {eventTime}.',
  'ja-JP': 'パークイベント：{place}で{event}、{eventTime}。',
  'pt-PT': 'Evento do parque: {event}, em {place}, {eventTime}.',
  'zh-CN': '园区活动：{place}的{event}，{eventTime}。',
  'ko-KR': '공원 행사: {place}에서 {event}, {eventTime}.',
  'ar-SA': 'فعالية الحديقة: {event} في {place}، {eventTime}.',
  'hi-IN': 'पार्क कार्यक्रम: {place} में {event}, {eventTime}।',
  'pl-PL': 'Wydarzenie w parku: {event}, w miejscu {place}, {eventTime}.',
  'ru-RU': 'Событие парка: {event}, место: {place}, {eventTime}.',
};

const TRAVEL_SUMMARIES = {
  'fr-FR': 'Train {p} {n} — destination {d} — départ estimé dans {m} minutes — voie {v}.',
  'en-GB': 'Train {p} {n} — destination {d} — estimated departure in {m} minutes — platform {v}.',
  'en-US': 'Train {p} {n} — destination {d} — estimated departure in {m} minutes — track {v}.',
  'de-DE': 'Zug {p} {n} — Ziel {d} — Abfahrt in etwa {m} Minuten — Gleis {v}.',
  'es-ES': 'Tren {p} {n} — destino {d} — salida estimada en {m} minutos — vía {v}.',
  'it-IT': 'Treno {p} {n} — destinazione {d} — partenza stimata tra {m} minuti — binario {v}.',
  'nl-NL': 'Trein {p} {n} — bestemming {d} — vertrek over ongeveer {m} minuten — spoor {v}.',
  'ja-JP': '{p}{n}号 — 行先{d} — 約{m}分後に出発 — {v}番線。',
  'pt-PT': 'Comboio {p} {n} — destino {d} — partida estimada dentro de {m} minutos — linha {v}.',
  'zh-CN': '{p}{n}次列车 — 目的地{d} — 预计{m}分钟后发车 — {v}站台。',
  'ko-KR': '{p} {n} 열차 — 목적지 {d} — 약 {m}분 후 출발 — {v}번 승강장.',
  'ar-SA': 'قطار {p} رقم {n} — الوجهة {d} — المغادرة المتوقعة بعد {m} دقائق — الرصيف {v}.',
  'hi-IN': '{p} {n} ट्रेन — गंतव्य {d} — अनुमानित प्रस्थान {m} मिनट में — प्लेटफॉर्म {v}।',
  'pl-PL': 'Pociąg {p} {n} — cel {d} — planowany odjazd za {m} minut — peron {v}.',
  'ru-RU': 'Поезд {p} номер {n} — назначение {d} — отправление примерно через {m} минут — путь {v}.',
};

const DESTINATIONS = {
  'fr-FR': ['Paris Gare de Lyon', 'Marseille Saint-Charles', 'Bordeaux Saint-Jean', 'Lille Europe', 'Strasbourg Ville', 'Nantes', 'Lyon Part-Dieu', 'Nice Ville', 'Rennes', 'Montpellier Sud de France'],
  'en-GB': ['London St Pancras', 'Manchester Piccadilly', 'Edinburgh Waverley', 'Bristol Temple Meads', 'York', 'Cardiff Central', 'Liverpool Lime Street', 'Glasgow Central'],
  'en-US': ['New York Penn Station', 'Boston South Station', 'Chicago Union', 'Washington Union', 'Philadelphia 30th Street'],
  'de-DE': ['Berlin Hauptbahnhof', 'München Hauptbahnhof', 'Köln Hauptbahnhof', 'Hamburg Altona', 'Frankfurt Flughafen', 'Stuttgart Hauptbahnhof'],
  'es-ES': ['Madrid Atocha', 'Barcelona Sants', 'Sevilla Santa Justa', 'Valencia Joaquín Sorolla', 'Zaragoza Delicias', 'Málaga María Zambrano'],
  'it-IT': ['Milano Centrale', 'Roma Termini', 'Firenze Santa Maria Novella', 'Venezia Santa Lucia', 'Napoli Centrale', 'Torino Porta Nuova'],
  'nl-NL': ['Amsterdam Centraal', 'Rotterdam Centraal', 'Utrecht Centraal', 'Den Haag HS', 'Eindhoven Centraal'],
  'ja-JP': ['東京駅', '新大阪駅', '京都駅', '名古屋駅', '博多駅', '札幌駅'],
  'pt-PT': ['Lisboa Oriente', 'Porto Campanhã', 'Coimbra B', 'Faro', 'Braga'],
  'zh-CN': ['北京南站', '上海虹桥站', '广州南站', '深圳北站', '杭州东站', '南京南站'],
  'ko-KR': ['서울역', '부산역', '대전역', '광주송정역', '강릉역', '수서역'],
  'ar-SA': ['الرياض', 'جدة', 'المدينة المنورة', 'مكة المكرمة', 'الدمام', 'الهفوف'],
  'hi-IN': ['नई दिल्ली', 'मुंबई सेंट्रल', 'चेन्नई सेंट्रल', 'हावड़ा', 'जयपुर', 'लखनऊ'],
  'pl-PL': ['Warszawa Centralna', 'Kraków Główny', 'Gdańsk Główny', 'Wrocław Główny', 'Poznań Główny'],
  'ru-RU': ['Москва', 'Санкт-Петербург', 'Казань', 'Сочи', 'Нижний Новгород', 'Владивосток'],
};

const TRAIN_PREFIXES = {
  'fr-FR': ['TGV INOUI', 'TER', 'Intercités', 'Ouigo'],
  'en-GB': ['Eurostar', 'LNER', 'Avanti', 'GWR'],
  'en-US': ['Acela', 'Amtrak Regional', 'Empire Service'],
  'de-DE': ['ICE', 'IC', 'RE', 'Nightjet'],
  'es-ES': ['AVE', 'Alvia', 'Avant', 'Euromed'],
  'it-IT': ['Frecciarossa', 'Italo', 'Frecciargento', 'Regionale'],
  'nl-NL': ['Intercity', 'Sprinter', 'Thalys'],
  'ja-JP': ['のぞみ', 'ひかり', 'こだま', 'はやぶさ'],
  'pt-PT': ['Alfa Pendular', 'Intercidades', 'Urbano'],
  'zh-CN': ['复兴号', '和谐号', '高铁'],
  'ko-KR': ['KTX', 'SRT', 'ITX-새마을', '무궁화호'],
  'ar-SA': ['قطار الحرمين', 'قطار سار', 'قطار الشرق'],
  'hi-IN': ['Vande Bharat', 'Rajdhani Express', 'Shatabdi Express', 'Duronto Express'],
  'pl-PL': ['Pendolino', 'InterCity', 'TLK', 'Polregio'],
  'ru-RU': ['Сапсан', 'Ласточка', 'Стриж', 'Россия'],
};

// Modèles sérieux : {p} préfixe, {n} numéro, {d} destination, {v} voie, {m} minutes
const ARRIVAL = {
  'fr-FR': [
    'Le {p} {n} en provenance de {d} entre en gare voie {v}. Éloignez-vous de la bordure du quai.',
    'Votre attention : le {p} {n} à destination de {d} arrive voie {v}.',
    'Le {p} {n} de {d} est à quai voie {v}. Descente des voyageurs en cours.',
  ],
  'en-GB': [
    'The {p} service {n} from {d} is now arriving at platform {v}. Please stand back from the edge.',
    'Ladies and gentlemen, the {p} {n} to {d} is arriving at platform {v}.',
  ],
  'en-US': ['Now arriving on track {v}, {p} train {n} from {d}. Please stand clear of the platform edge.'],
  'de-DE': [
    'Der {p} {n} aus {d} fährt jetzt auf Gleis {v} ein. Bitte Vorsicht an der Bahnsteigkante.',
    'Achtung: der {p} {n} nach {d} erreicht Gleis {v}.',
  ],
  'es-ES': ['El tren {p} {n} procedente de {d} está entrando por la vía {v}. Manténganse alejados del borde del andén.'],
  'it-IT': ['Il treno {p} {n} proveniente da {d} è in arrivo al binario {v}. Allontanarsi dalla linea gialla.'],
  'nl-NL': ['De {p} {n} uit {d} komt aan op spoor {v}. Blijf achter de gele streep.'],
  'ja-JP': ['まもなく{v}番線に、{d}発の{p}{n}号が到着します。黄色い線の内側でお待ちください。'],
  'pt-PT': ['O comboio {p} {n} proveniente de {d} está a chegar à linha {v}. Afastem-se do limite do cais.'],
  'zh-CN': ['从{d}开来的{p}{n}次列车即将到达{v}站台，请站在安全线以内。'],
  'ko-KR': ['{d}에서 출발한 {p} {n} 열차가 {v}번 승강장에 도착합니다. 안전선 안쪽에서 기다려 주세요.'],
  'ar-SA': ['يصل الآن قطار {p} رقم {n} القادم من {d} إلى الرصيف {v}. يرجى الابتعاد عن حافة الرصيف.'],
  'hi-IN': ['{d} से आने वाली {p} {n} ट्रेन प्लेटफॉर्म {v} पर आ रही है। कृपया सुरक्षित दूरी बनाए रखें।'],
  'pl-PL': ['Pociąg {p} {n} z {d} wjeżdża na peron {v}. Prosimy odsunąć się od krawędzi.'],
  'ru-RU': ['Поезд {p} номер {n} из {d} прибывает на путь {v}. Пожалуйста, отойдите от края платформы.'],
};

const DEPARTURE = {
  'fr-FR': [
    'Attention au départ. Le {p} {n} à destination de {d} va partir voie {v}.',
    'Le {p} {n} pour {d} partira dans {m} minutes voie {v}. Prenez place à bord.',
  ],
  'en-GB': [
    'The {p} service {n} to {d} departs from platform {v} in {m} minutes. Please board now.',
    'Stand clear of the doors: the {p} {n} to {d} is ready to depart from platform {v}.',
  ],
  'en-US': ['All aboard! {p} train {n} to {d} departs from track {v} in {m} minutes.'],
  'de-DE': [
    'Der {p} {n} nach {d} fährt in {m} Minuten von Gleis {v} ab. Bitte einsteigen.',
    'Vorsicht an der Bahnsteigkante, der {p} {n} nach {d} fährt ab.',
  ],
  'es-ES': ['El tren {p} {n} con destino {d} efectuará su salida por la vía {v} dentro de {m} minutos.'],
  'it-IT': ['Il treno {p} {n} per {d} partirà tra {m} minuti dal binario {v}. Si prega di salire a bordo.'],
  'nl-NL': ['De {p} {n} naar {d} vertrekt over {m} minuten van spoor {v}.'],
  'ja-JP': ['{v}番線から、{d}行きの{p}{n}号があと{m}分で発車します。ご乗車ください。'],
  'pt-PT': ['O comboio {p} {n} com destino a {d} parte dentro de {m} minutos da linha {v}.'],
  'zh-CN': ['开往{d}的{p}{n}次列车将在{m}分钟后从{v}站台发车，请及时上车。'],
  'ko-KR': ['{d}행 {p} {n} 열차가 {m}분 후 {v}번 승강장에서 출발합니다.'],
  'ar-SA': ['يغادر قطار {p} رقم {n} المتجه إلى {d} من الرصيف {v} بعد {m} دقائق.'],
  'hi-IN': ['{d} जाने वाली {p} {n} ट्रेन {m} मिनट में प्लेटफॉर्म {v} से रवाना होगी।'],
  'pl-PL': ['Pociąg {p} {n} do {d} odjedzie za {m} minut z peronu {v}.'],
  'ru-RU': ['Поезд {p} номер {n} до {d} отправится через {m} минут с пути {v}.'],
};

const INFO = {
  'fr-FR': [
    'Le {p} {n} à destination de {d} est annoncé avec un retard de {m} minutes voie {v}.',
    'Bienvenue sur le réseau Central 20158. Le {p} {n} vers {d} circule normalement voie {v}.',
  ],
  'en-GB': ['The {p} {n} to {d} is delayed by approximately {m} minutes. We apologise for the inconvenience.'],
  'en-US': ['Attention passengers: {p} train {n} to {d} is running {m} minutes behind schedule on track {v}.'],
  'de-DE': ['Information: der {p} {n} nach {d} hat etwa {m} Minuten Verspätung, Gleis {v}.'],
  'es-ES': ['Información: el tren {p} {n} hacia {d} lleva un retraso de {m} minutos, vía {v}.'],
  'it-IT': ['Informazione: il treno {p} {n} per {d} viaggia con {m} minuti di ritardo, binario {v}.'],
  'nl-NL': ['Mededeling: de {p} {n} naar {d} heeft ongeveer {m} minuten vertraging op spoor {v}.'],
  'ja-JP': ['お知らせします。{d}行きの{p}{n}号は、約{m}分遅れて{v}番線に到着します。'],
  'pt-PT': ['Informação: o comboio {p} {n} para {d} circula com {m} minutos de atraso, linha {v}.'],
  'zh-CN': ['温馨提示：开往{d}的{p}{n}次列车将在{v}站台等候，祝您旅途愉快。'],
  'ko-KR': ['안내 말씀드립니다. {d}행 {p} {n} 열차는 {v}번 승강장에서 정상 운행합니다.'],
  'ar-SA': ['إعلان للركاب: يسير قطار {p} رقم {n} إلى {d} بصورة طبيعية من الرصيف {v}. رحلة سعيدة.'],
  'hi-IN': ['यात्रियों के लिए सूचना: {d} जाने वाली {p} {n} ट्रेन प्लेटफॉर्म {v} से समय पर चलेगी। शुभ यात्रा।'],
  'pl-PL': ['Informacja: pociąg {p} {n} do {d} kursuje planowo z peronu {v}. Życzymy miłej podróży.'],
  'ru-RU': ['Информация: поезд {p} номер {n} до {d} следует по расписанию с пути {v}. Счастливого пути.'],
};

// Annonces humoristiques inspirées des grands classiques des forums d'annonces
// de gare : cafés servis sur le quai, monnaie déplacée au quai des voies, rires.
const FUN = {
  'fr-FR': [
    'Information gourmande : les cafés sont désormais servis directement sur le quai des voies. La monnaie a donc été déplacée au quai des voies. Ha ha ha !',
    'Le {p} {n} pour {d} est à l’heure. Oui, à l’heure. Nous vérifions encore si c’est une erreur. Ha ha ha !',
    'Voie {v} : un voyageur a perdu sa patience. Merci de la rapporter au guichet, elle est réclamée depuis {m} minutes.',
    'Le café du quai {v} est si fort qu’il a demandé un billet pour {d}. Ha ha ha !',
    'Votre attention : celui qui court après le {p} {n} fait le meilleur temps du jour. Applaudissez-le sur le quai des voies.',
    'Rappel amical : les croissants voyagent gratuitement, les valises à roulettes bruyantes payent plein tarif. Ha ha ha !',
    'Le train pour {d} accueille un chat à bord. Il a déjà pris la meilleure place et refuse de la rendre.',
    'Monnaie, cafés et sourires sont regroupés sur le quai des voies. Les soupirs restent en salle d’attente.',
    'Message très officiel du quai {v} : les sourires sont autorisés sans titre de transport, et même recommandés autour du parc.',
    'Le banc du quai {v} remercie la personne qui vient de se lever. Il commençait à croire que ce voyage durerait toute la journée. Ha ha ha !',
    'Avis aux explorateurs : le plus beau détour du parc est celui où l’on prend le temps de dire bonjour.',
    'Un passager vient d’aider une valise récalcitrante. La valise n’a pas remercié, mais tout le quai applaudit.',
    'Le service météo confirme une forte éclaircie dans les sourires, avec des rafales de bonne humeur près de la voie {v}.',
    'Le prochain départ pour {d} emporte les voyageurs, mais laisse les bons souvenirs en libre circulation.',
    'Petit défi du quai {v} : offrir un sourire à quelqu’un avant l’arrivée du {p} {n}. Le gagnant reçoit une excellente journée.',
    'La direction du parc rappelle que marcher doucement permet de voir deux fois plus de belles choses. Et trois fois moins de poteaux. Ha ha ha !',
    'Une excellente nouvelle circule plus vite que le train pour {d} : aujourd’hui, quelqu’un sera heureux de vous croiser.',
    'L’équipe du quai {v} cherche le propriétaire d’un rire contagieux. Finalement, gardez-le et partagez-le autour de vous.',
    'Le pigeon responsable du contrôle des billets est en pause. Profitez-en pour contrôler plutôt votre bonne humeur.',
    'Si votre train a {m} minutes d’avance dans votre imagination, félicitations : vous voyagez déjà en première classe du rêve.',
    'Flash positif : « {title} » est à découvrir dans la rubrique {kind}. Prenez votre curiosité, elle voyage gratuitement.',
    'Annonce cinéma : « {title} » se prépare sous les projecteurs. Le pop-corn du quai {v} demande déjà un rôle principal.',
    'Bientôt sur les écrans : « {title} ». Merci de ne pas défier les héros en duel avant votre correspondance.',
    'Actualité du jour : « {title} ». Une bonne occasion d’échanger vos impressions avec les visiteurs du parc.',
    'Le quai {v} passe le micro au quai {v2}. Quai {v2}, avez-vous une pensée positive ? Oui : bon voyage à toutes et tous !',
    'Claire passe la parole à Marc. Marc ? Merci Claire : le {p} {n} est prêt, les voyageurs aussi, et le café prétend qu’il conduit.',
    'Une annonceuse confie ce message à son collègue, qui le confie au quai {v}, qui vous le confie : prenez soin les uns des autres.',
  ],
  'en-GB': [
    'Friendly notice: coffee is now served on the platform, so the change desk has moved to the platform too. Ha ha ha!',
    'The {p} {n} to {d} is on time. Please remain calm, this is not a drill. Ha ha ha!',
    'Someone on platform {v} has left their dignity while running for the train. Please collect it at the desk.',
    'Our coffee on platform {v} is strong enough to drive the train itself. Ha ha ha!',
  ],
  'en-US': [
    'Attention travelers: the coffee cart moved to the platform, and so did the change machine. Ha ha ha!',
    'Train {n} to {d} is {m} minutes late. The good news: you now have time for a second donut.',
  ],
  'de-DE': [
    'Hinweis: Der Kaffee wird jetzt direkt am Bahnsteig serviert, das Wechselgeld übrigens auch. Ha ha ha!',
    'Der {p} {n} nach {d} ist pünktlich. Wir überprüfen den Fehler bereits. Ha ha ha!',
  ],
  'es-ES': [
    'Aviso simpático: el café se sirve en el andén, y el cambio también se ha mudado al andén. ¡Ja ja ja!',
    'El tren {n} a {d} llega con {m} minutos de retraso. Tiempo perfecto para otro churro.',
  ],
  'it-IT': [
    'Avviso simpatico: il caffè viene servito sul binario, e anche il resto è stato spostato sul binario. Ah ah ah!',
    'Il treno {n} per {d} è in orario. Stiamo verificando l’anomalia. Ah ah ah!',
  ],
  'nl-NL': ['Vrolijke mededeling: de koffie wordt op het perron geserveerd, en het wisselgeld dus ook. Ha ha ha!'],
  'ja-JP': ['楽しいお知らせです。コーヒーはホームで提供されます。おつりもホームに移動しました。はは は！'],
  'pt-PT': ['Aviso divertido: o café é servido no cais e o troco também mudou para o cais. Ah ah ah!'],
  'zh-CN': [
    '温馨广播：{v}站台的咖啡香得想自己买票去{d}。哈哈哈！',
    '{v}站台把话筒交给{v2}站台。||{v2}站台回答：祝大家一路顺风，今天也别忘了分享微笑！',
    '今日好消息：“{title}”值得关注。好奇心不用买票，可以免费同行。',
  ],
  'ko-KR': [
    '{v}번 승강장의 커피가 너무 진해서 {d}행 표를 달라고 합니다. 하하하!',
    '{v}번 승강장이 {v2}번 승강장에 마이크를 넘깁니다.||{v2}번 승강장의 답변입니다. 모두 즐겁고 따뜻한 여행 되세요!',
    '오늘의 즐거운 소식, “{title}”을 만나 보세요. 호기심은 무료로 탑승할 수 있습니다.',
  ],
  'ar-SA': [
    'إعلان لطيف: قهوة الرصيف {v} قوية لدرجة أنها طلبت تذكرة إلى {d}. ها ها ها!',
    'الرصيف {v} يسلّم الميكروفون إلى الرصيف {v2}.||والرصيف {v2} يجيب: نتمنى للجميع رحلة جميلة ويوماً مليئاً بالابتسامات!',
    'خبر إيجابي اليوم: «{title}» يستحق الاكتشاف، والفضول يسافر مجاناً.',
  ],
  'hi-IN': [
    'मज़ेदार सूचना: प्लेटफॉर्म {v} की चाय इतनी जोशीली है कि उसने {d} का टिकट माँग लिया। हा हा हा!',
    'प्लेटफॉर्म {v} माइक प्लेटफॉर्म {v2} को दे रहा है।||प्लेटफॉर्म {v2} का जवाब: सभी यात्रियों को खुशियों भरी यात्रा और ढेर सारी मुस्कान!',
    'आज की अच्छी खबर: “{title}” देखने लायक है। जिज्ञासा का टिकट हमेशा मुफ़्त है।',
  ],
  'pl-PL': [
    'Wesoły komunikat: kawa z peronu {v} jest tak mocna, że poprosiła o bilet do {d}. Ha ha ha!',
    'Peron {v} przekazuje mikrofon peronowi {v2}.||Peron {v2} odpowiada: życzymy wszystkim pięknej podróży i wielu uśmiechów!',
    'Dobra wiadomość dnia: „{title}” czeka na odkrycie, a ciekawość podróżuje bez biletu.',
  ],
  'ru-RU': [
    'Весёлое объявление: кофе на пути {v} настолько бодрый, что попросил билет до {d}. Ха-ха-ха!',
    'Путь {v} передаёт микрофон пути {v2}.||Путь {v2} отвечает: желаем всем доброй дороги и побольше улыбок!',
    'Хорошая новость дня: «{title}» стоит вашего внимания, а любопытство путешествует бесплатно.',
  ],
};

const BAY_FUN = {
  'fr-FR': [
    'Message de la baie : la brise a décoiffé le quai {v}. Le quai affirme que cette nouvelle coupe lui va très bien.',
    'La mouette du ponton demande le silence, puis crie plus fort que tout le monde. Ha ha ha !',
    'Avis aux visiteurs du parc : la mer offre aujourd’hui son plus beau bleu. Les lunettes de soleil restent facultatives, le sourire non.',
    'Le ponton {v} passe la parole au ponton {v2}. Réponse reçue : bienvenue, prenez votre temps et profitez du paysage.',
    'Le capitaine annonce une traversée calme. Le café annonce qu’il sera fort. Pour une fois, tout le monde est d’accord.',
    'Actualité positive de la baie : « {title} » est à découvrir dans {kind}. La mouette chargée de la critique lui donne deux ailes levées.',
    'Annonce cinéma du littoral : « {title} » arrive sous les projecteurs. La mer réclame le rôle du meilleur décor.',
    'Un visiteur a offert son plan du parc à un autre visiteur. Il s’est peut-être perdu, mais il a trouvé une belle conversation.',
    'Le quai remercie celles et ceux qui laissent passer les poussettes et les bagages. La bonne humeur vient de gagner une place assise.',
    'La baie signale une marée de bonne humeur, suivie de quelques vagues de rire. Ah ah ah !',
  ],
  'en-GB': ['The breeze has given pier {v} a new hairstyle. Pier {v} says it looks magnificent.', 'Pier {v} passes the microphone to pier {v2}.||Pier {v2} replies: welcome, take your time and enjoy the view!'],
  'zh-CN': ['海风给{v}号码头换了新发型，码头说今天特别精神。', '{v}号码头把话筒交给{v2}号码头。||{v2}号码头回答：欢迎大家，慢慢走，好好欣赏风景！'],
  'ko-KR': ['바닷바람이 {v}번 부두의 머리를 새롭게 꾸며 주었습니다. 부두도 아주 마음에 든답니다.', '{v}번 부두가 {v2}번 부두에 마이크를 넘깁니다.||환영합니다. 천천히 걸으며 멋진 풍경을 즐겨 주세요!'],
  'ar-SA': ['منح النسيم الرصيف {v} تسريحة جديدة، والرصيف سعيد جداً بها.', 'الرصيف {v} يسلّم الميكروفون إلى الرصيف {v2}.||أهلاً بالجميع، تمهّلوا واستمتعوا بجمال البحر!'],
  'hi-IN': ['समुद्री हवा ने घाट {v} को नई हेयरस्टाइल दी है, और घाट को यह बहुत पसंद आई।', 'घाट {v} माइक घाट {v2} को देता है।||सभी का स्वागत है, धीरे चलें और सुंदर नज़ारे का आनंद लें!'],
  'pl-PL': ['Bryza ułożyła pomostowi {v} nową fryzurę. Pomost twierdzi, że wygląda znakomicie.', 'Pomost {v} przekazuje mikrofon pomostowi {v2}.||Witamy wszystkich, zwolnijcie i nacieszcie się widokiem!'],
  'ru-RU': ['Морской ветер сделал причалу {v} новую причёску. Причал уверяет, что она ему очень идёт.', 'Причал {v} передаёт микрофон причалу {v2}.||Добро пожаловать, не спешите и наслаждайтесь видом!'],
};

const TEMPLATES = { arrival: ARRIVAL, departure: DEPARTURE, info: INFO, fun: FUN };

export const ANNOUNCEMENT_TYPES = ['arrival', 'departure', 'info', 'fun'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const langOf = (profile) => (DESTINATIONS[profile.lang] ? profile.lang : 'en-GB');

const HUB_SPOKEN_NAMES = {
  'fr-FR': 'notre équipe locale',
  'en-GB': 'our local team',
  'en-US': 'our local team',
  'de-DE': 'unser lokales Team',
  'es-ES': 'nuestro equipo local',
  'it-IT': 'il nostro team locale',
  'nl-NL': 'ons lokale team',
  'ja-JP': '運営チーム',
  'pt-PT': 'a nossa equipa local',
  'zh-CN': '本地团队',
  'ko-KR': '지역 안내팀',
  'ar-SA': 'فريقنا المحلي',
  'hi-IN': 'हमारी स्थानीय टीम',
  'pl-PL': 'nasz lokalny zespół',
  'ru-RU': 'наша местная команда',
};

const spokenName = (profile) => profile.hubType
  ? HUB_SPOKEN_NAMES[langOf(profile)] || HUB_SPOKEN_NAMES['en-GB']
  : profile.label.split(' (')[0];

const fillTemplate = (template, values) => template
  .replace(/\{p\}/g, values.prefix)
  .replace(/\{n\}/g, String(values.number))
  .replace(/\{d\}/g, values.destination)
  .replace(/\{v\}/g, String(values.track))
  .replace(/\{v2\}/g, String(values.secondTrack))
  .replace(/\{m\}/g, String(values.minutes))
  .replace(/\{title\}/g, values.spotlight.title)
  .replace(/\{kind\}/g, values.spotlight.kind)
  .replace(/\{positive\}/g, values.positive)
  .replace(/\{event\}/g, values.event.name)
  .replace(/\{place\}/g, values.event.place)
  .replace(/\{eventTime\}/g, values.eventTime)
  .replace(/\{location\}/g, values.localPlace.name)
  .replace(/\{activity\}/g, values.localPlace.activity)
  .replace(/\{announcer\}/g, values.announcer)
  .replace(/\{partner\}/g, values.partner)
  .replace(/\{voiceTone\}/g, values.voiceTone);

const buildAnnouncement = (type, profile, hubType = 'train') => {
  const lang = langOf(profile);
  const isBayFun = hubType === 'ferry' && type === 'fun';
  const bank = isBayFun
    ? (BAY_FUN[lang] || BAY_FUN['fr-FR'])
    : (TEMPLATES[type]?.[lang] || TEMPLATES[type]['en-GB']);
  const template = pick(bank);
  const destination = pick(DESTINATIONS[lang]);
  const prefix = pick(TRAIN_PREFIXES[lang] || TRAIN_PREFIXES['en-GB']);
  const number = 1000 + Math.floor(Math.random() * 8999);
  const track = 1 + Math.floor(Math.random() * 12);
  const minutes = 2 + Math.floor(Math.random() * 18);
  const secondTrack = track === 12 ? 1 : track + 1;
  const spotlight = pick(CONTENT_SPOTLIGHTS);
  const positive = pick(POSITIVE_THEMES);
  const event = pick(PARK_EVENTS);
  const localPlace = pick(HUB_PLACES[hubType] || HUB_PLACES.train);
  const hubVoiceProfiles = getHubVoiceProfiles(hubType);
  const sameLanguagePartners = hubVoiceProfiles.filter((candidate) => candidate.id !== profile.id && candidate.lang === profile.lang);
  const partner = pick(sameLanguagePartners.length ? sameLanguagePartners : hubVoiceProfiles.filter((candidate) => candidate.id !== profile.id));
  const announcerName = spokenName(profile);
  const partnerName = spokenName(partner);
  const toneLabels = { warm: 'chaleureuse', proud: 'fière', soft: 'douce', energetic: 'énergique', calm: 'calme' };
  const hour = new Date().getHours();
  const eventTime = hour < event.startHour ? `à ${String(event.startHour).padStart(2, '0')}:00` : hour < event.endHour ? `ouvert maintenant jusqu’à ${String(event.endHour).padStart(2, '0')}:00` : `demain à ${String(event.startHour).padStart(2, '0')}:00`;
  const values = { prefix, number, destination, track, secondTrack, minutes, spotlight, positive, event, eventTime, localPlace, announcer: announcerName, partner: partnerName, voiceTone: toneLabels[profile.tone] || profile.tone };
  const travelSummary = fillTemplate(TRAVEL_SUMMARIES[lang] || TRAVEL_SUMMARIES['en-GB'], values);
  const eventSummary = fillTemplate(EVENT_INTROS[lang] || EVENT_INTROS['en-GB'], values);
  const eventIncluded = type === 'fun' || Math.random() < 0.34;
  const useLocalLife = type === 'fun' && Math.random() < 0.58;
  const selectedTemplate = useLocalLife ? pick(LOCAL_LIFE[lang] || LOCAL_LIFE['en-GB']) : template;
  const body = fillTemplate(selectedTemplate.replace(/\|\|/g, ' '), values);
  const text = `${travelSummary} ${eventIncluded ? `${eventSummary} ` : ''}${body}`;

  const handoff = selectedTemplate.includes('||') || (type === 'fun' && /passe la parole|confie ce message|reprend le micro|passes the microphone|adds|ajoute|añade|aggiunge|voegt|acrescenta|добавляет/i.test(text));
  const segments = handoff
    ? [travelSummary, ...(eventIncluded ? [eventSummary] : []), ...(selectedTemplate.includes('||') ? selectedTemplate.split('||').map((part) => fillTemplate(part, values)) : body.split(/(?<=\.|\?|!|:)(?:\s+)/))].map((sentence, index) => ({
        ...(index % 2 === 0 ? profile : partner),
        text: sentence.trim(),
      })).filter((segment) => segment.text)
    : [{ ...profile, text }];

  return {
    id: `${type}-${profile.id}-${number}-${track}-${minutes}`,
    type,
    hubType,
    theme: spotlight.kind,
    tone: profile.tone,
    lang: profile.lang,
    voiceProfile: profile,
    destination,
    train: `${prefix} ${number}`,
    estimatedMinutes: minutes,
    event: eventIncluded ? event : null,
    localPlace: useLocalLife ? localPlace : null,
    track,
    text,
    segments,
    displayMs: Math.min(22000, 4500 + text.length * 58),
  };
};

// Taille théorique du réservoir (langues x voix x modèles x destinations x
// numéros de train x voies x minutes) : très largement au-dessus de 10 000.
export const ANNOUNCEMENT_POOL_SIZE = VOICE_PROFILES.reduce((total, profile) => {
  const lang = langOf(profile);
  const templates = ANNOUNCEMENT_TYPES.reduce(
    (sum, type) => sum + (TEMPLATES[type][lang]?.length || TEMPLATES[type]['en-GB'].length),
    0,
  );
  return total + templates * DESTINATIONS[lang].length * (TRAIN_PREFIXES[lang]?.length || 3) * 12;
}, 0);

const recent = [];
const recentSignatures = [];
const REMEMBER = 400;

const profilesForPreference = (options = {}, hubType = 'train') => {
  const preferences = { ...announcementPreferences, ...options };
  const hubVoiceProfiles = getHubVoiceProfiles(hubType);
  if (preferences.voiceId && preferences.voiceId !== 'auto') {
    const selected = hubVoiceProfiles.find((profile) => profile.id === preferences.voiceId);
    if (selected && (preferences.language === 'auto' || selected.lang === preferences.language)) return [selected];
  }
  if (preferences.language && preferences.language !== 'auto') {
    const selected = hubVoiceProfiles.filter((profile) => profile.lang === preferences.language);
    if (selected.length) return selected;
  }
  return hubVoiceProfiles;
};

export const getRandomHubAnnouncement = (type, hubType = 'train', options = {}) => {
  const wantedType = ANNOUNCEMENT_TYPES.includes(type)
    ? type
    : pick(ANNOUNCEMENT_TYPES);

  for (let attempt = 0; attempt < 12; attempt += 1) {
    // Une annonce sur quatre est humoristique, même pour un type demandé.
    const finalType = attempt === 0 && wantedType !== 'fun' && Math.random() < 0.25 ? 'fun' : wantedType;
    const profile = pick(profilesForPreference(options, hubType));
    const announcement = buildAnnouncement(finalType, profile, hubType);
    const signature = `${announcement.theme}:${announcement.voiceProfile.id}:${announcement.text.slice(0, 42)}`;
    if (!recent.includes(announcement.text) && !recentSignatures.includes(signature)) {
      recent.push(announcement.text);
      recentSignatures.push(signature);
      if (recent.length > REMEMBER) recent.shift();
      if (recentSignatures.length > 80) recentSignatures.shift();
      return announcement;
    }
  }

  return buildAnnouncement(wantedType, pick(profilesForPreference(options, hubType)), hubType);
};

export const getRandomTrainAnnouncement = (type, options = {}) => getRandomHubAnnouncement(type, 'train', options);

export const getHubAnnouncementSequence = (type = 'fun', hubType = 'train', options = {}) => {
  const count = type === 'fun' ? 2 + Math.floor(Math.random() * 2) : 1;
  const sequence = [];
  let previousVoiceId = '';
  for (let index = 0; index < count; index += 1) {
    let announcement = getRandomHubAnnouncement(index === 0 ? type : (Math.random() < 0.82 ? 'fun' : 'info'), hubType, options);
    for (let attempt = 0; attempt < 5 && announcement.voiceProfile?.id === previousVoiceId; attempt += 1) {
      announcement = getRandomHubAnnouncement('fun', hubType, options);
    }
    previousVoiceId = announcement.voiceProfile?.id || '';
    sequence.push(announcement);
  }
  return sequence;
};

export const getTrainAnnouncementsByType = (type) =>
  Array.from({ length: 12 }, () => getRandomTrainAnnouncement(type));

// Aperçu statique conservé pour compatibilité avec les anciens imports.
export const trainAnnouncements = ANNOUNCEMENT_TYPES.flatMap((type) =>
  Array.from({ length: 6 }, () => getRandomTrainAnnouncement(type)),
);
