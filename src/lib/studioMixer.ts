/**
 * Moteur audio local du lecteur Studio (Web Audio, aucun service distant) :
 * égaliseur 10 bandes, amplificateur de basses, 300 tons de voix,
 * compresseur/limiteur de mastering, stéréo, synthétiseur et enregistrement.
 */
export const EQ_BANDS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

export type VoiceFamily = { id: string; label: string };
export const VOICE_FAMILIES: VoiceFamily[] = [
  { id: "grave", label: "Grave" }, { id: "aigu", label: "Aigu" }, { id: "robot", label: "Robot" },
  { id: "radio", label: "Radio" }, { id: "telephone", label: "Téléphone" }, { id: "cathedrale", label: "Cathédrale" },
  { id: "echo", label: "Écho" }, { id: "chorus", label: "Chorus" }, { id: "distorsion", label: "Distorsion" },
  { id: "alien", label: "Alien" }, { id: "eau", label: "Sous l'eau" }, { id: "stade", label: "Stade" },
];
export const LEVELS_PER_FAMILY = 25;

export type VoiceParams = {
  low: number; high: number; presence: number; band: [number, number] | null;
  ring: number; ringFreq: number; drive: number; delay: number; feedback: number;
  reverb: number; chorus: number; lowpass: number;
};
export type VoicePreset = { id: string; family: string; level: number; label: string; params: VoiceParams };

const neutral = (): VoiceParams => ({ low: 0, high: 0, presence: 0, band: null, ring: 0, ringFreq: 30, drive: 0, delay: 0, feedback: 0, reverb: 0, chorus: 0, lowpass: 20000 });

export function voiceParams(family: string, level: number): VoiceParams {
  const k = Math.max(1, Math.min(LEVELS_PER_FAMILY, level)) / LEVELS_PER_FAMILY; // 0.04 → 1
  const p = neutral();
  switch (family) {
    case "grave": p.low = 4 + 14 * k; p.high = -3 - 9 * k; p.lowpass = 9000 - 6000 * k; break;
    case "aigu": p.high = 4 + 14 * k; p.low = -3 - 10 * k; p.presence = 3 + 6 * k; break;
    case "robot": p.ring = 0.4 + 0.6 * k; p.ringFreq = 20 + 140 * k; p.presence = 4; break;
    case "radio": p.band = [400 + 400 * k, 4000 - 1500 * k]; p.drive = 0.15 + 0.35 * k; break;
    case "telephone": p.band = [500 + 300 * k, 3400 - 1200 * k]; p.presence = 6 * k; break;
    case "cathedrale": p.reverb = 0.25 + 0.75 * k; p.low = 2; break;
    case "echo": p.delay = 0.12 + 0.5 * k; p.feedback = 0.2 + 0.5 * k; break;
    case "chorus": p.chorus = 0.2 + 0.8 * k; p.high = 2; break;
    case "distorsion": p.drive = 0.2 + 0.8 * k; p.presence = 3; break;
    case "alien": p.ring = 0.3 + 0.5 * k; p.ringFreq = 300 + 900 * k; p.chorus = 0.5 * k; p.high = 4; break;
    case "eau": p.lowpass = 1600 - 1200 * k; p.chorus = 0.3 + 0.4 * k; p.reverb = 0.2; break;
    case "stade": p.reverb = 0.3 + 0.4 * k; p.delay = 0.08 + 0.15 * k; p.feedback = 0.25; p.presence = 4; break;
  }
  return p;
}

export const VOICE_PRESETS: VoicePreset[] = VOICE_FAMILIES.flatMap(f =>
  Array.from({ length: LEVELS_PER_FAMILY }, (_, i) => ({
    id: `${f.id}-${i + 1}`, family: f.id, level: i + 1, label: `${f.label} ${i + 1}`, params: voiceParams(f.id, i + 1),
  })),
);

function impulse(ctx: BaseAudioContext, seconds: number) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c += 1) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  return buf;
}

function driveCurve(amount: number) {
  const n = 1024; const curve = new Float32Array(n); const k = amount * 120;
  for (let i = 0; i < n; i += 1) { const x = (i * 2) / n - 1; curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x)); }
  return curve;
}

export type MixerEngine = ReturnType<typeof createMixer>;

