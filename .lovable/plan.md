# Menu 3D redimensionnable et mobile

## Objectif
Rendre le panneau des rubriques aussi maniable que la bannière vidéo, sur ordinateur et smartphone.

## Modifications
- Faire tourner le carrousel vers l’avant ou l’arrière avec la molette, sans faire défiler la page derrière le panneau.
- Augmenter l’espacement entre les rubriques quand le panneau est étiré, afin qu’elles restent lisibles près des bords.
- Ajouter une poignée discrète pour déplacer le panneau depuis son pourtour.
- Permettre de redimensionner le panneau depuis ses bords et ses angles, dans des limites adaptées à l’écran.
- Ajouter des commandes uniquement par icônes pour réduire, restaurer et agrandir le panneau.
- Conserver l’ouverture actuelle comme taille et position par défaut, puis mémoriser les réglages sur l’appareil.
- Garder le glissement souris/tactile du carrousel et les styles sombre/nacré indépendants.

## Vérification
- Tester la molette dans les deux sens et confirmer que la page ne bouge pas derrière.
- Tester déplacement, réduction, agrandissement et redimensionnement sur ordinateur et smartphone.
- Vérifier que les rubriques restent accessibles, espacées et sans chevauchement.

## Détails techniques
- Le panneau conservera une zone d’en-tête comme poignée de déplacement et huit zones de redimensionnement sur son pourtour.
- La taille du cercle 3D sera calculée depuis la largeur disponible du panneau, avec des bornes pour éviter le hors-écran.
- Les dimensions et la position seront enregistrées localement, sans modifier les choix des autres visiteurs.
