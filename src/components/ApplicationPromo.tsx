import { useState } from "react";
import { Download, X } from "lucide-react";

export function ApplicationPromo() {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen((value) => !value);

  return (
    <aside className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-3 z-[90] w-72 max-w-[calc(100vw-1.5rem)] sm:bottom-4 sm:left-4" aria-label="Application GTGWHTE">
      {open && (
        <div className="mb-2 max-h-[75dvh] overflow-y-auto rounded-2xl border border-white/30 bg-slate-950/95 p-4 text-white shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-bold">Application GTGWHTE</h2>
            <button type="button" aria-label="Réduire la présentation" onClick={toggle} className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10"><X size={16} /></button>
          </div>
          <p className="mt-2 text-sm">Retrouvez les actualités et le catalogue du site sur Android.</p>
          <video className="mt-3 w-full rounded-lg" controls playsInline preload="none"
            poster="/application/presentation-poster.jpg" aria-label="Présentation de l’application GTGWHTE"
            onPlay={() => window.clearTimeout(timer.current)}>
            <source src="/application/presentation.mp4" type="video/mp4" />
          </video>
          <a
            className="mt-3 inline-block rounded-full bg-sky-300 px-3 py-2 text-sm font-semibold text-slate-950"
            href="/application/GTGWHTE-TEST-ARM64.apk"
            download
            type="application/vnd.android.package-archive"
          >
            Télécharger l’APK Android ARM64
          </a>
          <a className="mt-2 inline-block rounded-full bg-sky-400 px-3 py-2 text-sm font-semibold text-slate-950" href="/application.html">Voir la présentation</a>
        </div>
      )}
      <button type="button" aria-label="Application GTGWHTE" aria-expanded={open} onClick={toggle} className="glass3d-btn inline-flex h-10 items-center gap-2 rounded-full border border-white/30 bg-slate-950/95 px-3 text-xs font-semibold text-white shadow-lg sm:px-4 sm:text-sm">
        <Download className="h-4 w-4" aria-hidden="true" /><span className="hidden sm:inline">Application GTGWHTE</span>
      </button>
    </aside>
  );
}
