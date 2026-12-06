export type TrailerTitle = {
  id: number | string;
  idMal?: number;
  title: string | { english?: string; romaji?: string; native?: string };
  description?: string;
  coverImage?: { extraLarge?: string; large?: string };
  cover?: string;
  bannerImage?: string;
  banner?: string;
  genres?: string[];
  format?: string;
  year?: number | null;
  seasonYear?: number;
  trailerId?: string | null;
  trailer?: { id?: string; site?: string } | null;
};
export const titleTrailerId = (item?: TrailerTitle) => item?.trailerId || (item?.trailer?.id && (!item.trailer.site || item.trailer.site.toLowerCase() === 'youtube') ? item.trailer.id : undefined);
/** Localized search terms used to find public dubbed / subtitled trailer versions. */
export const DUB_TERMS: Record<string, string> = { fr:'bande annonce VF', en:'official trailer English dub', es:'tráiler doblado español', de:'Trailer deutsch', it:'trailer italiano doppiato', pt:'trailer dublado português', ja:'予告 日本語吹替', zh:'预告片 中文配音', ko:'예고편 한국어 더빙', ar:'إعلان مدبلج عربي', hi:'ट्रेलर हिंदी डब', ru:'трейлер русский дубляж', tr:'fragman türkçe dublaj', nl:'trailer nederlands', pl:'zwiastun dubbing pl', id:'trailer sulih suara indonesia', th:'ตัวอย่าง พากย์ไทย', vi:'trailer lồng tiếng việt' };
export const preloadImages = (urls: string[]) => urls.forEach(u => { const img = new Image(); img.decoding = 'async'; img.src = u; });
export const titleName = (item: TrailerTitle) => typeof item.title === 'string' ? item.title : item.title.english || item.title.romaji || item.title.native || '';
export const titlePoster = (item: TrailerTitle) => item.coverImage?.extraLarge || item.coverImage?.large || item.cover || item.bannerImage || item.banner || '';
export const cleanSynopsis = (text?: string | null) => String(text ?? '').replace(/<br\s*\/?\s*>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
const pending = new Map<string, Promise<string[]>>();
const unique = (urls: (string | undefined)[]) => [...new Set(urls.filter((u): u is string => Boolean(u)))].slice(0, 8);
const json = async (url: string) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Image source unavailable');
  return response.json();
};
import DUB_INDEX from '@/data/trailerDubs.json';
import GALLERY_INDEX from '@/data/titleGalleries.json';
import { dailyTitle } from './dailyCatalogue';
const normKey = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}_]/gu, '');
/** Pre-imported localized trailer (no runtime search). */
export const importedVersion = (item: TrailerTitle, lang: string): string | undefined => (DUB_INDEX as Record<string, Record<string, string>>)[normKey(titleName(item))]?.[lang];
export function titleImages(item: TrailerTitle, anime: boolean): Promise<string[]> {
  const stored = (GALLERY_INDEX as Record<string, string[]>)[normKey(titleName(item))];
  if (stored && (stored.length >= 8 || !anime)) return Promise.resolve(stored.slice(0, 8));
  const key = `central20158.gallery.v2.${anime ? 'anime' : 'screen'}.${item.id}`;
  try { const cached = JSON.parse(localStorage.getItem(key) || 'null'); if (Array.isArray(cached) && cached.length) return Promise.resolve(cached); } catch { /* Storage is optional. */ }
  const existing = pending.get(key);
  if (existing) return existing;
  const task = (async () => {
    const imported = await dailyTitle(titleName(item));
    const images: string[] = imported?.images || [];
    if (imported) return unique([...(stored || []), ...images, imported.cover]);
    try {
      if (anime) {
        const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
        try {
          const results = await json(`https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(titleName(item))}&page[limit]=5`);
          const match = results.data?.find((entry: any) => [entry.attributes?.canonicalTitle, ...Object.values(entry.attributes?.titles || {}), ...(entry.attributes?.abbreviatedTitles || [])].some(t => typeof t === 'string' && normalize(t) === normalize(titleName(item))));
          if (match) {
            const episodes = await json(`https://kitsu.io/api/edge/anime/${match.id}/episodes?page[limit]=20`);
            const stills = (episodes.data || []).map((entry: any) => entry.attributes?.thumbnail?.original).filter(Boolean);
            for (let i = 0; i < Math.min(8, stills.length); i++) images.push(stills[Math.floor(i * stills.length / Math.min(8, stills.length))]);
          }
        } catch { /* Try the secondary public archive. */ }
        if (images.length < 8) {
          const id = item.idMal || (await json(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(titleName(item))}&limit=1`)).data?.[0]?.mal_id;
          if (id) {
            const result = await json(`https://api.jikan.moe/v4/anime/${id}/pictures`);
            images.push(...(result.data || []).map((p: any) => p.jpg?.large_image_url || p.jpg?.image_url).filter(Boolean));
          }
        }
      } else {
        const match = await json(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(titleName(item))}`);
        // Exact matching avoids assigning another show's scenes to a movie.
        const normalized = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
        if (normalized(match.name || '') === normalized(titleName(item)) && !String(item.format || '').toLowerCase().includes('movie') && !String(item.format || '').toLowerCase().includes('film')) {
          const episodes = await json(`https://api.tvmaze.com/shows/${match.id}/episodes`);
          const stills = episodes.map((e: any) => e.image?.original || e.image?.medium).filter(Boolean);
          if (stills.length) for (let i = 0; i < Math.min(8, stills.length); i++) images.push(stills[Math.floor(i * stills.length / Math.min(8, stills.length))]);
          if (images.length < 8) {
            const artwork = await json(`https://api.tvmaze.com/shows/${match.id}/images`);
            images.push(...artwork.map((p: any) => p.resolutions?.original?.url).filter(Boolean));
          }
        }
      }
    } catch { /* Retain genuine existing artwork when a public source is unavailable. */ }
    const result = unique([...(stored || []), ...images, item.bannerImage, item.banner, titlePoster(item)]);
    if (result.length) try { localStorage.setItem(key, JSON.stringify(result)); } catch { /* Cache is best effort. */ }
    return result;
  })();
  pending.set(key, task);
  void task.finally(() => pending.delete(key));
  return task;
}
export const PRESENTATION_LABELS: Record<string, string[]> = {
 fr:['Présentation','Sélection','Synopsis','Précédent','Suivant','Lecture','Pause','Bande-annonce','Images indisponibles','Synopsis indisponible','Images'],
 en:['Presentation','Selection','Synopsis','Previous','Next','Play','Pause','Trailer','Images unavailable','Synopsis unavailable','Images'],
 es:['Presentación','Selección','Sinopsis','Anterior','Siguiente','Reproducir','Pausa','Tráiler','Imágenes no disponibles','Sinopsis no disponible','Imágenes'],
 de:['Darstellung','Auswahl','Inhalt','Zurück','Weiter','Abspielen','Pause','Trailer','Bilder nicht verfügbar','Inhalt nicht verfügbar','Bilder'],
 it:['Presentazione','Selezione','Sinossi','Precedente','Successivo','Riproduci','Pausa','Trailer','Immagini non disponibili','Sinossi non disponibile','Immagini'],
 pt:['Apresentação','Seleção','Sinopse','Anterior','Seguinte','Reproduzir','Pausa','Trailer','Imagens indisponíveis','Sinopse indisponível','Imagens'],
 ja:['表示','セレクション','あらすじ','前へ','次へ','再生','一時停止','予告編','画像なし','あらすじなし','画像'],
 zh:['展示','精选','剧情简介','上一项','下一项','播放','暂停','预告片','暂无图片','暂无简介','图片'],
 ko:['표시','선택','줄거리','이전','다음','재생','일시 정지','예고편','이미지 없음','줄거리 없음','이미지'],
 ar:['العرض','اختيار','ملخص','السابق','التالي','تشغيل','إيقاف مؤقت','إعلان','الصور غير متاحة','الملخص غير متاح','صور'],
 hi:['प्रस्तुति','चयन','सारांश','पिछला','अगला','चलाएं','रोकें','ट्रेलर','चित्र उपलब्ध नहीं','सारांश उपलब्ध नहीं','चित्र'],
 ru:['Вид','Подборка','Сюжет','Назад','Далее','Воспроизвести','Пауза','Трейлер','Нет изображений','Нет описания','Изображения'],
 tr:['Sunum','Seçim','Özet','Önceki','Sonraki','Oynat','Duraklat','Fragman','Görsel yok','Özet yok','Görseller'],
 nl:['Weergave','Selectie','Synopsis','Vorige','Volgende','Afspelen','Pauze','Trailer','Geen afbeeldingen','Geen synopsis','Afbeeldingen'],
 pl:['Widok','Wybór','Opis','Poprzedni','Następny','Odtwórz','Pauza','Zwiastun','Brak obrazów','Brak opisu','Obrazy'],
 id:['Tampilan','Pilihan','Sinopsis','Sebelumnya','Berikutnya','Putar','Jeda','Trailer','Gambar tidak tersedia','Sinopsis tidak tersedia','Gambar'],
 th:['การแสดง','คัดสรร','เรื่องย่อ','ก่อนหน้า','ถัดไป','เล่น','หยุด','ตัวอย่าง','ไม่มีภาพ','ไม่มีเรื่องย่อ','ภาพ'],
 vi:['Hiển thị','Lựa chọn','Tóm tắt','Trước','Tiếp','Phát','Tạm dừng','Trailer','Không có hình ảnh','Không có tóm tắt','Hình ảnh'],
};
