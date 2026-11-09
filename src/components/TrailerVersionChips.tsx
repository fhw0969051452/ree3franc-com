import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { EMPTY_VERSIONS, loadTitleVersions, VERSION_LABEL, type TitleVersions } from '@/lib/trailerVersions';

export function useTrailerVersions(title?: string): TitleVersions {
  const [data, setData] = useState<TitleVersions>(EMPTY_VERSIONS);
  useEffect(() => {
    let live = true; setData(EMPTY_VERSIONS);
    if (title) void loadTitleVersions(title).then(result => { if (live) setData(result); });
    return () => { live = false; };
  }, [title]);
  return data;
}

/** Official trailer versions (VF / VOSTFR / VO per platform) and where the title is available. */
export default function TrailerVersionChips({ data, current, onPick, light = false }: { data: TitleVersions; current?: string; onPick: (id: string) => void; light?: boolean }) {
  if (!data.versions.length && !data.platforms.length) return null;
  const label = (v: TitleVersions['versions'][number]) => `${VERSION_LABEL[v.ver] ?? v.ver.toUpperCase()} · ${v.p}`;
  return <div className="space-y-2" data-testid="trailer-versions">
    {data.versions.length > 0 && <div className={light ? 'flex flex-wrap gap-2' : 'raised-pill-rail flex flex-wrap gap-2 p-1'} role="group" aria-label="Versions de la bande-annonce">
      {data.versions.map(v => light
        // Light directory pages: links keep the dark directory text (global button styles force white text).
        ? <a key={`${v.ver}-${v.p}`} href={`https://www.youtube.com/watch?v=${v.id}`} className="directory-pill text-xs" aria-current={current === v.id ? 'true' : undefined} title={v.title} onClick={e => { e.preventDefault(); onPick(v.id); }} data-testid="trailer-version">{label(v)}</a>
        : <Button key={`${v.ver}-${v.p}`} variant="glass" size="sm" className="capture-pill" aria-pressed={current === v.id} title={v.title} onClick={() => onPick(v.id)} data-testid="trailer-version">{label(v)}</Button>)}
    </div>}
    {data.platforms.length > 0 && <p className="text-xs opacity-90" data-testid="trailer-platforms">Disponible sur : {data.platforms.map((p, i) => <span key={p.name}>{i > 0 && ' · '}{p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer" className="directory-version-link underline">{p.name}</a> : p.name} ({p.versions.map(v => VERSION_LABEL[v] ?? v.toUpperCase()).join(', ')})</span>)}</p>}
  </div>;
}
