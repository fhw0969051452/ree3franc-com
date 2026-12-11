export const DAILY_LIMITS = { newTitles: 24, updatedTitles: 48, channels: 40, uploadsPerChannel: 15, images: 8, detailRequests: 12 } as const;
export const titleKey = (s = '') => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export const isVerticalVideo = (s: string) => /#shorts?\b|\[(?:shorts?|vertical(?:\s+video)?)\]|\((?:shorts?|vertical(?:\s+video)?)\)|\bshorts?\s*(?:[|–—-]|$)/i.test(s);
export const isTrailer = (s: string) => /trailer|teaser|bande.?annonce|tráiler|予告|ティザー|예고|预告|fragman|ตัวอย่าง|إعلان|\bPV\b/i.test(s) && !/\bshorts?\b|recap|interview|reaction|making.of|behind the scenes|full episode|music video|character.?PV|キャラクターPV|第\d+話/i.test(s);
export const isImportableVideo = (s: string) => isTrailer(s) || isVerticalVideo(s);
export function trailerName(s: string) {
  return s.replace(/^[\s\[\(]*(?:official trailer|bande.?annonce|tráiler oficial)[\s\]\):–—-]*/i, '').split(/\s+[|–—]\s+|\s+-\s+/)[0].replace(/\s*[:(\[]?\s*(?:official|officiel|trailer|teaser|bande.?annonce|tráiler|VF\b|VOSTFR\b|Netflix\b|Prime Video\b).*$/i, '').replace(/[\s:([\]-]+$/, '').trim();
}
export function explicitVersion(title: string): string {
  if (/\bVOSTFR\b|sous.titr.{0,12}fran/i.test(title)) return 'vostfr';
  if (/\bVF\b|version française|doubl.{0,10}fran/i.test(title)) return 'vf';
  if (/subtit|subbed|\bsub\b|subtitul|sottotitol|字幕|자막/i.test(title)) return 'sub';
  if (/\bdub\b|dubbed|doblad|dublad|doppiat|synchron|吹替/i.test(title)) return 'dub';
  if (/\bVO\b|version originale|original version|original audio/i.test(title)) return 'vo';
  return 'regional'; // A channel language is not proof of its audio or subtitle track.
}
export function uniqueImages(urls: unknown[]): string[] {
  return [...new Set(urls.filter((u): u is string => typeof u === 'string' && /^https:\/\//.test(u)))].slice(0, DAILY_LIMITS.images);
}
export function mergeVersions<T extends { id: string }>(previous: T[], incoming: T[]): T[] {
  return [...new Map([...previous, ...incoming].map(v => [v.id, v])).values()];
}
/** Only explicit distributor identifiers join differently translated names. */
export function providerWorkId(description: string): string | undefined {
  const netflix = description.match(/netflix\.com\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?title\/(\d+)/i);
  if (netflix) return `netflix:${netflix[1]}`;
  const prime = description.match(/primevideo\.com\/(?:[^\s?#]*\/)?(?:detail|dp)\/(?:[^\s/]+\/)?([A-Z0-9]{10})(?:[/?#\s]|$)/i);
  if (prime) return `prime:${prime[1].toUpperCase()}`;
  return undefined;
}