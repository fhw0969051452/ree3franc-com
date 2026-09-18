# Refaire Connexion, les fonds vidéo et le Studio IA

## Résultat attendu
- La page Connexion affiche la navigation complète du site sans masquer le formulaire.
- Chaque vidéo de fond se lit jusqu’à sa vraie fin, disparaît pendant 20 secondes sur un fond propre, puis recommence depuis le début sans rester figée sur sa dernière image.
- Le Studio IA devient une galerie 3D immersive avec trois nouveaux personnages complets et animés : **Éclaireur**, **Architecte** et **Sentinelle**.

## Direction visuelle retenue
- Palette **Menthe maritime** : vert-noir profond, menthe vive, cyan et blanc givré.
- Titres en **Sora**, textes et commandes en **Manrope**.
- Présentation en **galerie immersive** : trois portails sélectionnables, une grande scène active et des informations/actions intégrées autour de la scène.
- Style inspiré des univers Ferry et Train : quais vitrés, eau animée, passerelles, piliers, balises et circulation lumineuse, sans copier la scène complète ni alourdir la page.

## Changements
1. **Connexion**
   - Encapsuler la page dans la structure commune afin d’afficher le menu et la vidéo de fond globale.
   - Conserver le formulaire au premier plan, avec un espace suffisant pour le menu dans ses trois positions.
   - Retirer la vidéo de fond locale redondante afin d’éviter deux vidéos superposées.

2. **Boucle des vidéos de fond**
   - Remplacer l’attente sur la dernière image par une vraie phase de repos : masquer la vidéo dès l’événement de fin et remettre sa lecture au début.
   - Attendre 20 secondes sur un fond neutre/translucide, puis réafficher la vidéo et relancer la lecture.
   - Distinguer une fin réelle d’un blocage prématuré grâce à la progression temporelle, avec reprise contrôlée uniquement si l’image n’avance plus avant la fin.
   - Respecter la pause manuelle choisie dans le menu.

3. **Studio IA 3D**
   - Reconstruire les trois anciens modèles procéduraux en personnages articulés plus complets : tête, visage/visière, torse multicouche, bras, mains, jambes, accessoires et animations propres.
   - **Éclaireur** : guide portuaire agile, gestes d’accueil, balise flottante et décor de quai maritime.
   - **Architecte** : opérateur des flux, panneaux orbitaux interactifs, gestes de contrôle et décor de terminal vitré.
   - **Sentinelle** : protecteur du passage, armure articulée, phare énergétique et décor de porte monumentale.
   - Ajouter des réactions au pointeur, une caméra orbitale limitée et des animations fluides calculées avec le temps réel.
   - Remplacer tous les anciens noms dans les onglets, textes et fonctions visibles.

4. **Fluidité et vérification**
   - Utiliser les réglages de performance existants des hubs : résolution plafonnée, détails adaptés à l’appareil, ombres limitées et objets animés en nombre maîtrisé.
   - Vérifier dans le navigateur la page Connexion, les trois personnages, les interactions, les dimensions bureau/mobile et une boucle vidéo complète avec sa pause de 20 secondes.
