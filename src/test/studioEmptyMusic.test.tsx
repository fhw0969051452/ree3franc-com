import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import GlassMusicPlayer from '@/components/GlassMusicPlayer';
import { fetchCloudTracks, fetchGenreTracks, getStoredCloudTracks, prefetchAllGenres } from '@/lib/musicLibrary';

vi.mock('@/hooks/use-is-admin', () => ({ useIsAdmin: () => false }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/lib/musicLibrary', async importOriginal => {
  const original = await importOriginal<typeof import('@/lib/musicLibrary')>();
  return { ...original, fetchCloudTracks: vi.fn(), fetchGenreTracks: vi.fn(), getStoredCloudTracks: vi.fn(), prefetchAllGenres: vi.fn() };
});

describe('Studio music retirement', () => {
  it('keeps an empty player without loading stored, hosted or discovered music', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const view = render(<GlassMusicPlayer emptyCatalogue defaultLayout="horizontal" />);
    expect(screen.getByTestId('aihub-glass-music-player')).toBeInTheDocument();
    expect(fetchCloudTracks).not.toHaveBeenCalled();
    expect(fetchGenreTracks).not.toHaveBeenCalled();
    expect(getStoredCloudTracks).not.toHaveBeenCalled();
    expect(prefetchAllGenres).not.toHaveBeenCalled();
    view.unmount();
    vi.restoreAllMocks();
  });
});