export function createMixer(ctx: AudioContext, input: AudioNode, output: AudioNode) {
  const pre = ctx.createGain();
  const eq = EQ_BANDS.map((f, i) => {
    const b = ctx.createBiquadFilter();
    b.type = i === 0 ? "lowshelf" : i === EQ_BANDS.length - 1 ? "highshelf" : "peaking";
    b.frequency.value = f; b.Q.value = 1.1; b.gain.value = 0; return b;
  });
  const bass = ctx.createBiquadFilter(); bass.type = "lowshelf"; bass.frequency.value = 110;
  const sub = ctx.createBiquadFilter(); sub.type = "peaking"; sub.frequency.value = 55; sub.Q.value = 1.4;
  // Voix
  const vLow = ctx.createBiquadFilter(); vLow.type = "lowshelf"; vLow.frequency.value = 220;
  const vHigh = ctx.createBiquadFilter(); vHigh.type = "highshelf"; vHigh.frequency.value = 3200;
  const vPres = ctx.createBiquadFilter(); vPres.type = "peaking"; vPres.frequency.value = 2200; vPres.Q.value = 0.9;
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 10;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 20000;
  const shaper = ctx.createWaveShaper(); shaper.oversample = "2x";
  const ringGain = ctx.createGain(); const ringOsc = ctx.createOscillator(); ringOsc.start();
  const ringDepth = ctx.createGain(); ringOsc.connect(ringDepth); ringDepth.connect(ringGain.gain);
  const dryRing = ctx.createGain(); const wetRing = ctx.createGain();
  const ringMix = ctx.createGain();
  // Effets parallèles
  const fxIn = ctx.createGain(); const dry = ctx.createGain();
  const delay = ctx.createDelay(2); const fb = ctx.createGain(); const delayWet = ctx.createGain();
  const conv = ctx.createConvolver(); conv.buffer = impulse(ctx, 3.2); const revWet = ctx.createGain();
  const chDelay = ctx.createDelay(0.1); chDelay.delayTime.value = 0.022; const chLfo = ctx.createOscillator(); chLfo.frequency.value = 1.3;
  const chDepth = ctx.createGain(); chLfo.connect(chDepth); chDepth.connect(chDelay.delayTime); chLfo.start(); const chWet = ctx.createGain();
  // Mastering
  const comp = ctx.createDynamicsCompressor();
  const limiter = ctx.createDynamicsCompressor(); limiter.threshold.value = -1; limiter.ratio.value = 20; limiter.attack.value = 0.002; limiter.release.value = 0.08;
  const master = ctx.createGain(); const pan = ctx.createStereoPanner();
  const synthBus = ctx.createGain(); synthBus.gain.value = 0.5;

  // Câblage
  input.connect(pre);
  let node: AudioNode = pre;
  for (const b of eq) { node.connect(b); node = b; }
  node.connect(bass); bass.connect(sub); sub.connect(vLow); vLow.connect(vHigh); vHigh.connect(vPres);
  vPres.connect(hp); hp.connect(lp); lp.connect(shaper);
  shaper.connect(dryRing); shaper.connect(ringGain); ringGain.connect(wetRing);
  dryRing.connect(ringMix); wetRing.connect(ringMix);
  ringMix.connect(dry); ringMix.connect(fxIn);
  fxIn.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(delayWet);
  fxIn.connect(conv); conv.connect(revWet);
  fxIn.connect(chDelay); chDelay.connect(chWet);
  [dry, delayWet, revWet, chWet].forEach(n => n.connect(comp));
  synthBus.connect(comp);
  comp.connect(limiter); limiter.connect(master); master.connect(pan); pan.connect(output);
  const recordDest = ctx.createMediaStreamDestination(); pan.connect(recordDest);

  const t = () => ctx.currentTime;
  const set = (p: AudioParam, v: number) => p.setTargetAtTime(v, t(), 0.03);

  const engine = {
    ctx, synthBus, recordDest,
    setEq: (i: number, db: number) => set(eq[i].gain, db),
    setBass: (db: number) => { set(bass.gain, db); set(sub.gain, db * 0.6); },
    setMaster: (v: number) => set(master.gain, v),
    setPan: (v: number) => set(pan.pan, v),
    setCompressor: (amount: number) => {
      set(comp.threshold, -6 - 40 * amount); set(comp.ratio, 1 + 11 * amount); set(comp.knee, 20);
    },
    setLimiter: (on: boolean) => set(limiter.threshold, on ? -1 : 0),
    setVoice: (p: VoiceParams) => {
      set(vLow.gain, p.low); set(vHigh.gain, p.high); set(vPres.gain, p.presence);
      set(hp.frequency, p.band ? p.band[0] : 10); set(lp.frequency, p.band ? Math.min(p.band[1], p.lowpass) : p.lowpass);
      shaper.curve = p.drive > 0 ? driveCurve(p.drive) : null;
      set(ringOsc.frequency, p.ringFreq); set(ringDepth.gain, p.ring); set(wetRing.gain, p.ring); set(dryRing.gain, 1 - p.ring * 0.85);
      set(delay.delayTime, Math.max(0.001, p.delay)); set(fb.gain, p.feedback); set(delayWet.gain, p.delay > 0 ? 0.55 : 0);
      set(revWet.gain, p.reverb * 0.9); set(chWet.gain, p.chorus * 0.8); set(chDepth.gain, 0.004 * p.chorus);
      set(dry.gain, 1 - p.reverb * 0.35);
    },
  };
  engine.setVoice(neutral());
  engine.setCompressor(0.2);
  return engine;
}

export const NOTE_KEYS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export const noteFrequency = (semitoneFromA4: number) => 440 * Math.pow(2, semitoneFromA4 / 12);

export function playSynthNote(engine: MixerEngine, freq: number, wave: OscillatorType, cutoff: number, release = 0.6) {
  const { ctx, synthBus } = engine;
  const osc = ctx.createOscillator(); osc.type = wave; osc.frequency.value = freq;
  const osc2 = ctx.createOscillator(); osc2.type = wave; osc2.frequency.value = freq * 1.005;
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cutoff; f.Q.value = 4;
  const g = ctx.createGain(); const now = ctx.currentTime;
  g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.35, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, now + release);
  osc.connect(f); osc2.connect(f); f.connect(g); g.connect(synthBus);
  osc.start(now); osc2.start(now); osc.stop(now + release + 0.05); osc2.stop(now + release + 0.05);
}
