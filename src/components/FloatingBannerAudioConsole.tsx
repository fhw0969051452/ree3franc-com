import { useEffect, useMemo, useState } from "react";
import { RotateCcw, SlidersHorizontal, Sparkles, Volume2 } from "lucide-react";
import {
  DEFAULT_VOICE_MODULATION,
  EQ_BANDS,
  VOICE_FAMILIES,
  modulateVoiceParams,
  voiceParams,
  type MixerEngine,
  type VoiceModulation,
} from "@/lib/studioMixer";

type ConsoleTab = "eq" | "voice" | "master";

const EQ_PRESETS: Record<string, number[]> = {
  Plat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  Clarté: [-2, -1, 0, 1, 2, 3, 3, 2, 1, 0],
  "Basses douces": [4, 3, 2, 1, 0, 0, 0, 0, 0, -1],
  Voix: [-2, -1, 0, 2, 3, 4, 3, 1, 0, -1],
  Cinéma: [3, 2, 0, -1, 0, 1, 2, 2, 1, 0],
};

const INITIAL_EQ = EQ_PRESETS.Plat;
const INITIAL_VOICE = DEFAULT_VOICE_MODULATION;
const INITIAL_COMPRESSOR = 0;

type Props = {
  getEngine: () => MixerEngine | null;
  audio: HTMLAudioElement | null;
  onClose: () => void;
};

