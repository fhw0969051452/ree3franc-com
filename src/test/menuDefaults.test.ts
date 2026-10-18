import { expect, it } from 'vitest';
import { readMenuFinishes, readMenuLayout } from '@/lib/menuDefaults';
it('defaults to pearl buttons and carousel', () => { expect(readMenuFinishes(null)).toEqual({buttons:'pearl',carousel:'pearl'}); });
it('defaults to radial circle', () => { expect(readMenuLayout(null)).toBe('radial'); });
it('keeps independent finishes', () => { expect(readMenuFinishes('{"buttons":"dark","carousel":"pearl"}')).toEqual({buttons:'dark',carousel:'pearl'}); });
it('keeps ring preference', () => { expect(readMenuLayout('ring')).toBe('ring'); });
