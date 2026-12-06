/** Metres, Y-up. Pose curves are authored locally; no generated animation requests. */
export type HumanAction = "walk" | "run" | "idle" | "dance" | "drink" | "phone" | "crouch" | "sit" | "clap" | "change" | "eat" | "wait" | "shop" | "cycle" | "dispose";
export type HumanPose = {
  hips: number; lean: number; twist: number; head: number;
  armL: number; armR: number; spreadL: number; spreadR: number;
  elbowL: number; elbowR: number; wrist: number;
  footLX: number; footRX: number; footLZ: number; footRZ: number;
  liftL: number; liftR: number; offsetX: number; offsetZ: number; yaw: number;
};
export const DANCE_DURATION = 180;
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const smooth = (n: number) => { const x = clamp(n, 0, 1); return x * x * (3 - 2 * x); };
export const neutralPose = (): HumanPose => ({ hips: .99, lean: 0, twist: 0, head: 0, armL: -.08, armR: -.08, spreadL: -.1, spreadR: .1, elbowL: -.16, elbowR: -.16, wrist: 0, footLX: -.115, footRX: .115, footLZ: 0, footRZ: 0, liftL: 0, liftR: 0, offsetX: 0, offsetZ: 0, yaw: 0 });
export function blendPose(a: HumanPose, b: HumanPose, alpha: number): HumanPose {
  const result = neutralPose();
  for (const key of Object.keys(result) as (keyof HumanPose)[]) result[key] = a[key] + (b[key] - a[key]) * alpha;
  return result;
}

/** Two-bone sagittal IK: feet stay on their contact plane, with positive knee flexion. */
export function solveLeg(hipHeight: number, forward: number, lift = 0) {
  const down = Math.max(.1, hipHeight - .10 - lift - .045);
  const distance = clamp(Math.hypot(down, forward), .08, .839);
  const knee = 2 * Math.acos(distance / .84);
  const hip = -Math.atan2(forward, down) - knee / 2;
  return { hip, knee, foot: -hip - knee };
}

export type DanceStyle = "hiphop" | "dubstep" | "groove";
/** Genre picks the style; unknown genres rotate styles every phrase so the dancer keeps varying. */
export function danceStyleFor(genre: string, seconds: number): DanceStyle {
  if (/dub|bass|trap|drum|brostep|edm/i.test(genre)) return "dubstep";
  if (/hip|rap|urban|r&b|rnb|funk|drill/i.test(genre)) return "hiphop";
  if (/jazz|class|chill|lofi|ambiance/i.test(genre)) return "groove";
  return (["hiphop", "dubstep", "hiphop", "groove"] as const)[Math.floor(seconds / 15) % 4];
}

