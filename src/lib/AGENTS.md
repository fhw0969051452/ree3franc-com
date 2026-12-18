- Moments rows list every retired clip (code lists, admin-hidden slideshow clips, git-recovered pointers in src/data/momentsArchive.json and src/assets/moments-archive) with no count limit; players use preload=none and play one at a time.
- Dismiss launch artwork after mounted React content paints, with a safety timeout only; never delay page visibility for window load or background media downloads.
- Selection/Cinéma service section: centred Partenaires button with the owner's services-showcase clips below it; retired Selection backdrop clips are listed on Moments.

- Keep the current opening trio ahead of cached automatic and manual slideshow orders; retain the rest without duplicates so returning visitors see the latest supplied clips first.
- Reconcile retired banner artwork by both ID and URL and never reinsert it as fallback, so cached and hosted lists cannot restore it.
- The floating banner reconciles video-only media and an empty built-in music list; Studio uses an empty-catalogue player without fetching old tracks, preserving other players and future local imports.
