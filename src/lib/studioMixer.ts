/**
 * Moteur audio local du lecteur Studio (Web Audio, aucun service distant) :
 * égaliseur 10 bandes, amplificateur de basses, 40 familles et 1 000 réglages de timbre,
 * compresseur/limiteur de mastering, stéréo, synthétiseur et enregistrement.
 */
export const EQ_BANDS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

export type VoiceFamily = { id: string; label: string };
export const VOICE_FAMILIES: VoiceFamily[] = [
  { id: "grave", label: "Grave" }, { id: "aigu", label: "Aigu" }, { id: "robot", label: "Robot" },
  { id: "radio", label: "Radio" }, { id: "telephone", label: "Téléphone" }, { id: "cathedrale", label: "Cathédrale" },
  { id: "echo", label: "Écho" }, { id: "chorus", label: "Chorus" }, { id: "distorsion", label: "Distorsion" },
  { id: "alien", label: "Alien" }, { id: "eau", label: "Sous l'eau" }, { id: "stade", label: "Stade" },
  { id: "chaud", label: "Chaud" }, { id: "velours", label: "Velours" }, { id: "brillant", label: "Brillant" },
  { id: "aerien", label: "Aérien" }, { id: "nasal", label: "Nasal" }, { id: "creux", label: "Creux" },
  { id: "megaphone", label: "Mégaphone" }, { id: "grotte", label: "Grotte" }, { id: "petite-piece", label: "Petite pièce" },
  { id: "tunnel", label: "Tunnel" }, { id: "slapback", label: "Slapback" }, { id: "vibrato", label: "Vibrato" },
  { id: "tremolo", label: "Trémolo" }, { id: "metal", label: "Métallique" }, { id: "cartoon", label: "Cartoon" },
  { id: "geant", label: "Géant" }, { id: "chipmunk", label: "Aigu cartoon" }, { id: "demon", label: "Démon" },
  { id: "fantome", label: "Fantôme" }, { id: "vintage", label: "Vintage" }, { id: "lofi", label: "Lo-fi" },
  { id: "antenne", label: "Radio FM" }, { id: "cinema", label: "Cinématique" }, { id: "lointain", label: "Lointain" },
  { id: "proche", label: "Voix proche" }, { id: "souffle", label: "Souffle" }, { id: "annonce", label: "Annonce" },
  { id: "cristal", label: "Cristal" },
];
export const LEVELS_PER_FAMILY = 25;

