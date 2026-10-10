/** Metres, Y-up. Pose curves are authored locally; no generated animation requests. */
export type HumanAction = "walk" | "run" | "idle" | "dance" | "drink" | "phone" | "crouch" | "sit" | "clap";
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

/** Twelve composed 15-second phrases, including holds and a closing bow. */
export function dancePose(seconds: number, genre = "", energy = .65): HumanPose {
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
  const gait = Math.sin(time * (action === "run" ? 10 : 6));
  if (action === "walk" || action === "run") {
    const run = action === "run";
    const stride = (run ? .36 : .24) * Math.min(speed, 1);
    p.hips = .96 - Math.abs(gait) * .035;
    p.lean = run ? .2 : .04;
    p.footLZ = gait * stride; p.footRZ = -gait * stride;
    p.liftL = Math.max(0, gait) * (run ? .23 : .12); p.liftR = Math.max(0, -gait) * (run ? .23 : .12);
    p.armL = -gait * (run ? .8 : .35); p.armR = gait * (run ? .8 : .35);
    p.elbowL = p.elbowR = run ? -1.25 : -.25;
    p.twist = -gait * .08;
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
  } else { p.head = Math.sin(time * .5) * .035; p.lean = Math.sin(time * .8) * .008; }
  return p;
}

export type RouteStop = { x: number; z: number; action: HumanAction; duration: number; facing?: number };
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
  ];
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