/** Hip-hop: knee bounce, running man, arm waves, chest pops and toprock crosses, on the beat. */
function hipHopPose(t: number, a: number): HumanPose {
  const p = neutralPose();
  const bpm = 94 / 60, beat = t * bpm * Math.PI * 2, phrase = Math.floor(t / 7.5) % 5;
  const bounce = Math.abs(Math.sin(beat / 2));
  p.hips = .93 - bounce * .09 * a; p.lean = .1 * a + bounce * .05 * a; p.head = -.08 * a + bounce * .1 * a;
  p.footLX = -.17; p.footRX = .17;
  p.armL = -.35 * a; p.armR = -.35 * a; p.elbowL = p.elbowR = -1.1 * a; p.spreadL = -.25; p.spreadR = .25;
  const s = Math.sin(beat / 2), c = Math.cos(beat / 2);
  if (phrase === 0) { // running man
    p.footLZ = s * .26 * a; p.footRZ = -s * .26 * a; p.liftL = Math.max(0, c) * .2 * a; p.liftR = Math.max(0, -c) * .2 * a;
    p.armL = -.9 * a - s * .3; p.armR = -.9 * a + s * .3; p.offsetZ = Math.sin(beat / 8) * .2 * a;
  } else if (phrase === 1) { // arm wave travelling through the shoulders
    p.spreadL = -1.35 * a + Math.sin(beat) * .25; p.spreadR = 1.35 * a + Math.sin(beat - 1.2) * .25;
    p.elbowL = Math.sin(beat - .6) * .7 * a; p.elbowR = Math.sin(beat - 1.8) * .7 * a; p.wrist = Math.sin(beat - 2.4) * .5 * a; p.twist = Math.sin(beat / 2) * .15 * a;
  } else if (phrase === 2) { // chest pops with sharp hits
    const hit = Math.pow(Math.max(0, Math.sin(beat)), 6);
    p.lean = -.12 * hit * a + .05; p.twist = (Math.floor(t * bpm) % 2 ? 1 : -1) * .22 * a; p.armL = -1.1 * a; p.armR = -.2 - hit * .6 * a; p.elbowR = -1.6 * a; p.head = .1 * hit;
  } else if (phrase === 3) { // toprock: crossing steps with open arms
    const cross = Math.sin(beat / 2);
    p.footLX = -.17 + Math.max(0, cross) * .3 * a; p.footRX = .17 + Math.min(0, cross) * .3 * a; p.footLZ = Math.max(0, cross) * .22 * a; p.footRZ = Math.max(0, -cross) * .22 * a;
    p.spreadL = -.9 * a; p.spreadR = .9 * a; p.twist = -cross * .4 * a; p.offsetX = Math.sin(beat / 8) * .5 * a;
  } else { // shoulder-lean slide with a spin finish
    p.offsetX = Math.sin(beat / 4) * .7 * a; p.lean = .18 * a; p.twist = Math.sin(beat / 4) * .3 * a; p.armL = -1.4 * a; p.elbowL = -1.7 * a;
    p.yaw = smooth(((t % 7.5) - 5.5) / 1.5) * Math.PI * 2;
  }
  return p;
}

/** Dubstep: robot hits on the wobble, slow-motion glides, liquid arms and freezes on the drop. */
function dubstepPose(t: number, a: number): HumanPose {
  const p = neutralPose();
  const bpm = 140 / 60, beat = t * bpm * Math.PI, phrase = Math.floor(t / 7.5) % 4;
  const step = Math.floor(t * bpm * 2) / (bpm * 2); // quantised time: robotic, held positions
  const wob = Math.sin(t * bpm * Math.PI * 4);
  p.footLX = -.19; p.footRX = .19; p.hips = .94;
  if (phrase === 0) { // robot
    const q = step * bpm * Math.PI;
    p.armL = Math.sign(Math.sin(q)) * -.8 * a; p.armR = Math.sign(Math.cos(q)) * -.8 * a; p.elbowL = p.elbowR = -1.57 * a;
    p.head = Math.sign(Math.sin(q * .5)) * .15 * a; p.twist = Math.sign(Math.cos(q * .5)) * .25 * a;
  } else if (phrase === 1) { // slow-motion glide (moonwalk style)
    const g = (t % 2) / 2;
    p.footLZ = (g < .5 ? -.25 + g : .25 - (g - .5)) * a; p.footRZ = -p.footLZ; p.liftL = g < .5 ? .08 * a : 0; p.liftR = g >= .5 ? .08 * a : 0;
    p.offsetZ = Math.sin(t * .4) * .6 * a; p.armL = -.4; p.armR = -.4; p.elbowL = p.elbowR = -.9; p.lean = -.05;
  } else if (phrase === 2) { // liquid arms on the wobble bass
    p.spreadL = -1 * a + wob * .35 * a; p.spreadR = 1 * a - wob * .35 * a; p.elbowL = -.8 + Math.sin(beat * .5) * .7 * a; p.elbowR = -.8 + Math.cos(beat * .5) * .7 * a;
    p.wrist = wob * .6 * a; p.hips = .9 - Math.abs(wob) * .05 * a; p.twist = Math.sin(beat * .25) * .3 * a;
  } else { // build-up then a frozen drop pose and stomps
    const within = t % 7.5;
    if (within < 4) { p.hips = .97 - within / 4 * .25 * a; p.lean = within / 4 * .35 * a; p.armL = p.armR = -within / 4 * .8 * a; }
    else if (within < 5.2) { p.hips = .78; p.lean = .1; p.armL = -2.4 * a; p.armR = -.2; p.spreadR = 1.2 * a; p.footLX = -.32; p.footRX = .32; }
    else { const stomp = Math.max(0, Math.sin(beat)); p.liftL = stomp * .22 * a; p.liftR = Math.max(0, -Math.sin(beat)) * .22 * a; p.hips = .86; p.lean = .25 * a; p.armL = p.armR = -.5 - stomp * .5; p.elbowL = p.elbowR = -1.4; }
  }
  return p;
}

