# Project architecture rules
- Use shared glass rim/depth and control tint tokens without overlays or replacement transforms, preserving media and gestures.
- Apply banner relief through shared semantic CSS tokens and delegated pointer events with individual CSS rotation, preserving carousel transforms, media controls and floating-banner resize/drag gestures.
- Keep rubric gestures on safe edges; device-local radial/ring layouts use keyboard/RTL navigation, non-passive wheel events and time-based damping.
- Share trailer presentation modes across catalogue pages; serve localized trailer versions and eight-image galleries from offline-imported static JSON (scripts/fetch-trailer-dubs.py), never runtime searches, so visitors trigger no paid or rate-limited lookups; fall back to cached public galleries when a title is not imported.
- Share raised capsule styling between article modes and phone navigation using global semantic surface tokens, preserving carousel positioning transforms.
- Persist button and rubric-carousel finishes independently in browser storage and apply scoped semantic token overrides so changing one never changes the other.

- Store uploaded brand artwork through Lovable Assets and import its pointer in the interface, so large media stays outside the repository.
- Version browser and installed-app icon URLs whenever brand imagery changes, so cached devices receive the new identity.
- Keep Footer outside routes; retain decoded media during local crossfades and gate timers/recovery on device-local quiet-reading and focal preferences.
- Use LocaleContext and static UI dictionaries for instant interface localization without paid translation services or reloads.
- Scope custom background images and slideshow selections by locale so changing one language never changes another language's visual rotation.
- Render image and video media through the shared 3D carousel so rotating reels behave consistently across catalog pages.
- Keep the unified Hub on a continuous render loop while visible, with bounded automatic recovery from stalls, because camera controls and animated announcements must remain responsive.
- Keep upcoming-card text preferences browser-local and apply semantic CSS palette tokens through a scoped wrapper so visitor choices require no service and do not recolor other pages.
- Keep every built-in background image in one numbered foreground slideshow, deduplicated by asset URL, so each image appears once per complete cycle before repetition.
- Autoplay imported clips in the floating banner in upload order via CDN; preserve other media and local pause, avoiding runtime lookups.
- Keep the garden ribbon mounted behind a transparent PremiumBorders layer in PageShell, and import framing styles directly from PremiumBorders, so both slideshow planes and frames survive navigation and refreshes.
- Store site-wide appearance and banner media lists in the `site_appearance` table (admin-write, public-read) with files in the private `banner-media` bucket served via signed URLs, so every visitor sees the same choices while only admins edit.

- Use manifest-based home-screen installation with stable identity/start URL and versioned app icons; retire old app-shell workers using scoped kill switches and register the dedicated notification-only worker without fetch caching, preserving user content and push capability while avoiding stale installed pages.
- Offer the same localized all-rubrics dialog on phones and desktop, with a compact touch navbar on phones, so navigation does not depend on rotating horizontal slots.
- Keep app installation inside the site-mode chooser using the browser's captured install event and platform-specific fallback instructions; publishing remains an editor action, never a visitor-controlled deployment.
- Generate the static, JavaScript-free directory pages (public/repertoire*.html) and their image sitemap at build time from catalogue sources, so crawlers index every title, poster and trailer without rendering the app.
- Bridge player energy and genre to the Studio through a mutable audio snapshot read inside the 3D frame loop, preventing audio visualization from triggering React renders.
- Keep the instanced Studio rig mounted across scenery changes; use persistent waypoint/action state, steering, blended poses and foot IK with local timed choreography and CC0 district models, avoiding runtime AI usage.

- Render the shared Studio rig and environment in every active site-mode category, selecting category props and versioned scenery; source animal GLBs as hosted CC0 assets to avoid geometry placeholders and external runtime dependencies.
- Keep day/night appearance in data-site-theme independently of category selection in data-site-mode, so delayed appearance loading cannot erase the chosen scene.

- Keep deterministic category/version scenery and scoped existing-audio playlists without autoplay or AI generation.

- Keep the carousel above independently scrolling settings so it is always visible.
- Share branded route metadata between browser and static generators, preserving per-title overrides and self-referencing URLs.
- Loupe de zoom globale : MagnifierLens (monté dans AppShell) suit le curseur sur cartes/carrousels/textes, zoom exponentiel borné 1–3 à la roulette avec origine sous le curseur, préférence locale `magnifier-enabled`, bascule via MagnifierBubble dans le FloatingDock ; ne jamais intercepter les champs de saisie ni le fond `border-background-image`.
- Images du répertoire statique : toujours grande taille (TVMaze original_untouched, Metahub poster/large, AniList cover/large→extraLarge, YouTube maxresdefault) pour les résultats vidéo Google ; les caches scripts/data/repertoire-*.json sont la source, régénérer via scripts/generate-repertoire.ts.
