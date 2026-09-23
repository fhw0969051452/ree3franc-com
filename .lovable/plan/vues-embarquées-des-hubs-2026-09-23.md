# Vues embarquées des Hubs

## Objectif
Ajouter aux Hubs Train et Baie des caméras qui suivent réellement un véhicule en mouvement, sans remplacer la navigation libre actuelle.

## Expérience proposée
- Ajouter un choix de véhicule : **Auto**, **Train** ou **Bateau** selon les véhicules présents dans la scène.
- Ajouter deux vues pour chaque véhicule :
  - **Première personne** : caméra à bord, orientée dans le sens du déplacement.
  - **Troisième personne** : caméra fluide derrière et légèrement au-dessus du véhicule.
- Permettre de passer instantanément d’un véhicule ou d’une vue à l’autre, puis de revenir à la navigation libre.
- Afficher des commandes compactes adaptées à la souris et au tactile, dans le style verre/RGB existant.
- Désactiver temporairement la caméra libre pendant une vue suivie afin d’éviter les conflits de mouvements.

## Réalisation technique
- Exposer une cible stable pour chaque véhicule suivi, avec position et orientation dans l’espace 3D.
- Ajouter une caméra embarquée avec interpolation indépendante de la fréquence d’image et changement fluide de cadrage.
- Utiliser les véhicules et trajectoires déjà présents, sans créer de circulation parallèle.
- Garder des hauteurs et distances propres à l’auto, au train et au bateau pour éviter que la caméra traverse leur carrosserie ou le décor.
- Prévoir une reprise sûre de la caméra libre lorsque le véhicule change, disparaît ou lorsque l’utilisateur quitte le mode embarqué.

## Vérification
- Tester les six combinaisons véhicule/vue sur ordinateur et mobile.
- Vérifier la fluidité, l’orientation, le retour à la navigation libre et l’absence de caméra sous le sol ou dans les bâtiments.
- Comparer deux captures espacées pour confirmer que la caméra suit bien le déplacement réel.

## Sécurité
- Conserver la lecture publique des musiques publiées, conformément au choix validé. La règle sera documentée comme accès public intentionnel plutôt que transformée en accès privé.
