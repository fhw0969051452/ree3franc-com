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
export default function TrailerVersionChips({ data, current, onPick, pillClass = 'capture-pill' }: { data: TitleVersions; current?: string; onPick: (id: string) => void; pillClass?: string }) {
  if (!data.versions.length && !data.platforms.length) return null;
  return <div className="space-y-2" data-testid="trailer-versions">
    {data.versions.length > 0 && <div className="raised-pill-rail flex flex-wrap gap-2 p-1" role="group" aria-label="Versions de la bande-annonce">
      {data.versions.map(v => <Button key={`${v.ver}-${v.p}`} variant="glass" size="sm" className={pillClass} aria-pressed={current === v.id} title={v.title} onClick={() => onPick(v.id)} data-testid="trailer-version">{VERSION_LABEL[v.ver] ?? v.ver.toUpperCase()} · {v.p}</Button>)}
    </div>}
    {data.platforms.length > 0 && <p className="text-xs opacity-90" data-testid="trailer-platforms">Disponible sur : {data.platforms.map((p, i) => <span key={p.name}>{i > 0 && ' · '}{p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer" className="underline">{p.name}</a> : p.name} ({p.versions.map(v => VERSION_LABEL[v] ?? v.toUpperCase()).join(', ')})</span>)}</p>}
  </div>;
}
