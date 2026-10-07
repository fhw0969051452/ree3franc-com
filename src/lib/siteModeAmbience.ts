/** Hand-picked genre families: no generated music or autoplay. */
export const SITE_AMBIENCE: Record<string, string[]> = {
  gaming: ["electro", "dubstep", "lofi"],
  cinema: ["cinema", "classique", "jazz"],
  music: ["electro", "jazz", "pop", "rock", "lofi"],
  sport: ["pop", "electro", "rock"],
  pets: ["ambiance", "lofi", "classique"],
  exploration: ["cinema", "ambiance", "celtique"],
  racing: ["electro", "rock", "dubstep"],
  anime: ["pop", "cinema", "classique"],
  nature: ["ambiance", "celtique", "classique"],
  creation: ["lofi", "jazz", "ambiance"],
};

export const MODE_LAYOUTS: Record<string, string[]> = {
  gaming: ["tournament", "arcade", "tactical", "portal", "broadcast"],
  cinema: ["premiere", "screening", "retro", "panorama", "festival"],
  music: ["dj-fountain", "vinyl-lounge", "live-studio", "dance-club", "open-festival"],
  sport: ["stadium", "street-court", "fitness", "team-arena", "combat-ring"],
  pets: ["shelter", "wildlife", "cat-garden", "water-garden", "agility"],
  exploration: ["observatory", "polar", "ruins", "harbour", "expedition"],
  racing: ["paddock", "rally", "urban-sprint", "light-track", "retro-garage"],
  anime: ["dojo", "pastel-town", "ink-gallery", "mecha-bay", "fantasy-gates"],
  nature: ["forest", "greenhouse", "mountain", "dunes", "aurora"],
  creation: ["atelier", "laboratory", "gallery", "maker", "sculpture-court"],
};