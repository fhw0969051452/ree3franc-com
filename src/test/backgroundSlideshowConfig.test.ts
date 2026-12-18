import { describe, expect, it } from 'vitest';
import { applyManualOrder, buildBackgroundScenes, listBackgroundEntries, normalizeBackgroundConfig, permanentlyExcludeBackgroundScene, EMPTY_BACKGROUND_CONFIG } from '@/lib/backgroundSlideshowConfig';
import { GENERATED_BACKGROUND_SCENES } from '@/lib/generatedBackgroundScenes';

const upload = { id: 'admin-1', path: '1.mp4', posterPath: '1.jpg', name: 'nouvelle.mp4', theme: 'vaisseau', added: 20261121 };

describe('diaporama géré depuis la page admin', () => {
  it('permanent removal excludes built-ins from playback and restoration lists', () => {
    const config = permanentlyExcludeBackgroundScene({ ...EMPTY_BACKGROUND_CONFIG, order: ['uploaded-87'], hidden: ['uploaded-87'] }, 'uploaded-87');
    expect(config.deleted).toEqual(['uploaded-87']);
    expect(config.order).toEqual([]);
    expect(listBackgroundEntries(config, {}).some(s => s.id === 'uploaded-87')).toBe(false);
    expect(buildBackgroundScenes(normalizeBackgroundConfig(config), {}).some(s => s.id === 'uploaded-87')).toBe(false);
  });
  it('permanent removal drops uploaded files from the published list', () => {
    const config = permanentlyExcludeBackgroundScene({ ...EMPTY_BACKGROUND_CONFIG, uploads: [upload] }, 'admin-1');
    expect(config.uploads).toEqual([]);
    expect(config.deleted).toEqual(['admin-1']);
  });
  it('preserves permanent image and video URL exclusions after reload normalization', () => {
    const config = permanentlyExcludeBackgroundScene(EMPTY_BACKGROUND_CONFIG, 'media-url:/image.jpg');
    const next = permanentlyExcludeBackgroundScene(config, 'media-url:/video.mp4');
    expect(normalizeBackgroundConfig(JSON.parse(JSON.stringify(next))).deleted).toEqual(['media-url:/image.jpg', 'media-url:/video.mp4']);
  });
  it('sans réglage, toutes les vidéos d’origine sont jouées', () => {
    expect(buildBackgroundScenes(EMPTY_BACKGROUND_CONFIG, {})).toHaveLength(GENERATED_BACKGROUND_SCENES.length);
  });

  it('une vidéo d’origine supprimée ne joue plus mais reste remettable', () => {
    const config = { ...EMPTY_BACKGROUND_CONFIG, hidden: ['uploaded-87'] };
    expect(buildBackgroundScenes(config, {}).some(s => s.id === 'uploaded-87')).toBe(false);
    expect(listBackgroundEntries(config, {}).find(s => s.id === 'uploaded-87')?.hidden).toBe(true);
  });

  it('une vidéo envoyée joue dès que son lien de lecture existe', () => {
    const config = { ...EMPTY_BACKGROUND_CONFIG, uploads: [upload] };
    expect(buildBackgroundScenes(config, {}).some(s => s.id === 'admin-1')).toBe(false);
    const scene = buildBackgroundScenes(config, { '1.mp4': 'https://x/1.mp4', '1.jpg': 'https://x/1.jpg' }).find(s => s.id === 'admin-1');
    expect(scene?.url).toBe('https://x/1.mp4');
    expect(scene?.poster).toBe('https://x/1.jpg');
  });

  it('le thème choisi par l’administrateur remplace celui d’origine', () => {
    const config = { ...EMPTY_BACKGROUND_CONFIG, themes: { 'uploaded-87': 'loup' } };
    expect(buildBackgroundScenes(config, {}).find(s => s.id === 'uploaded-87')?.theme).toBe('loup');
  });

  it('en ordre manuel, l’ordre de l’administrateur est respecté', () => {
    const scenes = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd', added: 20261121 }];
    expect(applyManualOrder(scenes, ['c', 'a', 'b']).map(s => s.id)).toEqual(['c', 'a', 'b', 'd']);
  });

  it('plays the three newest supplied videos before an older manual order without duplicates', () => {
    const scenes = buildBackgroundScenes(EMPTY_BACKGROUND_CONFIG, {});
    const ordered = applyManualOrder(scenes, ['uploaded-87', 'uploaded-102', 'uploaded-101']);
    expect(ordered.slice(0, 3).map(scene => scene.id)).toEqual(['uploaded-101', 'uploaded-103', 'uploaded-102']);
    expect(ordered[3].id).toBe('uploaded-87');
    expect(new Set(ordered.map(scene => scene.id)).size).toBe(scenes.length);
  });

  it('une liste enregistrée invalide revient au mélange automatique sans rien retirer', () => {
    expect(normalizeBackgroundConfig({ mode: 'n’importe', hidden: [3, 'x'], uploads: [{ id: 1 }] }))
      .toEqual({ mode: 'auto', order: [], hidden: ['x'], themes: {}, uploads: [] });
  });
});
