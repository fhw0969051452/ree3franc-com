const openings = {
  fr: [
    "Ici, la visite commence :",
    "Dans ce quartier, on découvre :",
    "La promenade révèle :",
    "Un nouveau détail annonce :",
    "Au détour de l’allée, on trouve :",
    "Les lumières nous conduisent vers :",
    "Le décor met à l’honneur :",
    "La ville ouvre une parenthèse pour :",
    "La prochaine étape nous réserve :",
    "Prenons le temps d’observer :",
  ],
  en: [
    "This part of the tour begins with",
    "In this district, discover",
    "The promenade reveals",
    "A new detail announces",
    "Around the next corner, find",
    "The lights guide us toward",
    "The scenery celebrates",
    "The city makes room for",
    "The next stop brings",
    "Take a moment to notice",
  ],
} as const;

type LocalizedPhrases = { fr: { details: readonly string[]; asides: readonly string[] }; en: { details: readonly string[]; asides: readonly string[] } };

const zonePhrases = {
  gaming: {
    fr: {
      details: ["les bornes prêtes pour une nouvelle partie", "un tournoi où chaque équipe a sa chance", "des pixels qui ont grandi en ville", "une quête secondaire qui mène au goûter", "des réflexes plus rapides que le tableau des scores", "une salle d’arcade pleine de défis", "un bouton démarrer enfin repéré", "une équipe qui partage ses bonus", "un niveau secret derrière les néons", "un joystick qui réclame sa pause"],
      asides: ["même le boss final attend son tour", "les manettes ont promis de rester sages", "le record est impressionné, mais discret", "le mode pause a aussi besoin de repos", "les pixels ont demandé une médaille", "les raccourcis sont soumis au code de la route", "le tutoriel applaudit en silence", "la victoire se partage avec les spectateurs", "le prochain niveau n’a pas de piège… normalement", "les dés virtuels gardent leur poker face"],
    },
    en: {
      details: ["arcade cabinets ready for another round", "a tournament where every team gets a chance", "pixels that grew into a whole city", "a side quest that leads to snacks", "reflexes faster than the scoreboard", "an arcade packed with challenges", "the long-awaited start button", "a team sharing its power-ups", "a secret level behind the neon", "a joystick asking for a break"],
      asides: ["even the final boss is waiting its turn", "the controllers promised to behave", "the record is impressed but staying humble", "pause mode needs a little rest too", "the pixels asked for a medal", "shortcuts still follow the rules of the road", "the tutorial is applauding quietly", "victory is shared with the spectators", "the next level has no traps… probably", "the virtual dice keep a straight face"],
    },
  },
  cinema: {
    fr: {
      details: ["une première éclairée comme un grand soir", "des affiches prêtes pour leur gros plan", "une salle où chaque siège a sa meilleure scène", "un projecteur qui déroule le tapis rouge", "un festival de récits à découvrir", "la rangée idéale pour le prochain film", "un générique qui mérite d’être regardé", "une bande-annonce sans divulgâcher la fin", "un foyer où le popcorn a son étoile", "une scène bonus cachée après le générique"],
      asides: ["les spoilers sont restés à l’entrée", "le critique du dernier rang a pris des notes", "le popcorn ne connaît pas le silence", "les fauteuils ont gardé les meilleures places", "le clap demande une deuxième prise", "le générique n’est pas une sortie de secours", "la caméra promet de ne pas juger", "la scène coupée est partie en vacances", "les sous-titres ont trouvé leur projecteur", "le tapis rouge mène bien à la salle"],
    },
    en: {
      details: ["a premiere lit like opening night", "posters ready for their close-up", "a theatre where every seat gets a scene", "a projector rolling out the red carpet", "a festival of stories to discover", "the ideal row for the next film", "credits worth staying to watch", "a trailer that keeps the ending secret", "a lobby where popcorn is a star", "a bonus scene hiding after the credits"],
      asides: ["the spoilers stayed at the entrance", "the back-row critic is taking notes", "the popcorn has not learned silence", "the seats saved the best spots", "the clapperboard asked for another take", "the credits are not an emergency exit", "the camera promises not to judge", "the deleted scene went on vacation", "the subtitles found their projector", "the red carpet really does lead to the theatre"],
    },
  },
  music: {
    fr: {
      details: ["un booth où le prochain rythme se prépare", "des vinyles aux sillons pleins d’histoires", "une scène ouverte à toutes les oreilles", "un studio prêt pour la prise parfaite", "une basse qui fait vibrer les néons", "un refrain que tout le monde connaît", "une playlist qui laisse respirer le silence", "des platines qui attendent le bon tempo", "un concert où la foule donne le ton", "une note suspendue juste avant le refrain"],
      asides: ["le métronome a demandé un solo", "la playlist garde une piste secrète", "le silence a aussi son propre rythme", "le chef d’orchestre imaginaire est ponctuel", "les vinyles ne font jamais de fausse note", "la basse a salué le plafond", "le rappel est déjà dans la file", "les écouteurs ont trouvé la bonne fréquence", "le bouton volume reste sous contrôle", "la prochaine note est à vous"],
    },
    en: {
      details: ["a booth preparing its next rhythm", "vinyl grooves full of stories", "an open stage for every kind of listener", "a studio ready for the perfect take", "a bassline shaking the neon lights", "a chorus everyone knows", "a playlist that leaves room for silence", "turntables waiting for the right tempo", "a concert where the crowd sets the beat", "a note suspended just before the chorus"],
      asides: ["the metronome asked for a solo", "the playlist is keeping one track secret", "silence has its own rhythm too", "the imaginary conductor is right on time", "vinyl never misses a beat", "the bass just waved at the ceiling", "the encore is already in the queue", "the headphones found the right frequency", "the volume knob is under control", "the next note is yours"],
    },
  },
  sport: {
    fr: {
      details: ["un stade prêt pour une finale mémorable", "un terrain où le fair-play mène le jeu", "un sprint applaudi par les tribunes", "une équipe qui célèbre chaque passe", "un entraînement où chacun progresse", "un tableau de score qui attend son moment", "un vestiaire plein d’énergie collective", "une ligne d’arrivée qui rassemble", "un échauffement même apprécié des lacets", "une belle action rejouée au ralenti"],
      asides: ["le banc de touche applaudit sans mains", "les lacets ont signé pour la saison", "le chronomètre a pris une grande inspiration", "la médaille récompense aussi l’entraide", "le ballon connaît déjà le chemin du retour", "le tableau promet de rester impartial", "l’arbitre vidéo cherche ses lunettes", "la mascotte a gagné l’échauffement", "la victoire n’oublie pas les supporters", "le fair-play marque des points partout"],
    },
    en: {
      details: ["a stadium ready for a memorable final", "a court where good sportsmanship leads", "a sprint cheered on by the stands", "a team celebrating every pass", "a practice where everyone improves", "a scoreboard waiting for its moment", "a locker room full of team spirit", "a finish line bringing everyone together", "a warm-up even the shoelaces enjoy", "a great play replayed in slow motion"],
      asides: ["the bench is cheering without any hands", "the shoelaces signed for the season", "the timer took a deep breath", "the medal rewards teamwork too", "the ball already knows the way back", "the scoreboard promises to stay impartial", "the video referee is looking for glasses", "the mascot won the warm-up", "victory remembers the supporters", "good sportsmanship scores everywhere"],
    },
  },
  pets: {
    fr: {
      details: ["un refuge où chaque animal garde son rythme", "un jardin de jeux pour les museaux curieux", "un coin tranquille pour les siestes félines", "un espace aquatique aux nageoires paisibles", "des sentiers pensés pour les pattes", "un atelier de soins tout en douceur", "une rencontre guidée par la confiance", "des coussins soumis à inspection", "un parcours qui respecte les petites pauses", "un abri chaleureux pour les compagnons"],
      asides: ["le comité félin réserve déjà les coussins", "les friandises sont en négociation", "les caresses restent sur invitation", "le poisson rouge connaît tous les raccourcis", "les moustaches ont validé le décor", "la sieste est inscrite au programme", "la laisse ne mène jamais dans les buissons", "les jouets ont demandé une pause", "le chat supervise sans lever une patte", "le chien-guide réclame une commission en biscuits"],
    },
    en: {
      details: ["a shelter where every animal sets its own pace", "a play garden for curious noses", "a quiet corner for feline naps", "an aquatic space with peaceful fins", "trails designed for little paws", "a gentle care workshop", "a meeting guided by trust", "cushions ready for inspection", "a course that respects snack breaks", "a warm shelter for companions"],
      asides: ["the feline committee already reserved the cushions", "treats are still under negotiation", "pets are by invitation only", "the goldfish knows every shortcut", "the whiskers approved the scenery", "nap time is on the schedule", "the leash never leads through the bushes", "the toys asked for a break", "the cat supervises without lifting a paw", "the guide dog wants a biscuit commission"],
    },
  },
  exploration: {
    fr: {
      details: ["un nouvel horizon au bout de la promenade", "une carte qui révèle un passage discret", "des reliefs qui racontent une ancienne expédition", "un belvédère ouvert sur le grand large", "un sentier qui mène vraiment quelque part", "une boussole prête à reprendre la route", "un carnet rempli de terres inconnues", "une traversée à hauteur de paysage", "un observatoire tourné vers les étoiles", "une escale au cœur d’un monde vaste"],
      asides: ["la boussole pointe parfois vers le goûter", "le cartographe a prévu sa pause café", "les chaussures confortables sont recommandées", "la carte a promis de ne pas se replier", "le panorama ne demande aucun billet", "les étoiles ont gardé une place", "le raccourci passe par un vrai chemin", "le vent connaît la route mais reste discret", "la prochaine escale est sur la carte", "l’explorateur a rangé son chapeau"],
    },
    en: {
      details: ["a new horizon at the end of the promenade", "a map revealing a quiet passage", "landforms telling an old expedition's story", "a lookout opening onto the wide sea", "a trail that really leads somewhere", "a compass ready to set out again", "a journal filled with unknown lands", "a crossing at landscape level", "an observatory turned toward the stars", "a stop in the middle of a vast world"],
      asides: ["the compass sometimes points toward snacks", "the cartographer scheduled a coffee break", "comfortable shoes are recommended", "the map promised not to fold itself", "the view requires no ticket", "the stars saved us a place", "the shortcut follows an actual path", "the wind knows the way but stays quiet", "the next stop is on the map", "the explorer put away their hat"],
    },
  },
  racing: {
    fr: {
      details: ["un paddock prêt pour un départ propre", "un virage étudié jusque dans ses lignes", "un garage où chaque outil a sa place", "une piste nocturne aux reflets maîtrisés", "une équipe qui ajuste les derniers détails", "une ligne droite qui garde ses distances", "un rallye guidé par une vraie carte", "un tableau de temps prêt à s’animer", "un bolide posé au millimètre sur la piste", "une arrivée qui récompense la maîtrise"],
      asides: ["les pneus ont signé la feuille de présence", "le copilote a retrouvé la carte", "le chronomètre a promis de rester neutre", "le virage n’a pas bougé depuis hier", "le garage connaît le nom de chaque clé", "le drapeau à damier prend son temps", "la vitesse respecte les barrières", "le moteur a terminé son échauffement", "le podium est prêt pour toute l’équipe", "le meilleur temps garde ses deux pieds au sol"],
    },
    en: {
      details: ["a paddock ready for a clean start", "a corner studied down to every line", "a garage where every tool has its place", "a night track with controlled reflections", "a team making its final adjustments", "a straightaway keeping its distance", "a rally following a real map", "a timing board ready to light up", "a race car aligned precisely on track", "a finish rewarding careful control"],
      asides: ["the tires signed the attendance sheet", "the co-driver found the map", "the timer promised to stay neutral", "the corner has not moved since yesterday", "the garage knows every wrench by name", "the checkered flag is taking its time", "speed respects the barriers", "the engine finished its warm-up", "the podium has room for the whole team", "the fastest lap keeps both feet on the ground"],
    },
  },
  anime: {
    fr: {
      details: ["une galerie où chaque case a son décor", "un studio prêt pour une pose héroïque", "un atelier de manga aux pages expressives", "un portail vers une aventure fantastique", "un poste mecha aux commandes détaillées", "une scène digne du prochain épisode", "des couleurs qui sortent tout droit d’une planche", "un récit qui mélange courage et amitié", "un festival de héros sans raccourci narratif", "un générique qui donne envie de dessiner"],
      asides: ["le vent dans les cheveux reste optionnel", "le résumé tient moins longtemps que le générique", "le pouvoir de l’amitié aide aussi le Wi-Fi", "la pose héroïque est validée par le décor", "le robot a garé ses propulseurs", "le prochain épisode arrive sans divulgâcher", "les bulles de dialogue gardent leur calme", "le personnage secondaire a son fan-club", "le grand méchant attend son tour", "la plume a demandé une pause dramatique"],
    },
    en: {
      details: ["a gallery where every panel has its own scene", "a studio ready for a heroic pose", "a manga workshop full of expressive pages", "a portal to a fantasy adventure", "a mecha station with detailed controls", "a scene worthy of the next episode", "colours straight from an illustration", "a story mixing courage and friendship", "a hero festival with no story shortcuts", "an opening theme inspiring a sketch"],
      asides: ["wind in your hair is optional", "the recap is shorter than the opening credits", "friendship power helps the Wi-Fi too", "the scenery approved the hero pose", "the robot parked its thrusters", "the next episode arrives spoiler-free", "the speech bubbles are staying calm", "the side character has a fan club", "the big villain is waiting their turn", "the pen requested a dramatic break"],
    },
  },
  nature: {
    fr: {
      details: ["une serre où les plantes ont leur lumière", "un jardin suspendu au-dessus des allées", "un relief de montagne aux chemins lisibles", "un désert doré traversé par le vent", "une forêt où chaque sentier reste ouvert", "un bassin qui reflète le ciel", "une clairière idéale pour observer", "une aurore au-dessus des jardins", "des arbres placés hors des routes", "un paysage qui change avec la lumière"],
      asides: ["les plantes ont choisi le mode sieste", "le vent connaît le chemin sans panneau", "la mousse reste loin du passage", "les feuilles applaudissent sans faire de bruit", "le ruisseau a respecté le plan du jardin", "les oiseaux gardent leur propre itinéraire", "le soleil a réservé le belvédère", "la clairière ne cache aucune route", "les racines laissent la place aux promeneurs", "l’observation lente est au programme"],
    },
    en: {
      details: ["a greenhouse where every plant has its light", "a sky garden above the pathways", "a mountain ridge with clear trails", "a golden desert crossed by the breeze", "a forest where every path stays open", "a pond reflecting the sky", "a clearing made for careful observation", "an aurora above the gardens", "trees kept clear of the roads", "a landscape changing with the light"],
      asides: ["the plants chose nap mode", "the wind knows the way without a sign", "the moss stays off the path", "the leaves applaud quietly", "the stream followed the garden plan", "the birds keep their own itinerary", "the sun saved the lookout", "the clearing hides no roads", "the roots make room for walkers", "slow observation is on the schedule"],
    },
  },
  creation: {
    fr: {
      details: ["un atelier ouvert aux idées neuves", "une galerie organisée comme une exposition", "un studio où les outils sont à portée", "un laboratoire prêt pour un essai coloré", "une table de travail dégagée", "un espace maker tourné vers la fabrication", "des matières qui invitent à expérimenter", "une toile qui laisse respirer les formes", "une idée qui devient objet sous nos yeux", "un atelier où chaque projet trouve sa place"],
      asides: ["la première version a le droit d’exister", "les idées reçues ont laissé la place", "le désordre créatif reste dans sa zone", "le pinceau a rangé ses affaires", "la colle attend le feu vert", "les outils sont revenus à leur place", "la galerie ne juge pas les brouillons", "la prochaine idée est déjà en route", "le prototype a gardé ses angles", "la pause fait partie du processus"],
    },
    en: {
      details: ["a workshop open to fresh ideas", "a gallery arranged like an exhibition", "a studio with every tool within reach", "a lab ready for a colourful experiment", "a clear and ready workbench", "a maker space built for making", "materials inviting us to experiment", "a canvas giving every shape room", "an idea becoming an object before us", "a workshop where every project fits"],
      asides: ["the first draft is allowed to exist", "old assumptions made room for new ideas", "creative clutter stays in its own zone", "the paintbrush put its things away", "the glue is waiting for the signal", "the tools returned to their places", "the gallery does not judge rough drafts", "the next idea is already on its way", "the prototype kept all its edges", "a break is part of the process"],
    },
  },
} as const;

export type CentralWorldZone = keyof typeof zonePhrases;

const announcementCache = new Map<string, readonly string[]>();

export const getCentralWorldAnnouncements = (zone: string, locale: string, hour = new Date().getHours()): readonly string[] => {
  const selectedZone = zone in zonePhrases ? zone as CentralWorldZone : "exploration";
  const language = locale.toLowerCase().startsWith("fr") ? "fr" : "en";
  const key = `${selectedZone}:${language}`;
  let messages = announcementCache.get(key);
  if (!messages) {
    const phrases = zonePhrases[selectedZone][language];
    const generated: string[] = [];
    for (const opening of openings[language]) {
      for (const detail of phrases.details) {
        for (const aside of phrases.asides) {
          generated.push(`${opening} ${detail} ; ${aside}.`);
        }
      }
    }
    messages = generated;
    announcementCache.set(key, messages);
  }
  const hourOffset = ((Math.trunc(hour) % 24) * 41) % messages.length;
  return hourOffset ? [...messages.slice(hourOffset), ...messages.slice(0, hourOffset)] : messages;
};
