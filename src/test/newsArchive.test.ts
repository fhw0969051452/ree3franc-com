import { describe, expect, it } from 'vitest';
import { mergeArchivedNews } from '@/lib/newsArchive';

const article = (n: number, extra: Record<string, unknown> = {}) => ({
  slug: `source-article-${n}`,
  title: `Article ${n}`,
  source_path: `https://news.example/articles/${n}`,
  image: `https://img.example/${n}.jpg`,
  published_at: `2026-11-0${(n % 9) + 1}T10:00:00.000Z`,
  ...extra,
});

describe('news archive merge', () => {
  it('keeps every older article when new ones arrive, with no count or age limit', () => {
    const old = Array.from({ length: 1200 }, (_, n) => ({ ...article(n), __archivedAt: 1_000 + n }));
    const merged = mergeArchivedNews(old, [article(5000), article(5001)], 9_999_999);
    expect(merged).toHaveLength(1202);
    expect(merged.some(item => item.slug === 'source-article-0')).toBe(true);
  });
  it('never lets a different article with the same title replace an archived one', () => {
    const first = { ...article(1), title: 'Weekly roundup', __archivedAt: 10 };
    const second = { ...article(2), title: 'Weekly roundup', slug: first.slug };
    const merged = mergeArchivedNews([first], [second], 20);
    expect(merged).toHaveLength(2);
    expect(merged.map(item => item.source_path).sort()).toEqual([first.source_path, second.source_path].sort());
  });
  it('updates the same article without erasing its saved text, picture or archive date', () => {
    const saved = { ...article(3), content: 'Texte complet', __archivedAt: 10 };
    const merged = mergeArchivedNews([saved], [{ ...article(3), content: '', image: '' }], 99);
    expect(merged).toHaveLength(1);
    expect(merged[0].content).toBe('Texte complet');
    expect(merged[0].image).toBe('https://img.example/3.jpg');
    expect(merged[0].__archivedAt).toBe(10);
  });
  it('stores the original picture address, never a temporary on-screen copy', () => {
    const saved = { ...article(4), __archivedAt: 10 };
    const shown = { ...article(4), image: 'blob:http://localhost/abc', __remoteImage: 'https://img.example/4.jpg' };
    const merged = mergeArchivedNews([saved], [shown], 99);
    expect(merged[0].image).toBe('https://img.example/4.jpg');
    expect('__remoteImage' in merged[0]).toBe(false);
  });
});
