# Plan

- Faire apparaître la barre de navigation dès qu'une page change ou qu'il y a une activité utilisateur.
- La masquer automatiquement après 1 minute sans activité, en gardant une icône visible pour la rappeler.
- Ajouter un bouton dans la navigation pour basculer entre trois positions : barre actuelle en haut, colonne verticale à gauche, colonne verticale à droite.
- Garder le choix de position en mémoire sur l'appareil.
- Optimiser l'affichage mobile sans réactiver les panneaux lourds : viewport mobile réel, barre compacte, icônes accessibles, largeur sans débordement.
- Vérifier sur bureau et mobile que la navigation s'ouvre, se masque, se replace et reste utilisable.

## Détails techniques

- Modifier `Navbar` pour gérer l'activité, le délai de 60 secondes et le mode d'ancrage.
- Ajouter les styles CSS nécessaires pour l'état masqué et les dispositions verticales gauche/droite.
- Mettre à jour les métadonnées viewport pour un rendu mobile adapté.
- Ne pas toucher aux tâches automatiques ni aux services externes.