/** Twelve composed 15-second phrases, including holds and a closing bow. */
export function dancePose(seconds: number, genre = "", energy = .65): HumanPose {
  const style = danceStyleFor(genre, seconds);
  if (style !== "groove") {
    const tt = ((seconds % DANCE_DURATION) + DANCE_DURATION) % DANCE_DURATION;
    const w = tt % 15;
    const env = (w < .5 ? smooth(w / .5) : w > 14.5 ? 1 - smooth((w - 14.5) / .5) : 1) * (.55 + clamp(energy, 0, 1) * .45);
    return style === "hiphop" ? hipHopPose(tt, env) : dubstepPose(tt, env);
  }
  const t = ((seconds % DANCE_DURATION) + DANCE_DURATION) % DANCE_DURATION;
  const phrase = Math.floor(t / 15);
  const within = t % 15;
  const cadence = /jazz|class|chill|lofi|ambiance/i.test(genre) ? 1.35 : /rock|metal|electro|techno/i.test(genre) ? 2.1 : 1.75;
  const beat = t * cadence * Math.PI;
  const step = Math.sin(beat), opposite = Math.sin(beat + Math.PI);
  const p = neutralPose();
  const drive = .5 + clamp(energy, 0, 1) * .5;
  // A deliberate two-second hold at each phrase ending, with an eased release.
  const activity = within > 12 ? 1 - smooth((within - 12) / 1) : smooth(within / .65);
  const a = drive * activity;
  p.hips = .97 - Math.abs(step) * .07 * a;
  p.lean = Math.sin(beat * .5) * .09 * a;
  p.twist = step * .18 * a;
  p.head = -.03 + Math.sin(beat * .5) * .06 * a;
  p.footLZ = step * .19 * a; p.footRZ = opposite * .19 * a;
  p.liftL = Math.max(0, step) * .13 * a; p.liftR = Math.max(0, opposite) * .13 * a;
  p.armL = opposite * .42 * a; p.armR = step * .42 * a;
  p.elbowL = -.45 - Math.max(0, step) * .65 * a; p.elbowR = -.45 - Math.max(0, opposite) * .65 * a;
  switch (phrase) {
    case 0: p.offsetX = Math.sin(beat * .5) * .32 * a; break; // step-touch entrance
    case 1: p.footLZ *= 2; p.footRZ *= 2; p.offsetZ = Math.sin(beat * .25) * .4 * a; break; // travelling rock step
    case 2: p.spreadL = -.7 * a; p.spreadR = .7 * a; p.wrist = step * .45 * a; break; // arm isolation
    case 3: p.offsetX = Math.sin(beat * .25) * .65 * a; p.footLX -= .18 * a; p.footRX += .18 * a; p.twist = step * .4 * a; break; // side shuffle
    case 4: p.yaw = smooth(Math.min(within / 10, 1)) * Math.PI * 2; p.spreadL = -.4 * a; p.spreadR = .4 * a; break; // controlled full turn
    case 5: p.hips = .99 - smooth((1 + step) / 2) * .29 * a; p.lean = .23 * a; p.armL = -.65 * a; p.armR = -.65 * a; break; // low groove
    case 6: p.armL = -1.3 * a; p.armR = -1.3 * a; p.elbowL = -.5 - step * .3 * a; p.elbowR = -.5 + step * .3 * a; break; // upper-body accents
    case 7: p.offsetX = Math.sin(beat * .25) * .6 * a; p.offsetZ = Math.cos(beat * .25) * .3 * a; p.yaw = Math.sin(beat * .25) * .6 * a; break; // curved travelling steps
    case 8: p.liftL *= 2; p.liftR *= 2; p.armL = -step * .9 * a; p.armR = step * .9 * a; break; // alternating kicks
    case 9: p.spreadL = -1.35 * a; p.spreadR = 1.35 * a; p.twist = step * .35 * a; break; // open flourish
    case 10: p.offsetX = Math.sin(beat * .5) * .45 * a; p.armL = -1.7 * a; p.armR = -.2 * a; p.yaw = Math.sin(beat * .125) * 1.1 * a; break;
    case 11: {
      const bow = smooth((within - 6) / 2) * (1 - smooth((within - 11) / 2));
      p.lean = bow * .65; p.hips -= bow * .08; p.armL = -.3; p.armR = -.3; p.offsetX = 0;
      break;
    }
  }
  return p;
}

