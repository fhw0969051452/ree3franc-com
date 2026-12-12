const announcements = {
  gaming: {
    fr: [
      "Le tableau des scores promet de rester humble. Il n’a pas encore vu vos réflexes.",
      "Le prochain niveau est tout près : suivez les lumières, pas le joueur qui prétend connaître un raccourci.",
      "Une ovation pour l’équipe qui a enfin trouvé le bouton « commencer ».",
    ],
    en: [
      "The scoreboard promises to stay humble. It has not seen your reflexes yet.",
      "The next level is close: follow the lights, not the player claiming to know a shortcut.",
      "A round of applause for the team that finally found the start button.",
    ],
  },
  cinema: {
    fr: [
      "La séance va commencer. Les spoilers, eux, restent priés d’attendre dehors.",
      "Rangée du milieu : vue idéale, popcorn à portée, critique de cinéma en mode silencieux.",
      "Le générique de fin n’est pas une invitation à partir avant la scène bonus.",
    ],
    en: [
      "The screening is about to begin. Spoilers are kindly asked to wait outside.",
      "Middle row: ideal view, popcorn within reach, film critic in silent mode.",
      "The end credits are not an invitation to leave before the bonus scene.",
    ],
  },
  music: {
    fr: [
      "Le tempo est bon. Le chef d’orchestre imaginaire vient de recevoir une standing ovation.",
      "La prochaine note est à vous. Pas besoin de savoir où se trouve le bouton du solo.",
      "Le silence entre deux morceaux fait aussi partie de la playlist.",
    ],
    en: [
      "The tempo is just right. The imaginary conductor has received a standing ovation.",
      "The next note is yours. No need to know where the solo button is.",
      "The quiet between two tracks is part of the playlist too.",
    ],
  },
  sport: {
    fr: [
      "Échauffement terminé : même les lacets sont prêts pour la finale.",
      "Belle action ! Le banc de touche applaudit, et il n’a pourtant pas de mains.",
      "Le fair-play marque toujours des points, même quand le tableau ne le montre pas.",
    ],
    en: [
      "Warm-up complete: even the shoelaces are ready for the final.",
      "Great play! The bench is applauding, despite having no hands.",
      "Good sportsmanship always scores, even when the board does not show it.",
    ],
  },
  pets: {
    fr: [
      "Le comité félin a inspecté les coussins. Verdict : tous sont officiellement réservés.",
      "Le chien-guide du quartier affirme que chaque détour mène à une friandise. Il négocie.",
      "Petit rappel : les caresses sont sur invitation, les croquettes aussi.",
    ],
    en: [
      "The feline committee inspected the cushions. Verdict: all are officially reserved.",
      "The neighborhood guide dog says every detour leads to a treat. He is negotiating.",
      "A little reminder: pets are by invitation, and so are the treats.",
    ],
  },
  exploration: {
    fr: [
      "Nouvel horizon repéré. La boussole est confiante, même si elle pointe parfois vers le goûter.",
      "La carte se déplie sans fin. Le cartographe demande juste une pause café.",
      "Un passage s’ouvre au loin : chaussures confortables vivement recommandées.",
    ],
    en: [
      "New horizon spotted. The compass is confident, even when it points toward snacks.",
      "The map unfolds without end. The cartographer just asks for a coffee break.",
      "A passage opens in the distance: comfortable shoes strongly recommended.",
    ],
  },
  racing: {
    fr: [
      "Paddock ouvert : les pneus sont gonflés et le copilote a retrouvé la carte.",
      "Virage propre ! Le chronomètre n’a pas tout vu, mais il est impressionné.",
      "La ligne d’arrivée ne bouge pas. C’est déjà un excellent début.",
    ],
    en: [
      "Paddock open: tires are inflated and the co-driver found the map.",
      "Clean corner! The timer did not see everything, but it is impressed.",
      "The finish line is not moving. That is already a great start.",
    ],
  },
  anime: {
    fr: [
      "La pose héroïque est validée. Le vent dans les cheveux reste optionnel.",
      "Épisode suivant bientôt : le résumé dure moins longtemps que le générique.",
      "Le pouvoir de l’amitié est puissant. Une bonne connexion aide aussi.",
    ],
    en: [
      "Hero pose approved. Wind in your hair is optional.",
      "Next episode soon: the recap is shorter than the opening credits.",
      "The power of friendship is strong. A good connection helps too.",
    ],
  },
  nature: {
    fr: [
      "Les plantes du jardin ont demandé une playlist. Elles ont choisi le mode sieste.",
      "Observation du jour : prendre son temps est une activité parfaitement valable.",
      "Le vent connaît le chemin. Il refuse simplement de donner des indications.",
    ],
    en: [
      "The garden plants asked for a playlist. They chose nap mode.",
      "Today's observation: taking your time is a perfectly valid activity.",
      "The wind knows the way. It simply refuses to give directions.",
    ],
  },
  creation: {
    fr: [
      "Atelier ouvert : les idées reçues sont priées de laisser la place aux idées neuves.",
      "La première version n’a pas besoin d’être parfaite. Elle doit juste exister.",
      "Un pinceau, une touche, une idée : le désordre créatif est sous contrôle (presque).",
    ],
    en: [
      "Studio open: old ideas are kindly asked to make room for new ones.",
      "The first draft does not need to be perfect. It just needs to exist.",
      "A brush, a touch, an idea: creative chaos is under control (almost).",
    ],
  },
} as const;

export type CentralWorldZone = keyof typeof announcements;

export const getCentralWorldAnnouncements = (zone: string, locale: string): readonly string[] => {
  const selectedZone = zone in announcements ? zone as CentralWorldZone : "exploration";
  const language = locale.toLowerCase().startsWith("fr") ? "fr" : "en";
  return announcements[selectedZone][language];
};
