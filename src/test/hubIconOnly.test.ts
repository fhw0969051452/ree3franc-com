import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ICON_ONLY_RUBRIC_NAMES, rubricAriaName } from '@/lib/rubricNames';

it('hub rubric has no visible words', () => {
  const navbar = readFileSync('src/components/Navbar.tsx', 'utf8');
  expect(navbar).toContain('icon: Compass, label: ""');
  expect(navbar).not.toContain('"Hub 3D"');
});

it('hub keeps an accessible name for screen readers', () => {
  expect(ICON_ONLY_RUBRIC_NAMES['/hub-gare']).toBe('Gare Centrale');
  expect(rubricAriaName({ to: '/hub-gare', label: '' })).toBe('Gare Centrale');
  expect(rubricAriaName({ to: '/actus', label: 'Actus' })).toBe('Actus');
});
