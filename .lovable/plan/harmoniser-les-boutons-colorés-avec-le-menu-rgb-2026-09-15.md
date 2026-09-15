# Harmoniser les boutons colorés avec le menu RGB

## Résultat attendu
- Remplacer les fonds bleus ou colorés des boutons textuels par un verre sombre et translucide uniforme.
- Appliquer aux textes la police Orbitron et le dégradé RGB animé déjà utilisé dans le menu principal.
- Harmoniser aussi les petites pastilles avec chiffres, les boutons de langue, filtres, versions vidéo et commandes situées sous les lecteurs.
- Conserver les icônes lisibles avec un léger halo RGB, sans transformer les cartes, champs de formulaire ni éléments purement décoratifs.

## Mise en œuvre
- Ajouter un style global limité au contenu public des pages et aux contrôles interactifs ayant actuellement un fond coloré.
- Prévoir une classe d’exclusion explicite pour les boutons qui doivent conserver une couleur fonctionnelle, notamment les actions destructives ou états d’alerte.
- Faire hériter les composants de boutons communs du même traitement afin de couvrir toutes les rubriques actuelles et futures.
- Respecter la réduction des animations demandée par le navigateur.

## Vérification
- Contrôler sur ordinateur et mobile les pages Actus, Sélection et Cinéma.
- Vérifier les boutons de langue et la pastille de compteur montrés dans les captures.
- Vérifier que les textes restent lisibles, que les boutons restent cliquables et que les mises en page ne bougent pas.
