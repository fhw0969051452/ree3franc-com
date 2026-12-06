import { describe, expect, it } from 'vitest';
import { discoveryIdentity, varyDiscoveryCards } from './carouselVariety';

const cards = Array.from({ length: 100 }, (_, id) => ({ id, title: `Film ${id}` }));

describe('carousel discovery variety', () => {
  it('changes the sequence between visits and sections', () => {
    const first = varyDiscoveryCards(cards, 'visit-one:directory');
    expect(varyDiscoveryCards(cards, 'visit-two:directory').slice(0, 15)).not.toEqual(first.slice(0, 15));
    expect(varyDiscoveryCards(cards, 'visit-one:cinema').slice(0, 15)).not.toEqual(first.slice(0, 15));
  });
  it('puts recently shown cards after unseen cards when enough alternatives exist', () => {
    const recent = varyDiscoveryCards(cards, 'first').slice(0, 20).map(discoveryIdentity);
    const next = varyDiscoveryCards(cards, 'next', recent);
    expect(next.slice(0, 20).every(item => !recent.includes(discoveryIdentity(item)))).toBe(true);
    expect(next).toHaveLength(100);
  });
  it('retains a stable order on rerenders without mutating or losing the source', () => {
    const original = [...cards];
    expect(varyDiscoveryCards(cards, 'stable')).toEqual(varyDiscoveryCards([...cards], 'stable'));
    expect(cards).toEqual(original);
    expect(new Set(varyDiscoveryCards(cards, 'stable').map(item => item.id)).size).toBe(100);
  });
  it('deduplicates titles shared by catalogues and keeps small lists usable', () => {
    expect(varyDiscoveryCards([{ id: 1, title: 'Film' }, { id: 2, title: 'Film' }], 'small')).toHaveLength(1);
    expect(varyDiscoveryCards([], 'empty')).toEqual([]);
    expect(varyDiscoveryCards(cards.slice(0, 2), 'small', cards.map(discoveryIdentity))).toHaveLength(2);
  });
});