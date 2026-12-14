# Daily catalogue
- Run the no-AI daily import from the existing secret-protected refresh task; claim one UTC day atomically before requests and retain failed attempts until the next day, so parallel or repeated triggers cannot multiply work.
- Bound channel reads, new titles, updates and enrichment separately; publish only stored official YouTube IDs and real images, preserve language variants, and join translated names only with confirmed aliases or distributor work IDs.
- Daily catalogue rows are public-read and service-write; manual triggers require a verified admin session, never browser-stored roles.
- Import opted-in public social channels through the existing refresh and a separate atomic UTC-day claim; resolve official YouTube IDs, refresh a bounded recent library and remove unavailable imported videos without touching manual media. Keep official visible embeds and never extract audio.
- Keep image fetches bounded and host-validated at every redirect; approved oversized pictures redirect to their originals with the API CORS headers, so display fallback never becomes an open fetcher.