export function actionPose(action: HumanAction, time: number, speed = 1): HumanPose {
  const p = neutralPose();
  const run = action === "run";
  const cycle = time * (run ? 7.2 : 5.2);
  const gait = Math.sin(cycle);
  if (action === "walk" || action === "run") {
    // Distance-driven cadence, a lower pelvis and longer opposite strides keep the IK
    // inside its reach instead of producing the former short, stamping run.
    const effort = clamp(speed / (run ? 1.9 : .95), .65, 1.12);
    const stride = (run ? .40 : .27) * effort;
    p.hips = (run ? .88 : .93) + Math.cos(cycle * 2) * (run ? .025 : .014);
    p.lean = run ? .17 : .045;
    p.head = -p.lean * .55;
    p.footLZ = gait * stride; p.footRZ = -gait * stride;
    p.liftL = Math.max(0, gait) * (run ? .18 : .09); p.liftR = Math.max(0, -gait) * (run ? .18 : .09);
    p.armL = -gait * (run ? .78 : .38); p.armR = gait * (run ? .78 : .38);
    p.elbowL = run ? -1.05 - Math.max(0, gait) * .25 : -.28;
    p.elbowR = run ? -1.05 - Math.max(0, -gait) * .25 : -.28;
    p.twist = -gait * (run ? .12 : .065);
  } else if (action === "cycle") {
    const pedal = Math.sin(time * 4.4);
    p.hips = .88; p.lean = .30; p.head = -.12;
    p.footLZ = pedal * .25; p.footRZ = -pedal * .25;
    p.liftL = .08 + Math.max(0, pedal) * .14; p.liftR = .08 + Math.max(0, -pedal) * .14;
    p.armL = p.armR = -.95; p.elbowL = p.elbowR = -.72; p.twist = pedal * .025;
  } else if (action === "dispose") {
    const toss = smooth(time / .8) * (1 - smooth((time - 2.1) / .7));
    p.hips -= toss * .09; p.lean = toss * .22; p.armR = -.35 - toss * 1.15; p.elbowR = -.55 - toss * .65; p.head = toss * .12;
  } else if (action === "sit") {
    p.hips = .61; p.footLZ = p.footRZ = .47; p.armL = p.armR = -.45; p.elbowL = p.elbowR = -.8; p.lean = .06;
  } else if (action === "crouch") {
    const down = smooth(time / 1.4) * (1 - smooth((time - 4) / 1.4));
    p.hips -= .42 * down; p.lean = .35 * down; p.armR = -.9 * down; p.elbowR = -.5;
  } else if (action === "drink") {
    const sip = smooth((time - 1) / 1.5) * (1 - smooth((time - 4) / 1.4));
    p.armR = -.45 - sip * .5; p.elbowR = -1.35 - sip * .85; p.head = -sip * .13; p.wrist = sip * .15;
  } else if (action === "phone") {
    p.armR = -.55; p.elbowR = -1.65; p.armL = -.4; p.elbowL = -1.25; p.head = .24;
    p.wrist = Math.sin(time * 2.4) * .09;
  } else if (action === "clap") {
    p.armL = p.armR = -.95; p.spreadL = -.2 - Math.abs(gait) * .35; p.spreadR = .2 + Math.abs(gait) * .35; p.elbowL = p.elbowR = -1.4;
  } else if (action === "change") { // pulling a top over the head, then adjusting it
    const k = (time % 6) / 6, up = Math.sin(k * Math.PI);
    p.armL = p.armR = -2.6 * up; p.elbowL = p.elbowR = -1.2 * up - .3; p.head = .1 * up; p.lean = .05;
  } else if (action === "eat") {
    const bite = Math.max(0, Math.sin(time * 1.3));
    p.armR = -.6 - bite * .5; p.elbowR = -1.5 - bite * .7; p.armL = -.4; p.elbowL = -1.1; p.head = -bite * .1;
  } else if (action === "wait") {
    p.footLX = -.17; p.footRX = .14; p.hips = .98; p.twist = Math.sin(time * .3) * .1; p.head = Math.sin(time * .4) * .2; p.armL = -.15; p.elbowL = -1.6; p.wrist = .2;
  } else if (action === "shop") {
    p.armL = -.8; p.elbowL = -.9; p.head = .15 + Math.sin(time * .7) * .08; p.twist = Math.sin(time * .5) * .2; p.lean = .08;
  } else { p.head = Math.sin(time * .5) * .035; p.lean = Math.sin(time * .8) * .008; }
  return p;
}

