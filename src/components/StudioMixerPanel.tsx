import { useEffect, useMemo, useRef, useState } from "react";
import { Circle, Download, Square, SlidersHorizontal, Mic2, Piano, Gauge } from "lucide-react";
import {
  EQ_BANDS, VOICE_FAMILIES, VOICE_PRESETS, LEVELS_PER_FAMILY, voiceParams, noteFrequency, playSynthNote, type MixerEngine,
} from "@/lib/studioMixer";

type Tab = "eq" | "voix" | "master" | "synth";
const EQ_PRESETS: Record<string, number[]> = {
  Plat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  "Bass boost": [8, 7, 5, 2, 0, 0, 0, 0, 0, 0],
  Club: [6, 5, 3, 0, -1, 0, 2, 3, 4, 3],
  Vocal: [-3, -2, 0, 2, 4, 5, 4, 2, 0, -1],
  Rock: [5, 4, 2, -1, -2, 0, 2, 4, 5, 5],
  Douceur: [2, 2, 1, 0, 0, -1, -2, -3, -4, -5],
  Brillance: [-2, -1, 0, 0, 0, 1, 3, 5, 6, 7],
};
const WHITE = [-9, -7, -5, -4, -2, 0, 2, 3, 5, 7, 8, 10, 12];
const LABELS = ["Do", "Ré", "Mi", "Fa", "Sol", "La", "Si", "Do", "Ré", "Mi", "Fa", "Sol", "La"];