export type VoiceParams = {
  low: number; high: number; presence: number; band: [number, number] | null;
  ring: number; ringFreq: number; drive: number; delay: number; feedback: number;
  reverb: number; chorus: number; lowpass: number;
};
export type VoicePreset = { id: string; family: string; level: number; label: string; params: VoiceParams };
export type VoiceModulation = {
  amount: number; low: number; high: number; presence: number;
  reverb: number; delay: number; drive: number; chorus: number;
};
export const DEFAULT_VOICE_MODULATION: VoiceModulation = {
  amount: 100, low: 0, high: 0, presence: 0, reverb: 0, delay: 0, drive: 0, chorus: 0,
};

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
    case "chaud": p.low = 3 + 6 * k; p.high = -1 - 3 * k; p.presence = 1 + 2 * k; break;
    case "velours": p.low = 2 + 4 * k; p.high = -3 - 5 * k; p.lowpass = 14000 - 5000 * k; break;
    case "brillant": p.high = 5 + 9 * k; p.presence = 2 + 5 * k; break;
    case "aerien": p.high = 3 + 7 * k; p.presence = 1 + 3 * k; p.low = -2; break;
    case "nasal": p.band = [650 + 250 * k, 2600 - 500 * k]; p.presence = 4 + 3 * k; break;
    case "creux": p.band = [240 + 120 * k, 2200 - 400 * k]; p.low = -4; p.high = -2; break;
    case "megaphone": p.band = [450, 3600 - 900 * k]; p.drive = 0.22 + 0.48 * k; p.presence = 5; break;
    case "grotte": p.reverb = 0.5 + 0.45 * k; p.delay = 0.14 + 0.22 * k; p.feedback = 0.35; p.lowpass = 9000; break;
    case "petite-piece": p.reverb = 0.12 + 0.3 * k; p.delay = 0.04 + 0.05 * k; p.feedback = 0.12; break;
    case "tunnel": p.band = [180 + 160 * k, 5000 - 1200 * k]; p.delay = 0.2 + 0.24 * k; p.feedback = 0.45; p.reverb = 0.25; break;
    case "slapback": p.delay = 0.075 + 0.09 * k; p.feedback = 0.08 + 0.12 * k; p.presence = 2; break;
    case "vibrato": p.chorus = 0.35 + 0.6 * k; p.high = 2 + 2 * k; break;
    case "tremolo": p.ring = 0.2 + 0.55 * k; p.ringFreq = 3 + 9 * k; break;
    case "metal": p.ring = 0.38 + 0.48 * k; p.ringFreq = 480 + 980 * k; p.high = 4; p.reverb = 0.18; break;
    case "cartoon": p.high = 5 + 7 * k; p.presence = 4; p.drive = 0.12 + 0.28 * k; p.chorus = 0.18; break;
    case "geant": p.low = 9 + 8 * k; p.high = -5 - 4 * k; p.lowpass = 6500 - 2200 * k; p.reverb = 0.12; break;
    case "chipmunk": p.high = 9 + 8 * k; p.low = -6 - 5 * k; p.presence = 5; p.lowpass = 16000; break;
    case "demon": p.low = 10 + 8 * k; p.high = -5; p.ring = 0.18 + 0.4 * k; p.ringFreq = 40 + 90 * k; p.drive = 0.12 + 0.32 * k; break;
    case "fantome": p.high = 3; p.low = -3; p.reverb = 0.55 + 0.4 * k; p.delay = 0.22 + 0.2 * k; p.feedback = 0.38; break;
    case "vintage": p.band = [100 + 100 * k, 7600 - 1800 * k]; p.drive = 0.08 + 0.24 * k; p.low = 2; p.high = -2; break;
    case "lofi": p.band = [180 + 100 * k, 5200 - 1300 * k]; p.drive = 0.22 + 0.32 * k; p.high = -3; p.reverb = 0.08; break;
    case "antenne": p.band = [250 + 100 * k, 6800 - 2200 * k]; p.drive = 0.12 + 0.2 * k; p.presence = 3; p.chorus = 0.08; break;
    case "cinema": p.low = 2; p.presence = 2 + 2 * k; p.reverb = 0.32 + 0.28 * k; p.delay = 0.1 + 0.1 * k; p.feedback = 0.2; break;
    case "lointain": p.lowpass = 6200 - 2400 * k; p.high = -3; p.reverb = 0.35 + 0.3 * k; p.delay = 0.12; p.feedback = 0.18; break;
    case "proche": p.low = 2; p.presence = 5 + 4 * k; p.high = 1 + 2 * k; p.reverb = 0.04; break;
    case "souffle": p.band = [350 + 250 * k, 9000 - 2000 * k]; p.high = 4 + 3 * k; p.low = -5; p.chorus = 0.08; break;
    case "annonce": p.band = [100 + 120 * k, 9500 - 1400 * k]; p.presence = 4 + 3 * k; p.low = 1; break;
    case "cristal": p.high = 7 + 5 * k; p.presence = 3 + 4 * k; p.chorus = 0.22 + 0.25 * k; p.reverb = 0.18 + 0.24 * k; break;
  }
  return p;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function modulateVoiceParams(params: VoiceParams, modulation: VoiceModulation): VoiceParams {
  const amount = clamp(modulation.amount, 0, 100) / 100;
  return {
    ...params,
    low: clamp(params.low * amount + modulation.low, -18, 18),
    high: clamp(params.high * amount + modulation.high, -18, 18),
    presence: clamp(params.presence * amount + modulation.presence, -18, 18),
    band: amount === 0 ? null : params.band,
    ring: params.ring * amount,
    drive: clamp(params.drive * amount + modulation.drive / 100, 0, 1),
    delay: clamp(params.delay * amount + modulation.delay / 100, 0, 1.5),
    feedback: params.feedback * amount,
    reverb: clamp(params.reverb * amount + modulation.reverb / 100, 0, 1),
    chorus: clamp(params.chorus * amount + modulation.chorus / 100, 0, 1),
    lowpass: 20000 + (params.lowpass - 20000) * amount,
  };
}

export const VOICE_PRESETS: VoicePreset[] = VOICE_FAMILIES.flatMap(f =>
  Array.from({ length: LEVELS_PER_FAMILY }, (_, i) => ({
    id: `${f.id}-${i + 1}`, family: f.id, level: i + 1, label: `${f.label} ${i + 1}`, params: voiceParams(f.id, i + 1),
  })),
);

