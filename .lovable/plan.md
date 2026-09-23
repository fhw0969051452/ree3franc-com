# Vidéo du bas de page et gestion manuelle des annonces

## Résultat attendu
- Lire la nouvelle vidéo juste après la vidéo actuellement affichée sous le menu de bas de page, puis recommencer la séquence proprement.
- Ajouter une page administrateur dédiée aux annonces des Hubs Train et Baie.
- Permettre de créer, modifier, planifier, activer, désactiver et supprimer chaque annonce sans génération automatique.
- Fournir une annonce locale prête à l’emploi pour chacun des lieux demandés : marina, parc, pont piscine, gares satellites, cinéma et pavillon Anime.

## Interface
- Calendrier mensuel avec sélection d’un jour et liste des annonces prévues.
- Formulaire comprenant le Hub, le lieu, le texte, la langue, la voix, l’ambiance, la date, l’heure de début et l’heure de fin.
- Bouton d’aperçu vocal utilisant les voix locales de l’appareil.
- Interrupteur individuel pour activer ou désactiver une annonce.
- États clairs : active, programmée, terminée ou désactivée.
- Accès depuis l’administration existante et protection réservée au rôle administrateur.

## Fonctionnement dans les Hubs
- Les Hubs chargent les annonces manuelles actives correspondant au lieu, au Hub et au créneau horaire.
- La voix, la langue et l’ambiance enregistrées sont respectées à la lecture.
- Les annonces manuelles fonctionnent seules, sans appel IA et sans dépendre du générateur aléatoire existant.
- Le générateur actuel reste disponible uniquement comme repli quand aucune annonce manuelle active n’est planifiée.

## Données et sécurité
- Ajouter un registre persistant d’annonces dans Lovable Cloud avec contrôle d’accès : lecture publique des annonces actives, gestion réservée aux administrateurs.
- Ajouter les six variations initiales demandées, modifiables depuis la page de gestion.
- Aucun appel IA, aucune génération en arrière-plan et aucun coût IA pour cette fonctionnalité.

## Vérification
- Vérifier la séquence des deux vidéos du bas de page.
- Vérifier création, modification, calendrier et activation/désactivation avec un compte administrateur.
- Vérifier la lecture d’une annonce planifiée dans chaque Hub sur ordinateur et mobile.