export function FloatingBannerAudioConsole({ getEngine, audio, onClose }: Props) {
  const [tab, setTab] = useState<ConsoleTab>("eq");
  const [eq, setEq] = useState<number[]>(INITIAL_EQ);
  const [bass, setBass] = useState(0);
  const [familyId, setFamilyId] = useState("");
  const [voiceLevel, setVoiceLevel] = useState(12);
  const [voice, setVoice] = useState<VoiceModulation>(INITIAL_VOICE);
  const [compressor, setCompressor] = useState(INITIAL_COMPRESSOR);
  const [limiter, setLimiter] = useState(true);
  const [pan, setPan] = useState(0);
  const [master, setMaster] = useState(1);
  const [engineAvailable, setEngineAvailable] = useState(true);

  const selectedFamily = useMemo(
    () => VOICE_FAMILIES.find((family) => family.id === familyId),
    [familyId],
  );

  const activateEngine = () => {
    const engine = getEngine();
    if (!engine) {
      setEngineAvailable(false);
      return null;
    }
    setEngineAvailable(true);
    void engine.ctx.resume();
    return engine;
  };

  useEffect(() => {
    const engine = getEngine();
    if (!engine) return;
    eq.forEach((value, index) => engine.setEq(index, value));
    engine.setBass(bass);
    engine.setVoice(modulateVoiceParams(
      voiceParams(familyId, voiceLevel),
      voice,
    ));
    engine.setCompressor(compressor);
    engine.setLimiter(limiter);
    engine.setPan(pan);
    engine.setMaster(master);
  }, [bass, compressor, eq, familyId, getEngine, limiter, master, pan, voice, voiceLevel]);

  const reset = () => {
    setEq(INITIAL_EQ);
    setBass(0);
    setFamilyId("");
    setVoiceLevel(12);
    setVoice(INITIAL_VOICE);
    setCompressor(INITIAL_COMPRESSOR);
    setLimiter(true);
    setPan(0);
    setMaster(1);
    const engine = activateEngine();
    if (engine) {
      INITIAL_EQ.forEach((value, index) => engine.setEq(index, value));
      engine.setBass(0);
      engine.setVoice(modulateVoiceParams(voiceParams("", 12), INITIAL_VOICE));
      engine.setCompressor(INITIAL_COMPRESSOR);
      engine.setLimiter(true);
      engine.setPan(0);
      engine.setMaster(1);
    }
  };

  const buttonClass = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-[11px] transition ${active ? "border-cyan-200/80 bg-cyan-200/20 text-white" : "border-white/20 bg-white/5 text-white/75 hover:bg-white/10"}`;
  const rangeClass = "h-1 w-full cursor-pointer accent-cyan-200";
  const setVoiceValue = (key: keyof VoiceModulation, value: number) => {
    activateEngine();
    setVoice((previous) => ({ ...previous, [key]: value }));
  };

  return (
    <section
      id="footer-banner-audio-console"
      className="glass3d-panel absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[20] w-[min(410px,calc(100%-1rem))] max-h-[min(72vh,620px)] overflow-y-auto rounded-2xl border border-white/35 bg-slate-950/90 p-3 text-white shadow-2xl backdrop-blur-2xl"
      aria-label="Console audio du lecteur flottant"
      data-testid="footer-banner-audio-console"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <header className="mb-3 flex items-center gap-2">
        <SlidersHorizontal className="h-4 w-4 shrink-0 text-cyan-200" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="text-xs font-bold tracking-wide">Console audio en direct</h2>
          <p className="truncate text-[10px] text-white/60">{audio?.currentSrc.split("/").pop() ?? "Piste de la bannière"}</p>
        </div>
        <button type="button" className={buttonClass(false)} onClick={reset} aria-label="Réinitialiser la console">
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button type="button" className={buttonClass(false)} onClick={onClose} aria-label="Fermer la console audio">×</button>
      </header>

      <div className="mb-3 grid grid-cols-3 gap-1.5" role="tablist" aria-label="Réglages audio">
        {([
          ["eq", "Égaliseur"],
          ["voice", "Timbre"],
          ["master", "Master"],
        ] as const).map(([id, title]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={buttonClass(tab === id)}
            onClick={() => { activateEngine(); setTab(id); }}
          >
            {title}
          </button>
        ))}
      </div>

      {tab === "eq" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5" aria-label="Préréglages d’égaliseur">
            {Object.entries(EQ_PRESETS).map(([name, values]) => (
              <button
                key={name}
                type="button"
                className={buttonClass(eq.join() === values.join())}
                onClick={() => { activateEngine(); setEq(values); }}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-x-3 gap-y-2 sm:grid-cols-10">
            {EQ_BANDS.map((frequency, index) => (
              <label key={frequency} className="grid gap-1 text-center text-[9px] text-white/75">
                <span>{eq[index] > 0 ? "+" : ""}{eq[index]} dB</span>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={1}
                  value={eq[index]}
                  aria-label={`Égaliseur ${frequency} Hz`}
                  className="h-1 w-full cursor-pointer accent-cyan-200"
                  onChange={(event) => {
                    activateEngine();
                    setEq((current) => current.map((value, i) => i === index ? Number(event.currentTarget.value) : value));
                  }}
                />
                <span>{frequency >= 1000 ? `${frequency / 1000}k` : frequency}</span>
              </label>
            ))}
          </div>
          <label className="block text-[10px] text-white/80">
            Graves · {bass > 0 ? "+" : ""}{bass} dB
            <input type="range" min={-6} max={12} step={1} value={bass} className={rangeClass} onChange={(event) => { activateEngine(); setBass(Number(event.currentTarget.value)); }} aria-label="Niveau des graves" />
          </label>
        </div>
      )}

      {tab === "voice" && (
        <div className="space-y-3">
          <p className="text-[10px] leading-relaxed text-white/65">
            40 timbres, chacun modulable sur 25 niveaux. Le traitement agit sur le mix complet; il ne sépare pas les voix des instruments.
          </p>
          <label className="block text-[10px] text-white/80">
            Timbre
            <select
              value={familyId}
              onChange={(event) => { activateEngine(); setFamilyId(event.currentTarget.value); }}
              className="mt-1 w-full rounded-lg border border-white/20 bg-slate-900 px-2 py-2 text-xs text-white"
              aria-label="Effet de timbre"
            >
              <option value="">Naturel</option>
              {VOICE_FAMILIES.map((family) => <option key={family.id} value={family.id}>{family.label}</option>)}
            </select>
          </label>
          <label className="block text-[10px] text-white/80">
            Intensité · {voiceLevel}/25
            <input type="range" min={1} max={25} step={1} value={voiceLevel} disabled={!familyId} className={rangeClass} onChange={(event) => { activateEngine(); setVoiceLevel(Number(event.currentTarget.value)); }} aria-label="Intensité du timbre" />
          </label>
          {selectedFamily && <p className="flex items-center gap-1 text-[10px] text-cyan-100"><Sparkles className="h-3 w-3" />{selectedFamily.label} · niveau {voiceLevel}</p>}
          {([
            ["amount", "Mélange de l’effet", 0, 100, "%"],
            ["low", "Graves", -12, 12, "dB"],
            ["high", "Aigus", -12, 12, "dB"],
            ["presence", "Présence", -12, 12, "dB"],
            ["reverb", "Réverbération", -50, 50, "%"],
            ["delay", "Écho", -50, 50, "%"],
            ["drive", "Saturation", -50, 50, "%"],
            ["chorus", "Chorus", -50, 50, "%"],
          ] as const).map(([key, title, min, max, unit]) => (
            <label key={key} className="block text-[10px] text-white/80">
              {title} · {voice[key] > 0 ? "+" : ""}{voice[key]} {unit}
              <input
                type="range"
                min={min}
                max={max}
                step={1}
                value={voice[key]}
                className={rangeClass}
                aria-label={title}
                onChange={(event) => setVoiceValue(key, Number(event.currentTarget.value))}
              />
            </label>
          ))}
        </div>
      )}

      {tab === "master" && (
        <div className="space-y-3">
          <label className="block text-[10px] text-white/80">
            Compression · {Math.round(compressor * 100)}%
            <input type="range" min={0} max={0.75} step={0.01} value={compressor} className={rangeClass} onChange={(event) => { activateEngine(); setCompressor(Number(event.currentTarget.value)); }} aria-label="Compression audio" />
          </label>
          <label className="block text-[10px] text-white/80">
            Volume de sortie · {Math.round(master * 100)}%
            <input type="range" min={0} max={1.5} step={0.01} value={master} className={rangeClass} onChange={(event) => { activateEngine(); setMaster(Number(event.currentTarget.value)); }} aria-label="Volume master audio" />
          </label>
          <label className="block text-[10px] text-white/80">
            Balance · {pan === 0 ? "centre" : pan < 0 ? "gauche" : "droite"}
            <input type="range" min={-1} max={1} step={0.01} value={pan} className={rangeClass} onChange={(event) => { activateEngine(); setPan(Number(event.currentTarget.value)); }} aria-label="Balance stéréo" />
          </label>
          <label className="flex items-center gap-2 text-[10px] text-white/80">
            <input type="checkbox" checked={limiter} onChange={(event) => { activateEngine(); setLimiter(event.currentTarget.checked); }} aria-label="Limiteur anti-saturation" />
            Limiteur anti-saturation
          </label>
          <p className="flex items-center gap-1 text-[10px] leading-relaxed text-white/55">
            <Volume2 className="h-3 w-3 shrink-0" />
            Les effets changent le rendu mais ne recréent pas les détails absents du fichier source.
          </p>
        </div>
      )}

      {!engineAvailable && (
        <p role="status" className="mt-3 text-[10px] text-amber-200">
          Le traitement Web Audio n’est pas disponible dans ce navigateur; la lecture normale reste active.
        </p>
      )}
    </section>
  );
}