export default function StudioMixerPanel({ getEngine, audio }: { getEngine: () => MixerEngine | null; audio: HTMLAudioElement | null }) {
  const [tab, setTab] = useState<Tab>("eq");
  const [eq, setEq] = useState<number[]>(EQ_PRESETS.Plat);
  const [bass, setBass] = useState(0);
  const [family, setFamily] = useState<string | null>(null);
  const [level, setLevel] = useState(10);
  const [master, setMaster] = useState(1);
  const [pan, setPan] = useState(0);
  const [comp, setComp] = useState(0.2);
  const [limiter, setLimiter] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [pitchLinked, setPitchLinked] = useState(false);
  const [wave, setWave] = useState<OscillatorType>("sawtooth");
  const [cutoff, setCutoff] = useState(2400);
  const [octave, setOctave] = useState(0);
  const [recording, setRecording] = useState(false);
  const [takes, setTakes] = useState<{ url: string; name: string }[]>([]);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  const withEngine = (fn: (e: MixerEngine) => void) => { const e = getEngine(); if (e) { void e.ctx.resume(); fn(e); } };
  useEffect(() => { withEngine(e => eq.forEach((v, i) => e.setEq(i, v))); }, [eq]);
  useEffect(() => { withEngine(e => e.setBass(bass)); }, [bass]);
  useEffect(() => { withEngine(e => e.setMaster(master)); }, [master]);
  useEffect(() => { withEngine(e => e.setPan(pan)); }, [pan]);
  useEffect(() => { withEngine(e => e.setCompressor(comp)); }, [comp]);
  useEffect(() => { withEngine(e => e.setLimiter(limiter)); }, [limiter]);
  useEffect(() => { withEngine(e => e.setVoice(voiceParams(family ?? "", family ? level : 0))); }, [family, level]);
  useEffect(() => {
    if (!audio) return;
    audio.playbackRate = speed;
    (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = !pitchLinked;
  }, [audio, speed, pitchLinked]);

  const currentPreset = useMemo(() => family ? VOICE_PRESETS.find(p => p.family === family && p.level === level) : null, [family, level]);

  const startRec = () => withEngine(e => {
    if (typeof MediaRecorder === "undefined") return;
    const rec = new MediaRecorder(e.recordDest.stream);
    chunks.current = [];
    rec.ondataavailable = ev => ev.data.size && chunks.current.push(ev.data);
    rec.onstop = () => {
      const blob = new Blob(chunks.current, { type: rec.mimeType || "audio/webm" });
      const name = `central20158-mix-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.webm`;
      setTakes(t => [{ url: URL.createObjectURL(blob), name }, ...t]);
    };
    rec.start(); recRef.current = rec; setRecording(true);
  });
  const stopRec = () => { recRef.current?.stop(); recRef.current = null; setRecording(false); };
  const reset = () => { setEq(EQ_PRESETS.Plat); setBass(0); setFamily(null); setMaster(1); setPan(0); setComp(0.2); setLimiter(true); setSpeed(1); setPitchLinked(false); };

  const pill = (active: boolean) => `chrome-rgb-pill min-h-11 rounded-full px-4 py-2 text-sm font-bold touch-manipulation sm:min-h-0 sm:px-3 sm:py-1.5 sm:text-xs ${active ? "is-active" : ""}`;
  const slider = "audio-range h-8 w-full touch-manipulation sm:h-1";

  return (
    <div className="chrome-rgb-pill is-panel relative mt-4 p-3" data-testid="studio-mixer">
      <div className="mb-3 flex justify-center">
        <button type="button" onClick={recording ? stopRec : startRec} aria-pressed={recording} data-testid="studio-record"
          className={`${pill(recording)} inline-flex w-full items-center justify-center gap-2 sm:w-auto`} title="Enregistrer le son sortant (musique, effets et synthé)">
          {recording ? <Square className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5 fill-current text-destructive" />}
          <span className="chrome-rgb-text">{recording ? "Arrêter" : "Record"}</span>
        </button>
      </div>
      {takes.length > 0 && <ul className="mb-3 space-y-2" data-testid="studio-takes">
        {takes.map(t => <li key={t.url} className="flex items-center gap-2">
          <audio src={t.url} controls className="h-8 flex-1" />
          <a href={t.url} download={t.name} className={`${pill(false)} inline-flex items-center gap-1`}><Download className="h-3.5 w-3.5" /><span className="chrome-rgb-text">Télécharger</span></a>
        </li>)}
      </ul>}
      <div className="mb-3 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap sm:justify-center" role="tablist">
        {([["eq", "Égaliseur", SlidersHorizontal], ["voix", "Voix & effets", Mic2], ["master", "Mixeur & master", Gauge], ["synth", "Synthé", Piano]] as const).map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`${pill(tab === id)} inline-flex items-center gap-1.5`}>
            <Icon className="h-3.5 w-3.5" /><span className="chrome-rgb-text">{label}</span>
          </button>
        ))}
        <button type="button" onClick={reset} className={pill(false)}><span className="chrome-rgb-text">Réinitialiser</span></button>
      </div>

      {tab === "eq" && <div>
        <div className="mb-3 flex flex-wrap justify-center gap-1.5">
          {Object.entries(EQ_PRESETS).map(([name, values]) => <button key={name} type="button" className={pill(eq.join() === values.join())} onClick={() => setEq(values)}><span className="chrome-rgb-text">{name}</span></button>)}
        </div>
        <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2 sm:mx-0 sm:grid sm:grid-cols-10 sm:gap-1 sm:overflow-visible">
          {EQ_BANDS.map((f, i) => <label key={f} className="flex min-w-11 snap-start flex-col items-center gap-1 text-xs font-bold text-white sm:min-w-0 sm:text-[10px]">
            <span>{eq[i] > 0 ? "+" : ""}{eq[i]}</span>
            <input type="range" min={-12} max={12} step={1} value={eq[i]} aria-label={`Bande ${f} Hz`}
              onChange={e => setEq(v => v.map((x, j) => j === i ? Number(e.target.value) : x))}
              className="audio-range h-36 w-8 touch-none sm:h-24 sm:w-4" style={{ writingMode: "vertical-lr", direction: "rtl" }} />
            <span>{f >= 1000 ? `${f / 1000}k` : f}</span>
          </label>)}
        </div>
        <label className="mt-3 block text-xs font-bold text-white">Amplificateur de basses : +{bass} dB
          <input type="range" min={0} max={18} value={bass} onChange={e => setBass(Number(e.target.value))} className={slider} aria-label="Amplificateur de basses" />
        </label>
      </div>}

      {tab === "voix" && <div>
        <p className="mb-2 text-center text-xs font-semibold text-white/80">
          {VOICE_FAMILIES.length} familles d’effets × {LEVELS_PER_FAMILY} intensités = {VOICE_PRESETS.length} réglages, plus le mode naturel. Le player traite le morceau en lecture : ce ne sont pas {VOICE_PRESETS.length} voix parlées ou synthétiques.
        </p>
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button type="button" aria-pressed={family === null} className={pill(family === null)} onClick={() => setFamily(null)}><span className="chrome-rgb-text">Son naturel</span></button>
          {VOICE_FAMILIES.map(f => <button key={f.id} type="button" aria-pressed={family === f.id} className={pill(family === f.id)} onClick={() => setFamily(f.id)} data-voice-family={f.id}><span className="chrome-rgb-text">{f.label}</span></button>)}
        </div>
        <label className="block text-xs font-bold text-white">Intensité : {currentPreset?.label ?? "—"}
          <input type="range" min={1} max={LEVELS_PER_FAMILY} value={level} disabled={!family} onChange={e => setLevel(Number(e.target.value))} className={slider} aria-label="Intensité du ton" />
        </label>
        <select value={currentPreset?.id ?? ""} onChange={e => { const p = VOICE_PRESETS.find(x => x.id === e.target.value); if (p) { setFamily(p.family); setLevel(p.level); } }}
          className="mt-2 w-full rounded-lg border border-border bg-background p-2 text-sm text-foreground" aria-label="Liste des réglages d’effets vocaux">
          <option value="">Choisir un réglage d’effet…</option>
          {VOICE_PRESETS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <label className="mt-3 block text-xs font-bold text-white">Vitesse : ×{speed.toFixed(2)}
          <input type="range" min={0.5} max={1.5} step={0.01} value={speed} onChange={e => setSpeed(Number(e.target.value))} className={slider} aria-label="Vitesse" />
        </label>
        <label className="mt-1 flex items-center gap-2 text-xs font-bold text-white">
          <input type="checkbox" checked={pitchLinked} onChange={e => setPitchLinked(e.target.checked)} /> La vitesse change aussi la hauteur (sons plus graves ou plus aigus)
        </label>
      </div>}

      {tab === "master" && <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-bold text-white">Volume master : {Math.round(master * 100)} %
          <input type="range" min={0} max={2} step={0.01} value={master} onChange={e => setMaster(Number(e.target.value))} className={slider} aria-label="Volume master" /></label>
        <label className="text-xs font-bold text-white">Balance : {pan < 0 ? "G" : pan > 0 ? "D" : "centre"} {Math.round(Math.abs(pan) * 100)}
          <input type="range" min={-1} max={1} step={0.01} value={pan} onChange={e => setPan(Number(e.target.value))} className={slider} aria-label="Balance" /></label>
        <label className="text-xs font-bold text-white">Compression : {Math.round(comp * 100)} %
          <input type="range" min={0} max={1} step={0.01} value={comp} onChange={e => setComp(Number(e.target.value))} className={slider} aria-label="Compression" /></label>
        <label className="flex items-center gap-2 text-xs font-bold text-white">
          <input type="checkbox" checked={limiter} onChange={e => setLimiter(e.target.checked)} /> Limiteur anti-saturation</label>
      </div>}

      {tab === "synth" && <div>
        <div className="mb-2 flex flex-wrap justify-center gap-1.5">
          {(["sine", "square", "sawtooth", "triangle"] as OscillatorType[]).map(w => <button key={w} type="button" className={pill(wave === w)} onClick={() => setWave(w)}><span className="chrome-rgb-text">{{ sine: "Doux", square: "Carré", sawtooth: "Scie", triangle: "Triangle" }[w as string]}</span></button>)}
          <button type="button" className={pill(false)} onClick={() => setOctave(o => Math.max(-2, o - 1))}><span className="chrome-rgb-text">Octave −</span></button>
          <button type="button" className={pill(false)} onClick={() => setOctave(o => Math.min(2, o + 1))}><span className="chrome-rgb-text">Octave + ({octave})</span></button>
        </div>
        <label className="block text-xs font-bold text-white">Filtre : {cutoff} Hz
          <input type="range" min={200} max={8000} step={50} value={cutoff} onChange={e => setCutoff(Number(e.target.value))} className={slider} aria-label="Filtre du synthé" /></label>
        <div className="mt-3 flex justify-center gap-1 overflow-x-auto">
          {WHITE.map((s, i) => <button key={i} type="button" data-no-glass
            onPointerDown={() => withEngine(e => playSynthNote(e, noteFrequency(s + octave * 12), wave, cutoff))}
            className="h-28 min-w-9 flex-1 touch-manipulation rounded-b-md sm:h-24 sm:w-8 sm:flex-none border border-border bg-foreground text-[9px] font-bold text-background active:bg-muted-foreground">{LABELS[i]}</button>)}
        </div>
      </div>}

    </div>
  );
}