export type RouteStop = { x: number; z: number; action: HumanAction; duration: number; facing?: number; travel?: "walk" | "run" | "cycle" };
export const BENCH_SPOTS = [
  { x: -5.4, z: -3, facing: 0 },
  { x: 5.4, z: -3, facing: 0 },
] as const;
export function visitorRoute(index: number): RouteStop[] {
  const side = index % 2 ? -1 : 1;
  const lane = Math.floor(index / 2) % 4;
  const rowOffset = Math.floor(index / 8) * .37;
  return [
    { x: side * (3.5 + lane * .55), z: 2.3 - lane * 1.4, action: "clap", duration: 5 + lane },
    { x: side * (4 + lane * .45 + rowOffset), z: -5 - lane * .6, action: index % 3 ? "phone" : "drink", duration: 7 },
    { x: side * (7 + lane * .3), z: -10.5 - rowOffset, action: "idle", duration: 3 },
    { x: side * 11.5, z: -4 + lane * 1.1 + rowOffset, action: "crouch", duration: 6 },
    { x: side * (5 + lane * .45), z: 3.5, action: "drink", duration: 7 },
    ...cityStops(index, side, lane),
  ];
}

/** Hub stops outside the studio: wardrobe, fast food, shops, bus/metro/train waits. */
export const CITY_SPOTS = {
  wardrobe: { x: -13.5, z: -8 }, food: { x: 14.5, z: 4.5 }, bus: { x: 15.5, z: -3 },
  metro: { x: -15.5, z: 3 }, shop: { x: -14.5, z: -2.5 }, train: { x: 0, z: -15.5 },
  bin: { x: -4.3, z: 4 }, bikeStart: { x: 16.2, z: 6 }, bikeEnd: { x: 16.2, z: -8 }, run: { x: 4, z: 5.5 },
};