export const STUDIO_SOUND_EFFECTS = [
  { id: "laugh", label: "Rire cartoon", group: "Expressions" },
  { id: "cry", label: "Pleurs", group: "Expressions" },
  { id: "surprise", label: "Surprise", group: "Expressions" },
  { id: "gasp", label: "Inspiration", group: "Expressions" },
  { id: "sigh", label: "Soupir", group: "Expressions" },
  { id: "cheer", label: "Acclamation", group: "Foule" },
  { id: "applause", label: "Applaudissements", group: "Foule" },
  { id: "boo", label: "Brouhaha", group: "Foule" },
  { id: "boing", label: "Rebond comique", group: "Cartoon" },
  { id: "impact", label: "Impact dramatique", group: "Cinéma" },
  { id: "riser", label: "Montée dramatique", group: "Cinéma" },
  { id: "sparkle", label: "Étincelles", group: "Cartoon" },
  { id: "giggle", label: "Ricanement", group: "Expressions" },
  { id: "snicker", label: "Petit rire", group: "Expressions" },
  { id: "sob", label: "Sanglot", group: "Expressions" },
  { id: "hiccup", label: "Hoquet", group: "Expressions" },
  { id: "cough", label: "Toux", group: "Expressions" },
  { id: "sneeze", label: "Éternuement", group: "Expressions" },
  { id: "yawn", label: "Bâillement", group: "Expressions" },
  { id: "whistle", label: "Sifflement", group: "Expressions" },
  { id: "wow", label: "Étonnement", group: "Expressions" },
  { id: "tada", label: "Tada !", group: "Expressions" },
  { id: "drumroll", label: "Roulement", group: "Cinéma" },
  { id: "whoosh", label: "Whoosh", group: "Cinéma" },
  { id: "laser", label: "Laser", group: "Sci-fi" },
  { id: "glitch", label: "Glitch", group: "Sci-fi" },
  { id: "error", label: "Erreur rétro", group: "Sci-fi" },
  { id: "notify", label: "Notification", group: "Signaux" },
  { id: "bubble", label: "Bulle", group: "Cartoon" },
  { id: "spring", label: "Ressort", group: "Cartoon" },
  { id: "footsteps", label: "Pas comiques", group: "Cartoon" },
  { id: "wind", label: "Vent", group: "Ambiances" },
  { id: "rain", label: "Pluie légère", group: "Ambiances" },
  { id: "heartbeat", label: "Battement", group: "Ambiances" },
  { id: "doorbell", label: "Ding-dong", group: "Signaux" },
  { id: "crowd-laugh", label: "Rires de foule", group: "Foule" },
  { id: "crowd-gasp", label: "Surprise collective", group: "Foule" },
  { id: "crowd-clap", label: "Ovations", group: "Foule" },
  { id: "scifi-hit", label: "Impact sci-fi", group: "Sci-fi" },
  { id: "magic-riser", label: "Montée magique", group: "Cinéma" },
] as const;

export type StudioSoundEffectId = (typeof STUDIO_SOUND_EFFECTS)[number]["id"];

