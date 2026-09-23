# Améliorer les annonces des Hubs Train et Baie

## Objectif
Enrichir le système existant sans service IA payant, en conservant les milliers de variations et en rendant les annonces plus vivantes, positives, locales et utiles.

## Modifications prévues
- Étendre le réservoir d’annonces humoristiques avec plusieurs thèmes : voyage, parc, météo agréable, entraide, musique, gourmandise, cinéma, séries, actualités positives et prochaines sorties anime.
- Ajouter des profils d’intonation clairement distincts : douce, chaleureuse, fière, énergique, posée, avec voix masculines et féminines selon les voix disponibles sur l’appareil.
- Créer des annonces en plusieurs répliques : une annonceuse passe la parole à un autre quai, un annonceur répond, puis une invitation est adressée aux voyageurs et visiteurs.
- Utiliser les titres locaux disponibles du site pour évoquer ponctuellement Actualités, Cinéma et Prochainement, avec un texte positif et sans inventer de faits sensibles.
- Appliquer ce système aux deux ambiances du Hub : gare et baie/quai littoral, avec un vocabulaire adapté à chaque lieu.
- Faire tourner plusieurs annonces de quais dans une même séquence, sans superposer des voix de façon incompréhensible : léger décalage spatial et temporel, priorité aux messages utiles, arrêt propre en cas de mode muet.
- Renforcer l’anti-répétition en mémorisant les textes, thèmes, intervenants et structures récemment utilisés.

## Contrôles
- Conserver les boutons actuels et ajouter les nouvelles catégories au bouton Rigolo plutôt que multiplier les commandes.
- Vérifier la lecture, le mode muet, les voix disponibles, l’affichage du texte et l’alternance Train/Baie.
- Vérifier que le site compile et qu’aucun appel IA payant ni tâche en arrière-plan n’est ajouté.

## Détails techniques
- Génération locale déterministe à partir de banques de modèles et de contenus déjà stockés dans le projet.
- Synthèse vocale native du navigateur uniquement, avec sélection prioritaire des voix naturelles/locales.
- File d’annonces séquencée pour simuler plusieurs quais sans annuler la réplique précédente.
