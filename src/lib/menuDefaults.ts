export const MENU_FINISH_KEY = 'central20158.menu-finishes.v3';
export const MENU_LAYOUT_KEY = 'central20158.rubrics-layout.v2';
export type MenuFinish = 'pearl' | 'dark';
export function readMenuFinishes(raw: string | null): { buttons: MenuFinish; carousel: MenuFinish } {
  try { const saved = JSON.parse(raw || 'null'); return { buttons: saved?.buttons === 'dark' ? 'dark' : 'pearl', carousel: saved?.carousel === 'dark' ? 'dark' : 'pearl' }; }
  catch { return { buttons: 'pearl', carousel: 'pearl' }; }
}
export function readMenuLayout(raw: string | null): 'ring' | 'radial' { return raw === 'ring' ? 'ring' : 'radial'; }
