import { useEffect, useMemo, useRef, useState } from "react";
import { Circle, Download, Square, SlidersHorizontal, Mic2, Piano, Gauge, Search, Sparkles, Volume2 } from "lucide-react";
import {
  EQ_BANDS, VOICE_FAMILIES, VOICE_PRESETS, LEVELS_PER_FAMILY, STUDIO_SOUND_EFFECTS,
  DEFAULT_VOICE_MODULATION, modulateVoiceParams, voiceParams, noteFrequency, playSynthNote, playStudioSoundEffect,
  type MixerEngine, type StudioSoundEffectId, type VoiceModulation,
} from "@/lib/studioMixer";

type Tab = "eq" | "voix" | "master" | "synth";
type VoicePanelMode = "timbres" | "expressions";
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
  const [voiceMode, setVoiceMode] = useState<VoicePanelMode>("timbres");
  const [voiceSearch, setVoiceSearch] = useState("");
  const [manualVoiceOpen, setManualVoiceOpen] = useState(false);
  const [voiceModulation, setVoiceModulation] = useState<VoiceModulation>(DEFAULT_VOICE_MODULATION);
  const [soundIntensity, setSoundIntensity] = useState(65);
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
  useEffect(() => {
    withEngine(e => e.setVoice(modulateVoiceParams(voiceParams(family ?? "", family ? level : 0), voiceModulation)));
  }, [family, level, voiceModulation]);
  useEffect(() => {
    if (!audio) return;
    audio.playbackRate = speed;
    (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = !pitchLinked;
  }, [audio, speed, pitchLinked]);

  const currentPreset = useMemo(() => family ? VOICE_PRESETS.find(p => p.family === family && p.level === level) : null, [family, level]);
  const visibleFamilies = useMemo(() => {
    const query = voiceSearch.trim().toLocaleLowerCase();
    return query ? VOICE_FAMILIES.filter(item => `${item.label} ${item.id}`.toLocaleLowerCase().includes(query)) : VOICE_FAMILIES;
  }, [voiceSearch]);
  const resetVoice = () => {
    setFamily(null);
    setLevel(10);
    setVoiceModulation(DEFAULT_VOICE_MODULATION);
  };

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
  const reset = () => {
    setEq(EQ_PRESETS.Plat); setBass(0); setFamily(null); setMaster(1); setPan(0); setComp(0.2);
    setLimiter(true); setSpeed(1); setPitchLinked(false); setVoiceModulation(DEFAULT_VOICE_MODULATION);
  };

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
          {VOICE_FAMILIES.length} timbres × {LEVELS_PER_FAMILY} intensités = {VOICE_PRESETS.length} traitements modulables, appliqués au son en lecture. Sons courts générés localement, sans imitation ni enregistrement de voix réelles.
        </p>
        <div className="mb-3 flex flex-wrap justify-center gap-2" role="group" aria-label="Mode des effets">
          <button type="button" aria-pressed={voiceMode === "timbres"} className={pill(voiceMode === "timbres")} onClick={() => setVoiceMode("timbres")} data-testid="studio-voice-mode-timbres">
            <span className="chrome-rgb-text">Timbres · {VOICE_FAMILIES.length}</span>
          </button>
          <button type="button" aria-pressed={voiceMode === "expressions"} className={pill(voiceMode === "expressions")} onClick={() => setVoiceMode("expressions")} data-testid="studio-voice-mode-expressions">
            <Sparkles className="mr-1 inline h-4 w-4" /><span className="chrome-rgb-text">Sons expressifs · {STUDIO_SOUND_EFFECTS.length}</span>
          </button>
          {voiceMode === "timbres" && <button type="button" aria-pressed={manualVoiceOpen} className={pill(manualVoiceOpen)} onClick={() => setManualVoiceOpen(open => !open)} data-testid="studio-voice-modulation-toggle">
            <SlidersHorizontal className="mr-1 inline h-4 w-4" /><span className="chrome-rgb-text">Modulation manuelle</span>
          </button>}
        </div>
        {voiceMode === "timbres" && <div>
          <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <label className="chrome-rgb-pill flex min-h-11 items-center gap-2 rounded-2xl px-3">
              <Search className="h-4 w-4 shrink-0" />
              <input value={voiceSearch} onChange={event => setVoiceSearch(event.target.value)} placeholder="Rechercher parmi les 40 timbres" aria-label="Rechercher un timbre" className="chrome-rgb-text min-w-0 flex-1 bg-transparent text-sm outline-none" />
            </label>
            <button type="button" aria-pressed={family === null} className={pill(family === null)} onClick={() => setFamily(null)}><span className="chrome-rgb-text">Son naturel</span></button>
          </div>
          <div className="mb-3 grid max-h-56 grid-cols-2 gap-2 overflow-y-auto rounded-2xl border border-white/20 p-2 sm:grid-cols-4" role="group" aria-label="Catalogue des familles de timbres" data-testid="studio-voice-family-catalog">
            {visibleFamilies.map(item => <button key={item.id} type="button" aria-pressed={family === item.id} className={`${pill(family === item.id)} justify-center`} onClick={() => setFamily(item.id)} data-voice-family={item.id}><span className="chrome-rgb-text">{item.label}</span></button>)}
            {!visibleFamilies.length && <p className="col-span-full p-3 text-center text-sm">Aucun timbre trouvé.</p>}
          </div>
          <label className="block text-xs font-bold text-white">Intensité du timbre : {currentPreset?.label ?? "Naturel"}
            <input type="range" min={1} max={LEVELS_PER_FAMILY} value={level} disabled={!family} onChange={e => setLevel(Number(e.target.value))} className={slider} aria-label="Intensité du timbre" />
          </label>
          <select value={currentPreset?.id ?? ""} onChange={e => { const preset = VOICE_PRESETS.find(item => item.id === e.target.value); if (preset) { setFamily(preset.family); setLevel(preset.level); } }}
            className="mt-2 w-full rounded-lg border border-border bg-background p-2 text-sm text-foreground" aria-label="Catalogue des 1000 traitements">
            <option value="">Parcourir les {VOICE_PRESETS.length} traitements…</option>
            {VOICE_PRESETS.map(preset => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
          </select>
          {manualVoiceOpen && <div className="mt-3 grid gap-3 rounded-2xl border border-white/20 bg-white/5 p-3 sm:grid-cols-2" data-testid="studio-voice-manual-controls">
            <label className="text-xs font-bold text-white">Intensité de l’effet : {voiceModulation.amount} %
              <input type="range" min={0} max={100} step={1} value={voiceModulation.amount} onChange={event => setVoiceModulation(value => ({ ...value, amount: Number(event.target.value) }))} className={slider} aria-label="Mélange de l’effet de timbre" />
            </label>
            <label className="text-xs font-bold text-white">Graves : {voiceModulation.low > 0 ? "+" : ""}{voiceModulation.low} dB
              <input type="range" min={-12} max={12} step={1} value={voiceModulation.low} onChange={event => setVoiceModulation(value => ({ ...value, low: Number(event.target.value) }))} className={slider} aria-label="Modulation manuelle des graves" />
            </label>
            <label className="text-xs font-bold text-white">Aigus : {voiceModulation.high > 0 ? "+" : ""}{voiceModulation.high} dB
              <input type="range" min={-12} max={12} step={1} value={voiceModulation.high} onChange={event => setVoiceModulation(value => ({ ...value, high: Number(event.target.value) }))} className={slider} aria-label="Modulation manuelle des aigus" />
            </label>
            <label className="text-xs font-bold text-white">Présence : {voiceModulation.presence > 0 ? "+" : ""}{voiceModulation.presence} dB
              <input type="range" min={-12} max={12} step={1} value={voiceModulation.presence} onChange={event => setVoiceModulation(value => ({ ...value, presence: Number(event.target.value) }))} className={slider} aria-label="Modulation manuelle de présence" />
            </label>
            <label className="text-xs font-bold text-white">Réverbération : {voiceModulation.reverb > 0 ? "+" : ""}{voiceModulation.reverb} %
              <input type="range" min={-50} max={50} step={1} value={voiceModulation.reverb} onChange={event => setVoiceModulation(value => ({ ...value, reverb: Number(event.target.value) }))} className={slider} aria-label="Modulation manuelle de réverbération" />
            </label>
            <label className="text-xs font-bold text-white">Écho : {voiceModulation.delay > 0 ? "+" : ""}{voiceModulation.delay} %
              <input type="range" min={-50} max={50} step={1} value={voiceModulation.delay} onChange={event => setVoiceModulation(value => ({ ...value, delay: Number(event.target.value) }))} className={slider} aria-label="Modulation manuelle de l’écho" />
            </label>
            <label className="text-xs font-bold text-white">Saturation : {voiceModulation.drive > 0 ? "+" : ""}{voiceModulation.drive} %
              <input type="range" min={-50} max={50} step={1} value={voiceModulation.drive} onChange={event => setVoiceModulation(value => ({ ...value, drive: Number(event.target.value) }))} className={slider} aria-label="Modulation manuelle de saturation" />
            </label>
            <label className="text-xs font-bold text-white">Chorus : {voiceModulation.chorus > 0 ? "+" : ""}{voiceModulation.chorus} %
              <input type="range" min={-50} max={50} step={1} value={voiceModulation.chorus} onChange={event => setVoiceModulation(value => ({ ...value, chorus: Number(event.target.value) }))} className={slider} aria-label="Modulation manuelle du chorus" />
            </label>
            <button type="button" onClick={resetVoice} className={`${pill(false)} sm:col-span-2`}><span className="chrome-rgb-text">Réinitialiser les réglages voix</span></button>
          </div>}
        </div>}
        {voiceMode === "expressions" && <div className="rounded-2xl border border-white/20 bg-white/5 p-3">
          <p className="mb-3 text-center text-xs font-semibold text-white/80">Effets synthétiques ponctuels, créés avec Web Audio et superposés à la musique. Ils ne sont pas des prises de voix humaines.</p>
          <div className="mb-3 max-h-80 space-y-3 overflow-y-auto rounded-2xl border border-white/15 p-2" data-testid="studio-sound-effect-catalog">
            {[...new Set(STUDIO_SOUND_EFFECTS.map(effect => effect.group))].map(group => (
              <section key={group} aria-label={group}>
                <h4 className="mb-1 px-1 text-[10px] font-extrabold uppercase tracking-wider text-white/70">{group}</h4>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {STUDIO_SOUND_EFFECTS.filter(effect => effect.group === group).map(effect => <button key={effect.id} type="button" onClick={() => withEngine(engine => playStudioSoundEffect(engine, effect.id as StudioSoundEffectId, soundIntensity / 100))} data-testid={`studio-sound-effect-${effect.id}`} className={`${pill(false)} inline-flex items-center justify-center gap-2`}>
                    <Volume2 className="h-4 w-4" /><span className="chrome-rgb-text">{effect.label}</span>
                  </button>)}
                </div>
              </section>
            ))}
          </div>
          <label className="block text-xs font-bold text-white">Volume des sons expressifs : {soundIntensity} %
            <input type="range" min={0} max={100} step={1} value={soundIntensity} onChange={event => setSoundIntensity(Number(event.target.value))} className={slider} aria-label="Volume des sons expressifs" />
          </label>
        </div>}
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
