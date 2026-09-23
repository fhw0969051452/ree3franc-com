# Navigation libre et vues embarquées du Hub unifié

## Objectif
Transformer le Hub Train/Baie déjà fusionné en une seule expérience 3D continue : navigation libre fluide sans boutons obligatoires, vraies vues embarquées train/auto/bateau et contrôles communs uniques.

## Expérience proposée
- Ajouter une **Vue libre complète** couvrant la ville, la gare, le parc et la baie dans la même scène.
- Permettre de maintenir la souris ou le doigt sur la scène puis de glisser : vers le haut pour avancer, vers le bas pour reculer et latéralement pour se déplacer de côté, avec accélération, freinage et inertie douce.
- Conserver la rotation et le zoom naturels, et ajouter les touches directionnelles/WASD comme alternative sur ordinateur.
- Ajouter une vue panoramique du parc entier accessible depuis le panneau caméra.
- Regrouper les vues **Libre**, **Train**, **Auto** et **Bateau** dans un seul panneau compact, utilisable sur ordinateur et mobile.
- Garder une seule colonne commune sur le bord pour le son et le mode nuit, sans doublon entre les deux zones.

## Vues embarquées réelles
- Relier directement la caméra aux objets 3D animés visibles dans la scène unifiée, sans capture, image intermédiaire ni attente liée au rendu.
- Exposer les références et orientations réelles du train et de l’auto depuis la ville intégrée, comme c’est déjà le cas pour le bateau en mouvement.
- Proposer pour chaque véhicule une vue à bord et une vue de suivi extérieur.
- Calculer les décalages de caméra dans l’orientation locale de chaque véhicule afin que la caméra reste réellement devant/derrière lui dans les virages.
- Adapter automatiquement hauteur, distance et champ de vision aux petits écrans.

## Déplacements sûrs
- Utiliser les voies existantes du train, les routes existantes de l’auto et les couloirs maritimes existants du bateau.
- Empêcher la caméra libre de traverser bâtiments, murs, arbres, poteaux et véhicules par détection avant déplacement, glissement le long des obstacles et limites du monde.
- Protéger les caméras de suivi avec un contrôle de visibilité entre le véhicule et la caméra : si un obstacle coupe la vue, rapprocher temporairement la caméra plutôt que traverser le décor.
- Borner la hauteur et l’étendue de navigation afin d’éviter le sol, l’eau et l’extérieur du parc.

## Réalisation technique
- Étendre la réplique Train intégrée pour transmettre au monde parent les références vivantes du train et de l’auto.
- Remplacer les contrôleurs séparés par un seul gestionnaire de caméra dans `FerryBackground`, propriétaire des modes libre, panoramique et embarqués.
- Ajouter une navigation continue basée sur le temps écoulé, avec mouvements relatifs à l’orientation de la caméra et vitesse stable quelle que soit la fluidité de l’appareil.
- Suspendre automatiquement la navigation libre lorsqu’une vue embarquée est active, puis la restaurer proprement au retour en mode libre.
- Conserver un seul rendu 3D et un seul jeu de commandes son/nuit pour éviter superposition et concurrence entre caméras.

## Vérification
- Tester souris, appui long, tactile, molette et clavier dans les zones ville, gare, parc et baie.
- Vérifier les six vues embarquées et leur retour en vue libre sur ordinateur et mobile.
- Comparer des captures espacées pour confirmer le suivi en temps réel du train, de l’auto et du bateau.
- Vérifier visuellement que la caméra et les véhicules ne traversent ni murs, ni bâtiments, ni arbres, ni poteaux.
- Contrôler l’absence de commandes son/nuit en double et l’absence d’erreurs dans la console.
