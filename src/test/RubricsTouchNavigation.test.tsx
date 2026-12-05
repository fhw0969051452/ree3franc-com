import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Home } from 'lucide-react';
import { Rubrics3DCarousel } from '@/components/Rubrics3DCarousel';
import { MENU_LAYOUT_KEY } from '@/lib/menuDefaults';

vi.mock('@/contexts/LocaleContext', () => ({ useLocale: () => ({ locale: 'fr' }) }));
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });

it.each(['grid', 'poster', 'radial'])('keeps the next link tap working after native touch scrolling in %s mode', layout => {
  localStorage.setItem(MENU_LAYOUT_KEY, layout);
  const onPick = vi.fn();
  render(<MemoryRouter><Rubrics3DCarousel items={[{ to: '/chaines', label: 'Nos chaînes', icon: Home }]} onPick={onPick} isActive={() => false} /></MemoryRouter>);
  fireEvent.pointerCancel(screen.getByTestId('rubrics-3d-carousel'));
  fireEvent.click(screen.getByRole('link', { name: 'Nos chaînes' }));
  expect(onPick).toHaveBeenCalledTimes(1);
});