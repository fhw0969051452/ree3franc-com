/**
 * Générateur d'annonces de gare multilingues et humoristiques.
 *
 * Objectif : un réservoir de plus de 10 000 annonces uniques (langues x voix x
 * destinations x trains x quais x textes) afin que le Hub Navigation libre ne
 * répète jamais deux fois la même annonce de suite.
 */

// 10 profils de voix : la langue guide le choix de la meilleure voix système
// disponible, le débit et la hauteur donnent des timbres distincts et naturels.
export const VOICE_PROFILES = [
  { id: 'claire-fr', lang: 'fr-FR', label: 'Claire (Paris)', rate: 0.95, pitch: 1.04 },
  { id: 'marc-fr', lang: 'fr-FR', label: 'Marc (Lyon)', rate: 0.9, pitch: 0.88 },
  { id: 'emma-en', lang: 'en-GB', label: 'Emma (London)', rate: 0.97, pitch: 1.06 },
  { id: 'oliver-en', lang: 'en-US', label: 'Oliver (New York)', rate: 0.94, pitch: 0.92 },
  { id: 'lena-de', lang: 'de-DE', label: 'Lena (Berlin)', rate: 0.93, pitch: 1.02 },
  { id: 'sofia-es', lang: 'es-ES', label: 'Sofía (Madrid)', rate: 1.0, pitch: 1.05 },
  { id: 'giulia-it', lang: 'it-IT', label: 'Giulia (Milano)', rate: 1.0, pitch: 1.08 },
  { id: 'daan-nl', lang: 'nl-NL', label: 'Daan (Amsterdam)', rate: 0.95, pitch: 0.95 },
  { id: 'hana-ja', lang: 'ja-JP', label: 'Hana (Tokyo)', rate: 0.95, pitch: 1.1 },
  { id: 'rafael-pt', lang: 'pt-PT', label: 'Rafael (Lisboa)', rate: 0.95, pitch: 0.9 },
];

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
};

const INFO = {
  'fr-FR': [
    'Le {p} {n} à destination de {d} est annoncé avec un retard de {m} minutes voie {v}.',
    'Bienvenue sur le réseau ree3franc. Le {p} {n} vers {d} circule normalement voie {v}.',
  ],
  'en-GB': ['The {p} {n} to {d} is delayed by approximately {m} minutes. We apologise for the inconvenience.'],
  'en-US': ['Attention passengers: {p} train {n} to {d} is running {m} minutes behind schedule on track {v}.'],
  'de-DE': ['Information: der {p} {n} nach {d} hat etwa {m} Minuten Verspätung, Gleis {v}.'],
  'es-ES': ['Información: el tren {p} {n} hacia {d} lleva un retraso de {m} minutos, vía {v}.'],
  'it-IT': ['Informazione: il treno {p} {n} per {d} viaggia con {m} minuti di ritardo, binario {v}.'],
  'nl-NL': ['Mededeling: de {p} {n} naar {d} heeft ongeveer {m} minuten vertraging op spoor {v}.'],
  'ja-JP': ['お知らせします。{d}行きの{p}{n}号は、約{m}分遅れて{v}番線に到着します。'],
  'pt-PT': ['Informação: o comboio {p} {n} para {d} circula com {m} minutos de atraso, linha {v}.'],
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
};

const TEMPLATES = { arrival: ARRIVAL, departure: DEPARTURE, info: INFO, fun: FUN };

export const ANNOUNCEMENT_TYPES = ['arrival', 'departure', 'info', 'fun'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const langOf = (profile) => (DESTINATIONS[profile.lang] ? profile.lang : 'en-GB');

const buildAnnouncement = (type, profile) => {
  const lang = langOf(profile);
  const bank = TEMPLATES[type]?.[lang] || TEMPLATES[type]['en-GB'];
  const template = pick(bank);
  const destination = pick(DESTINATIONS[lang]);
  const prefix = pick(TRAIN_PREFIXES[lang] || TRAIN_PREFIXES['en-GB']);
  const number = 1000 + Math.floor(Math.random() * 8999);
  const track = 1 + Math.floor(Math.random() * 12);
  const minutes = 2 + Math.floor(Math.random() * 18);

  const text = template
    .replace(/\{p\}/g, prefix)
    .replace(/\{n\}/g, String(number))
    .replace(/\{d\}/g, destination)
    .replace(/\{v\}/g, String(track))
    .replace(/\{m\}/g, String(minutes));

  return {
    id: `${type}-${profile.id}-${number}-${track}-${minutes}`,
    type,
    lang: profile.lang,
    voiceProfile: profile,
    destination,
    track,
    text,
    displayMs: Math.min(14000, 4500 + text.length * 55),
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
const REMEMBER = 400;

export const getRandomTrainAnnouncement = (type) => {
  const wantedType = ANNOUNCEMENT_TYPES.includes(type)
    ? type
    : pick(ANNOUNCEMENT_TYPES);

  for (let attempt = 0; attempt < 12; attempt += 1) {
    // Une annonce sur quatre est humoristique, même pour un type demandé.
    const finalType = attempt === 0 && wantedType !== 'fun' && Math.random() < 0.25 ? 'fun' : wantedType;
    const profile = pick(VOICE_PROFILES);
    const announcement = buildAnnouncement(finalType, profile);
    if (!recent.includes(announcement.text)) {
      recent.push(announcement.text);
      if (recent.length > REMEMBER) recent.shift();
      return announcement;
    }
  }

  return buildAnnouncement(wantedType, pick(VOICE_PROFILES));
};

export const getTrainAnnouncementsByType = (type) =>
  Array.from({ length: 12 }, () => getRandomTrainAnnouncement(type));

// Aperçu statique conservé pour compatibilité avec les anciens imports.
export const trainAnnouncements = ANNOUNCEMENT_TYPES.flatMap((type) =>
  Array.from({ length: 6 }, () => getRandomTrainAnnouncement(type)),
);
