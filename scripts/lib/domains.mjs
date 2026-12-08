export const PRIMARY_HOST = "gtgwhte.com";
const ALIAS_ROOTS = ["webgtgwhte.com", "animeofficiel.com", "ree-3.com", "ree3.com", "ree3franc.com", "lovanet.fr"];
export const ALIAS_HOSTS = ALIAS_ROOTS.flatMap((h) => [h, `www.${h}`]);
export const ALL_HOSTS = [PRIMARY_HOST, `www.${PRIMARY_HOST}`, ...ALIAS_HOSTS];
export const FEED_FILE = /^(rss(-[a-z0-9-]+)?\.xml|atom\.xml|feeds\.opml)$/;