/** The lead dancer leaves the stage for ordinary activities, then returns for a new set. */
export function leaderRoute(): RouteStop[] {
  return [
    { x: 0, z: .5, action: "dance", duration: 32 },
    { x: CITY_SPOTS.bin.x - .8, z: CITY_SPOTS.bin.z, action: "dispose", duration: 5, facing: -Math.PI / 2, travel: "walk" },
    { x: BENCH_SPOTS[0].x, z: BENCH_SPOTS[0].z, action: "sit", duration: 12, facing: BENCH_SPOTS[0].facing },
    { x: CITY_SPOTS.bikeStart.x, z: CITY_SPOTS.bikeStart.z, action: "cycle", duration: .8, facing: Math.PI },
    { x: CITY_SPOTS.bikeEnd.x, z: CITY_SPOTS.bikeEnd.z, action: "cycle", duration: .8, facing: Math.PI, travel: "cycle" },
    { x: CITY_SPOTS.run.x, z: CITY_SPOTS.run.z, action: "idle", duration: 1, travel: "run" },
    { x: CITY_SPOTS.wardrobe.x + 1, z: CITY_SPOTS.wardrobe.z + .7, action: "change", duration: 8, facing: Math.PI },
    { x: 0, z: .5, action: "dance", duration: 40, travel: "walk" },
  ];
}
function cityStops(index: number, side: number, lane: number): RouteStop[] {
  const j = (lane - 1.5) * .5;
  const stops: RouteStop[] = [];
  if (index % 3 === 0) stops.push({ x: CITY_SPOTS.wardrobe.x + j, z: CITY_SPOTS.wardrobe.z + .6, action: "change", duration: 6, facing: Math.PI });
  if (side > 0) stops.push(index % 2 ? { x: CITY_SPOTS.food.x - 1, z: CITY_SPOTS.food.z + j, action: "eat", duration: 9, facing: Math.PI / 2 } : { x: CITY_SPOTS.bus.x - 1, z: CITY_SPOTS.bus.z + j, action: "wait", duration: 10 });
  else stops.push(index % 4 === 1 ? { x: CITY_SPOTS.metro.x + 1.2, z: CITY_SPOTS.metro.z + j, action: "wait", duration: 8 } : { x: CITY_SPOTS.shop.x + 1, z: CITY_SPOTS.shop.z + j, action: "shop", duration: 8, facing: -Math.PI / 2 });
  if (index % 5 === 2) stops.push({ x: CITY_SPOTS.train.x + j * 3, z: CITY_SPOTS.train.z + 1, action: "wait", duration: 9, facing: Math.PI });
  return stops;
}

export const STUDIO_OBSTACLES = [
  { x: 0, z: -8, radius: 2.8 }, { x: -5.6, z: -6.3, radius: 1.1 }, { x: 5.6, z: -6.3, radius: 1.1 },
  { x: -9, z: 1, radius: 1.8 }, { x: 9, z: 1, radius: 1.8 },
  { x: 9, z: -4.4, radius: 1.8 },
];
export function steerVisitor(x: number, z: number, tx: number, tz: number, neighbors: ReadonlyArray<{ x: number; z: number }>) {
  const distance = Math.hypot(tx - x, tz - z);
  let dx = (tx - x) / Math.max(distance, .001), dz = (tz - z) / Math.max(distance, .001);
  for (const n of neighbors) {
    const d = Math.hypot(x - n.x, z - n.z);
    if (d > .001 && d < .95) { dx += (x - n.x) / d * (.95 - d) * 3; dz += (z - n.z) / d * (.95 - d) * 3; }
  }
  for (const o of STUDIO_OBSTACLES) {
    const d = Math.hypot(x - o.x, z - o.z);
    if (d < o.radius + 1.2) {
      const strength = (o.radius + 1.2 - d) * 2;
      const nx = (x - o.x) / Math.max(d, .001), nz = (z - o.z) / Math.max(d, .001);
      dx += (nx + nz * .6) * strength; dz += (nz - nx * .6) * strength;
    }
  }
  const length = Math.max(Math.hypot(dx, dz), .001);
  return { dx: dx / length, dz: dz / length, distance };
}