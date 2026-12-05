export const MENU_FINISH_KEY = 'central20158.menu-finishes.v3';
export const MENU_LAYOUT_KEY = 'central20158.rubrics-layout.v3';
export const MOBILE_MENU_LAYOUT_KEY = 'central20158.rubrics-layout.mobile.v1';
export type MenuFinish = 'pearl' | 'dark';
export function readMenuFinishes(raw: string | null): { buttons: MenuFinish; carousel: MenuFinish } {
  try { const saved = JSON.parse(raw || 'null'); return { buttons: saved?.buttons === 'dark' ? 'dark' : 'pearl', carousel: saved?.carousel === 'dark' ? 'dark' : 'pearl' }; }
  catch { return { buttons: 'pearl', carousel: 'pearl' }; }
}
export type MenuLayout = 'grid' | 'poster' | 'ring' | 'radial';
export function readMenuLayout(raw: string | null): MenuLayout {
  return raw === 'grid' || raw === 'poster' || raw === 'ring' || raw === 'radial' ? raw : 'poster';
}