function playEffectTone(engine: MixerEngine, frequency: number, start: number, duration: number, volume: number, wave: OscillatorType = "sine", endFrequency?: number) {
  const { ctx, synthBus } = engine;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(Math.max(25, frequency), start);
  if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(25, endFrequency), start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(Math.max(0.0001, volume), start + Math.min(0.025, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(synthBus);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.015);
}

function playEffectNoise(engine: MixerEngine, start: number, duration: number, volume: number, filterType: BiquadFilterType, lowFrequency: number, highFrequency: number) {
  const { ctx, synthBus } = engine;
  const buffer = ctx.createBuffer(1, Math.max(1, Math.ceil(ctx.sampleRate * duration)), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = filterType;
  filter.frequency.setValueAtTime(lowFrequency, start);
  filter.frequency.exponentialRampToValueAtTime(highFrequency, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(Math.max(0.0001, volume), start + Math.min(0.03, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(synthBus);
  source.start(start);
  source.stop(start + duration + 0.015);
}

export function playStudioSoundEffect(engine: MixerEngine, effectId: StudioSoundEffectId, intensity = 0.7): boolean {
  if (!STUDIO_SOUND_EFFECTS.some((effect) => effect.id === effectId)) return false;
  const amount = clamp(intensity, 0, 1);
  if (amount === 0) return true;
  const now = engine.ctx.currentTime + 0.015;
  const tone = (frequency: number, offset: number, duration: number, level: number, wave: OscillatorType = "sine", endFrequency?: number) =>
    playEffectTone(engine, frequency, now + offset, duration, amount * level, wave, endFrequency);
  const noise = (offset: number, duration: number, level: number, filter: BiquadFilterType, low: number, high: number) =>
    playEffectNoise(engine, now + offset, duration, amount * level, filter, low, high);

  switch (effectId) {
    case "laugh":
      for (let i = 0; i < 5; i += 1) {
        const offset = i * 0.16;
        tone(i % 2 ? 510 : 680, offset, 0.13, 0.16, "triangle", i % 2 ? 440 : 560);
        tone(i % 2 ? 1020 : 1360, offset, 0.1, 0.045);
      }
      break;
    case "cry":
      tone(720, 0, 0.9, 0.16, "sine", 390);
      tone(725, 0.06, 0.78, 0.055, "sine", 395);
      tone(520, 0.86, 0.55, 0.12, "sine", 320);
      break;
    case "surprise":
      noise(0, 0.23, 0.16, "bandpass", 900, 5200);
      tone(280, 0.04, 0.72, 0.18, "sine", 1180);
      tone(420, 0.05, 0.62, 0.07, "triangle", 1720);
      break;
    case "gasp":
      noise(0, 0.72, 0.2, "bandpass", 500, 3600);
      tone(370, 0.04, 0.6, 0.055, "sine", 690);
      break;
    case "sigh":
      noise(0, 1.25, 0.16, "lowpass", 2400, 500);
      tone(330, 0.12, 1.0, 0.07, "sine", 185);
      break;
    case "cheer":
      tone(420, 0, 0.95, 0.12, "sawtooth", 680);
      tone(520, 0.05, 0.9, 0.1, "triangle", 790);
      tone(650, 0.1, 0.78, 0.07, "sine", 880);
      noise(0.05, 0.8, 0.055, "bandpass", 700, 4500);
      break;
    case "applause":
      for (let i = 0; i < 26; i += 1) {
        const offset = i * 0.035 + Math.random() * 0.045;
        noise(offset, 0.055 + Math.random() * 0.035, 0.13 + Math.random() * 0.08, "bandpass", 900 + Math.random() * 1300, 5200 + Math.random() * 2600);
      }
      break;
    case "boo":
      for (let i = 0; i < 5; i += 1) tone(170 + Math.random() * 45, i * 0.11, 0.5, 0.13, "sawtooth", 125 + Math.random() * 35);
      noise(0.05, 0.75, 0.08, "lowpass", 1100, 700);
      break;
    case "boing":
      tone(880, 0, 0.72, 0.2, "triangle", 95);
      tone(1320, 0, 0.48, 0.06, "sine", 140);
      break;
    case "impact":
      tone(110, 0, 0.85, 0.24, "sine", 38);
      noise(0, 0.2, 0.18, "lowpass", 1800, 180);
      break;
    case "riser":
      tone(90, 0, 1.1, 0.16, "sawtooth", 1050);
      tone(180, 0, 1.1, 0.08, "sine", 2100);
      noise(0, 1.1, 0.06, "highpass", 500, 9000);
      break;
    case "sparkle":
      [880, 1175, 1480, 1760, 2350].forEach((frequency, i) => tone(frequency, i * 0.075, 0.46, 0.13));
      break;
    case "giggle":
      for (let i = 0; i < 4; i += 1) tone(720 + (i % 2) * 180, i * 0.11, 0.085, 0.13, "triangle", 520 + (i % 2) * 120);
      break;
    case "snicker":
      for (let i = 0; i < 3; i += 1) {
        tone(520 + i * 70, i * 0.13, 0.1, 0.12, "sine", 430 + i * 50);
        noise(i * 0.13, 0.07, 0.035, "bandpass", 1000, 2600);
      }
      break;
    case "sob":
      tone(510, 0, 0.35, 0.16, "sine", 360);
      tone(440, 0.42, 0.58, 0.13, "sine", 270);
      noise(0.45, 0.4, 0.04, "bandpass", 800, 1800);
      break;
    case "hiccup":
      for (let i = 0; i < 3; i += 1) {
        noise(i * 0.24, 0.055, 0.12, "bandpass", 650, 2200);
        tone(420 + i * 80, i * 0.24, 0.12, 0.09, "triangle", 680 + i * 70);
      }
      break;
    case "cough":
      for (let i = 0; i < 3; i += 1) noise(i * 0.2, 0.11, 0.15, "lowpass", 1800, 650);
      break;
    case "sneeze":
      noise(0, 0.26, 0.08, "bandpass", 500, 2400);
      noise(0.25, 0.42, 0.24, "highpass", 600, 4800);
      tone(250, 0.27, 0.34, 0.08, "triangle", 120);
      break;
    case "yawn":
      tone(390, 0, 1.05, 0.1, "triangle", 190);
      tone(780, 0.08, 0.82, 0.035, "sine", 360);
      noise(0.14, 0.8, 0.06, "bandpass", 700, 1400);
      break;
    case "whistle":
      tone(1250, 0, 0.72, 0.12, "sine", 1850);
      tone(1245, 0.76, 0.38, 0.1, "sine", 900);
      break;
    case "wow":
      tone(260, 0, 0.32, 0.12, "sine", 420);
      tone(420, 0.3, 0.7, 0.14, "sine", 960);
      break;
    case "tada":
      [440, 554, 659, 880].forEach((frequency, i) => tone(frequency, i * 0.11, 0.48, 0.11, "triangle"));
      break;
    case "drumroll":
      for (let i = 0; i < 18; i += 1) noise(i * 0.055, 0.065, 0.15 + i * 0.003, "lowpass", 1200, 360);
      tone(95, 1.02, 0.42, 0.17, "sine", 45);
      break;
    case "whoosh":
      noise(0, 0.72, 0.2, "bandpass", 260, 6500);
      break;
    case "laser":
      tone(1450, 0, 0.42, 0.15, "sawtooth", 85);
      break;
    case "glitch":
      for (let i = 0; i < 10; i += 1) tone(140 + Math.random() * 1500, i * 0.045, 0.027, 0.11, "square");
      break;
    case "error":
      tone(240, 0, 0.18, 0.12, "square");
      tone(180, 0.2, 0.24, 0.12, "square");
      break;
    case "notify":
      tone(880, 0, 0.28, 0.12, "sine");
      tone(1320, 0.16, 0.44, 0.11, "sine");
      break;
    case "bubble":
      tone(260, 0, 0.28, 0.14, "sine", 780);
      tone(340, 0.24, 0.24, 0.1, "sine", 920);
      break;
    case "spring":
      tone(1050, 0, 0.82, 0.18, "triangle", 72);
      break;
    case "footsteps":
      for (let i = 0; i < 6; i += 1) {
        const offset = i * 0.22;
        noise(offset, 0.09, 0.13, "lowpass", 1400, 180);
        tone(100 + (i % 2) * 25, offset, 0.12, 0.08, "sine", 65);
      }
      break;
    case "wind":
      noise(0, 1.6, 0.12, "lowpass", 900, 250);
      tone(170, 0, 1.5, 0.035, "sine", 110);
      break;
    case "rain":
      for (let i = 0; i < 30; i += 1) noise(i * 0.04 + Math.random() * 0.025, 0.045, 0.065, "highpass", 1800 + Math.random() * 1800, 6000);
      break;
    case "heartbeat":
      for (let i = 0; i < 3; i += 1) {
        tone(72, i * 0.65, 0.2, 0.2, "sine", 42);
        tone(62, i * 0.65 + 0.18, 0.17, 0.13, "sine", 36);
      }
      break;
    case "doorbell":
      tone(740, 0, 0.45, 0.14, "sine");
      tone(550, 0.48, 0.62, 0.14, "sine");
      break;
    case "crowd-laugh":
      for (let voice = 0; voice < 4; voice += 1) {
        for (let i = 0; i < 3; i += 1) tone(430 + voice * 140 + Math.random() * 90, voice * 0.08 + i * 0.14, 0.095, 0.07, "triangle", 360 + voice * 100);
      }
      break;
    case "crowd-gasp":
      for (let i = 0; i < 8; i += 1) noise(i * 0.07, 0.32, 0.055, "bandpass", 650 + i * 40, 3200 + i * 140);
      break;
    case "crowd-clap":
      for (let i = 0; i < 40; i += 1) noise(i * 0.028 + Math.random() * 0.07, 0.045, 0.1 + Math.random() * 0.07, "bandpass", 1000 + Math.random() * 1800, 5000 + Math.random() * 2700);
      break;
    case "scifi-hit":
      tone(440, 0, 0.56, 0.17, "sawtooth", 38);
      tone(880, 0, 0.4, 0.07, "sine", 72);
      noise(0, 0.12, 0.1, "highpass", 1600, 700);
      break;
    case "magic-riser":
      [392, 494, 587, 784, 988, 1175].forEach((frequency, i) => tone(frequency, i * 0.13, 0.48, 0.1));
      break;
  }
  return true;
}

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
