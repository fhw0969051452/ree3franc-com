// Rubriques affichées sous forme d'icône seule : le nom reste réservé aux
// lecteurs d'écran, aux info-bulles et aux métadonnées, jamais affiché en clair.
export const ICON_ONLY_RUBRIC_NAMES: Record<string, string> = {
  "/hub-gare": "Gare Centrale",
};

export const rubricAriaName = (item: { to: string; label: string }) =>
  item.label || ICON_ONLY_RUBRIC_NAMES[item.to] || "";
