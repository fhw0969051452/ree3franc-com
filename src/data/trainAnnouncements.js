import { SEO_NEWS } from './seoNews';
import { IMPORTED_VIDEOS } from './importedVideos';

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
  { id: 'claire-fr', lang: 'fr-FR', label: 'Claire (Paris)', gender: 'female', tone: 'warm', rate: 0.93, pitch: 1.06 },
  { id: 'marc-fr', lang: 'fr-FR', label: 'Marc (Lyon)', gender: 'male', tone: 'proud', rate: 0.9, pitch: 0.86 },
  { id: 'emma-en', lang: 'en-GB', label: 'Emma (London)', gender: 'female', tone: 'soft', rate: 0.94, pitch: 1.08 },
  { id: 'oliver-en', lang: 'en-US', label: 'Oliver (New York)', gender: 'male', tone: 'energetic', rate: 1.0, pitch: 0.92 },
  { id: 'lena-de', lang: 'de-DE', label: 'Lena (Berlin)', gender: 'female', tone: 'proud', rate: 0.92, pitch: 1.03 },
  { id: 'sofia-es', lang: 'es-ES', label: 'Sofía (Madrid)', gender: 'female', tone: 'energetic', rate: 1.02, pitch: 1.06 },
  { id: 'giulia-it', lang: 'it-IT', label: 'Giulia (Milano)', gender: 'female', tone: 'warm', rate: 0.98, pitch: 1.08 },
  { id: 'daan-nl', lang: 'nl-NL', label: 'Daan (Amsterdam)', gender: 'male', tone: 'calm', rate: 0.92, pitch: 0.9 },
  { id: 'hana-ja', lang: 'ja-JP', label: 'Hana (Tokyo)', gender: 'female', tone: 'soft', rate: 0.92, pitch: 1.1 },
  { id: 'rafael-pt', lang: 'pt-PT', label: 'Rafael (Lisboa)', gender: 'male', tone: 'warm', rate: 0.94, pitch: 0.88 },
];

const CONTENT_SPOTLIGHTS = [
  ...SEO_NEWS.slice(0, 24).map((item) => ({ title: item.title, kind: 'actualité' })),
  ...IMPORTED_VIDEOS.slice(0, 18).map((item) => ({ title: item.title, kind: 'cinéma et séries' })),
].filter((item) => item.title);

const POSITIVE_THEMES = [
  'un sourire partagé', 'une découverte inattendue', 'un voyage qui commence bien',
  'une belle rencontre', 'un moment de calme', 'une histoire à raconter',
  'un coup de main entre voyageurs', 'une promenade au grand air',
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
    'Prochainement sur les écrans : « {title} ». Merci de ne pas défier les héros en duel avant votre correspondance.',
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
};

const TEMPLATES = { arrival: ARRIVAL, departure: DEPARTURE, info: INFO, fun: FUN };

export const ANNOUNCEMENT_TYPES = ['arrival', 'departure', 'info', 'fun'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const langOf = (profile) => (DESTINATIONS[profile.lang] ? profile.lang : 'en-GB');

const fillTemplate = (template, values) => template
  .replace(/\{p\}/g, values.prefix)
  .replace(/\{n\}/g, String(values.number))
  .replace(/\{d\}/g, values.destination)
  .replace(/\{v\}/g, String(values.track))
  .replace(/\{v2\}/g, String(values.secondTrack))
  .replace(/\{m\}/g, String(values.minutes))
  .replace(/\{title\}/g, values.spotlight.title)
  .replace(/\{kind\}/g, values.spotlight.kind)
  .replace(/\{positive\}/g, values.positive);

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
  const values = { prefix, number, destination, track, secondTrack, minutes, spotlight, positive };
  const text = fillTemplate(template, values);

  const handoff = type === 'fun' && /passe la parole|confie ce message|passes the microphone/i.test(text);
  const partner = pick(VOICE_PROFILES.filter((candidate) => candidate.id !== profile.id));
  const segments = handoff
    ? text.split(/(?<=\.|\?|!|:)(?:\s+)/).reduce((parts, sentence, index) => {
        const current = parts[index % 2] || { ...profile, text: '' };
        const voice = index % 2 === 0 ? profile : partner;
        parts[index % 2] = { ...voice, text: `${current.text} ${sentence}`.trim() };
        return parts;
      }, []).filter((segment) => segment.text)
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

export const getRandomHubAnnouncement = (type, hubType = 'train') => {
  const wantedType = ANNOUNCEMENT_TYPES.includes(type)
    ? type
    : pick(ANNOUNCEMENT_TYPES);

  for (let attempt = 0; attempt < 12; attempt += 1) {
    // Une annonce sur quatre est humoristique, même pour un type demandé.
    const finalType = attempt === 0 && wantedType !== 'fun' && Math.random() < 0.25 ? 'fun' : wantedType;
    const profile = pick(VOICE_PROFILES);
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

  return buildAnnouncement(wantedType, pick(VOICE_PROFILES), hubType);
};

export const getRandomTrainAnnouncement = (type) => getRandomHubAnnouncement(type, 'train');

export const getHubAnnouncementSequence = (type = 'fun', hubType = 'train') => {
  const count = type === 'fun' ? 2 + Math.floor(Math.random() * 2) : 1;
  return Array.from({ length: count }, (_, index) =>
    getRandomHubAnnouncement(index === 0 ? type : (Math.random() < 0.72 ? 'fun' : 'info'), hubType));
};

export const getTrainAnnouncementsByType = (type) =>
  Array.from({ length: 12 }, () => getRandomTrainAnnouncement(type));

// Aperçu statique conservé pour compatibilité avec les anciens imports.
export const trainAnnouncements = ANNOUNCEMENT_TYPES.flatMap((type) =>
  Array.from({ length: 6 }, () => getRandomTrainAnnouncement(type)),
);
