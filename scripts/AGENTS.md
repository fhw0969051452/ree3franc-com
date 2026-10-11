# Scripts / static directory rules
- Generate the static, JavaScript-free directory pages (public/repertoire*.html) and their image sitemap at build time from catalogue sources, so crawlers index every title, poster and trailer without rendering the app.
- Static directory images are always large size (TVMaze original_untouched, Metahub poster/large, AniList cover/large→extraLarge, YouTube maxresdefault) for sharp Google video results; the scripts/data/repertoire-*.json caches are the source of truth — regenerate via scripts/generate-repertoire.ts.
- Localized trailer versions and eight-image galleries come from offline-imported static JSON (scripts/fetch-trailer-dubs.py), never runtime searches.
