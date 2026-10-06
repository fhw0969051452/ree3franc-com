# Images de fond propres à chaque langue

## Résultat
- Chaque langue conservera sa propre liste d’images du défilement.
- Les 20 images actuelles resteront le défilement français par défaut.
- Les autres langues pourront recevoir leurs propres images depuis le gestionnaire de fonds, sans modifier le français.
- Un changement de langue actualisera immédiatement le fond affiché.

## Mise en œuvre
- Séparer dans le navigateur les images ajoutées et la sélection du défilement par langue.
- Relier le fond global et le gestionnaire d’images à la langue actuellement choisie.
- Afficher clairement dans le gestionnaire la langue dont les images sont en cours de modification.
- Conserver les anciens choix comme choix français afin de ne pas perdre la configuration existante.
- Vérifier le changement français/anglais et l’ajout/retrait indépendant d’une image.

## Détails techniques
- Faire évoluer les fonctions de fonds pour accepter le code langue et utiliser des clés de stockage versionnées par langue.
- Réagir à l’événement de changement de langue dans le fond global.
- Enregistrer cette règle d’architecture et valider le résultat dans l’aperçu.
