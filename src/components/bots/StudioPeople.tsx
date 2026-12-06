import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getStudioAudio } from "@/lib/studioAudioBus";
import type { StudioPalette } from "./studioPalette";
import { actionPose, BENCH_SPOTS, blendPose, dancePose, leaderRoute, neutralPose, solveLeg, steerVisitor, visitorRoute, type HumanAction } from "./studioMotion";

type Part = { joint: string; at: [number, number, number]; size: [number, number, number]; shape: "round" | "capsule" | "shoe"; material: "suit" | "skin" | "trim" | "dark" | "accent" | "hair" | "trousers"; feature?: "hair" | "skirt" | "jacket" | "glasses" | "beard" | "cup" | "phone" | "mouth" | "brow" | "cap" | "backpack" | "shopbag" | "handbag" | "parcel" | "shades" | "food" | "litter" };
const parts: Part[] = [
  { joint: "torso", at: [0, .015, 0], size: [.255, .30, .15], shape: "round", material: "suit" },
  { joint: "hips", at: [0, 0, 0], size: [.23, .14, .16], shape: "round", material: "suit" },
  { joint: "neck", at: [0, .04, 0], size: [.095, .14, .095], shape: "capsule", material: "skin" },
  { joint: "head", at: [0, .14, 0], size: [.17, .23, .17], shape: "round", material: "skin" },
  { joint: "head", at: [0, .27, -.025], size: [.177, .11, .175], shape: "round", material: "hair" },
  { joint: "head", at: [0, .13, .17], size: [.033, .044, .04], shape: "round", material: "skin" },
  { joint: "head", at: [0, .065, .161], size: [.058, .012, .012], shape: "round", material: "dark", feature: "mouth" },
];
for (const side of [-1, 1]) {
  const s = side < 0 ? "L" : "R";
  parts.push(
    { joint: "head", at: [side * .066, .18, .155], size: [.022, .017, .012], shape: "round", material: "dark" },
    { joint: "head", at: [side * .066, .215, .158], size: [.034, .007, .008], shape: "round", material: "hair", feature: "brow" },
    { joint: `foot${s}`, at: [0, .025, .22], size: [.145, .072, .17], shape: "round", material: "dark" },
    { joint: `foot${s}`, at: [0, .055, -.055], size: [.13, .09, .075], shape: "round", material: "dark" },
    { joint: `foot${s}`, at: [0, .135, .005], size: [.115, .17, .115], shape: "capsule", material: "dark" },
    { joint: `foot${s}`, at: [0, .11, .17], size: [.085, .01, .09], shape: "shoe", material: "trim" },
    { joint: "head", at: [side * .175, .13, 0], size: [.025, .047, .036], shape: "round", material: "skin" },
    { joint: `arm${s}`, at: [0, -.025, 0], size: [.135, .13, .14], shape: "round", material: "suit" },
    { joint: `arm${s}`, at: [0, -.19, 0], size: [.17, .25, .17], shape: "capsule", material: "suit" },
    { joint: `elbow${s}`, at: [0, 0, 0], size: [.082, .082, .082], shape: "round", material: "trim" },
    { joint: `elbow${s}`, at: [0, -.16, 0], size: [.14, .22, .14], shape: "capsule", material: "suit" },
    { joint: `hand${s}`, at: [0, -.075, 0], size: [.066, .09, .04], shape: "round", material: "skin" },
    { joint: `hand${s}`, at: [side * .065, -.065, .005], size: [.017, .075, .017], shape: "capsule", material: "skin" },
    { joint: `leg${s}`, at: [0, -.21, 0], size: [.22, .30, .23], shape: "capsule", material: "trousers" },
    { joint: `knee${s}`, at: [0, 0, .008], size: [.105, .105, .10], shape: "round", material: "trim" },
    { joint: `knee${s}`, at: [0, -.20, 0], size: [.17, .28, .18], shape: "capsule", material: "trousers" },
    { joint: `foot${s}`, at: [0, .045, .09], size: [.155, .085, .28], shape: "round", material: "dark" },
    { joint: `foot${s}`, at: [0, -.005, .09], size: [.17, .024, .30], shape: "shoe", material: "suit" },
    { joint: `foot${s}`, at: [0, .085, .13], size: [.105, .012, .10], shape: "shoe", material: "accent" },
  );
  for (let f = 0; f < 4; f++) parts.push({ joint: `hand${s}`, at: [(f - 1.5) * .027, -.18 + Math.abs(f - 1.5) * .009, .012], size: [.011, .072, .013], shape: "capsule", material: "skin" });
}
parts.push(
  { joint: "head", at: [0, .07, -.10], size: [.20, .30, .13], shape: "round", material: "hair", feature: "hair" },
  { joint: "hips", at: [0, -.14, 0], size: [.30, .22, .19], shape: "round", material: "suit", feature: "skirt" },
  { joint: "torso", at: [0, .0, .13], size: [.21, .26, .05], shape: "round", material: "trousers", feature: "jacket" },
  { joint: "head", at: [0, .07, .145], size: [.115, .06, .045], shape: "round", material: "hair", feature: "beard" },
);
for (const side of [-1, 1]) parts.push(
  { joint: "head", at: [side * .067, .18, .163], size: [.047, .03, .009], shape: "round", material: "trim", feature: "glasses" },
  { joint: "head", at: [side * .068, .18, .168], size: [.058, .038, .01], shape: "round", material: "dark", feature: "shades" },
);
parts.push(
  { joint: "head", at: [0, .29, 0], size: [.19, .075, .19], shape: "round", material: "accent", feature: "cap" },
  { joint: "head", at: [0, .265, .15], size: [.15, .012, .13], shape: "shoe", material: "accent", feature: "cap" },
  { joint: "torso", at: [0, .02, -.15], size: [.22, .3, .11], shape: "round", material: "accent", feature: "backpack" },
  { joint: "handL", at: [0, -.24, 0], size: [.2, .2, .07], shape: "shoe", material: "trousers", feature: "shopbag" },
  { joint: "handL", at: [0, -.13, 0], size: [.11, .09, .01], shape: "shoe", material: "trim", feature: "shopbag" },
  { joint: "elbowL", at: [.05, -.16, .02], size: [.16, .12, .07], shape: "round", material: "accent", feature: "handbag" },
  { joint: "torso", at: [0, -.12, .26], size: [.3, .2, .24], shape: "shoe", material: "trim", feature: "parcel" },
  { joint: "handR", at: [0, -.12, .05], size: [.1, .07, .08], shape: "round", material: "accent", feature: "food" },
  { joint: "handR", at: [0, -.17, .04], size: [.055, .035, .045], shape: "shoe", material: "trim", feature: "litter" },
);

parts.push(
  { joint: "handR", at: [0, -.13, .035], size: [.09, .13, .09], shape: "capsule", material: "accent", feature: "cup" },
  { joint: "handR", at: [0, -.115, .065], size: [.08, .15, .018], shape: "shoe", material: "dark", feature: "phone" },
  { joint: "handR", at: [0, -.115, .077], size: [.067, .125, .005], shape: "shoe", material: "accent", feature: "phone" },
);

function makeRig() {
  const root = new THREE.Object3D();
  const joints: Record<string, THREE.Object3D> = {};
  function add(name: string, parent: THREE.Object3D, x: number, y: number, z = 0) {
    const j = new THREE.Object3D(); j.position.set(x, y, z); parent.add(j); joints[name] = j; return j;
  }
  const hips = add("hips", root, 0, .99);
  const torso = add("torso", hips, 0, .34);
  const neck = add("neck", torso, 0, .29);
  add("head", neck, 0, .13);
  for (const side of [-1, 1]) {
    const s = side < 0 ? "L" : "R";
    const arm = add(`arm${s}`, torso, side * .27, .20);
    const elbow = add(`elbow${s}`, arm, 0, -.37);
    add(`hand${s}`, elbow, 0, -.31);
    const leg = add(`leg${s}`, hips, side * .115, -.10);
    const knee = add(`knee${s}`, leg, 0, -.42);
    add(`foot${s}`, knee, 0, -.42);
  }
  return { root, joints };
}

export function StudioPeople({ count, audioLinked, palette, variant = 0, animate = true, living = false }: { count: number; audioLinked: boolean; palette: StudioPalette; variant?: number; animate?: boolean; living?: boolean }) {
  const meshes = useRef<Array<THREE.InstancedMesh | null>>([]);
  const elapsed = useRef(0);
  const musicTime = useRef(0);
  const diagnostics = useRef(0);
  const bikeRef = useRef<THREE.Group>(null);
  const local = useMemo(() => new THREE.Object3D(), []);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const people = useMemo(() => Array.from({ length: count + 1 }, (_, i) => {
    const rig = makeRig();
    const seed = i + variant * 7;
    const feminine = seed % 3 !== 0;
    // Morphologies: average, tall & slim, short & heavy, tall & broad, short & slim.
    const morph = i === 0 ? [1, 1] : [[1, 1], [1.13, .84], [.86, 1.32], [1.1, 1.18], [.88, .86]][seed % 5];
    const build = (.86 + seed % 5 * .075) * morph[1];
    rig.joints.torso.scale.set(feminine ? build * .90 : build, 1, .92 + seed % 3 * .09);
    rig.joints.hips.scale.set(feminine ? 1.10 : .98, 1, 1);
    rig.joints.head.scale.set(.9 + seed % 4 * .06, .94 + seed % 3 * .06, .94 + seed % 2 * .1);
    const side = i % 2 ? -1 : 1;
    const row = Math.floor((i - 1) / 10);
    const lane = (i - 1) % 10;
    rig.root.position.set(i === 0 ? 0 : side * (3.3 + row * .8 + (lane % 3) * .55), 0, i === 0 ? .5 : -3.8 + Math.floor(lane / 3) * 1.65);
    const base = i === 0 ? 1.45 : .9 + (seed % 7) * .02;
    rig.root.scale.set(base * (i === 0 ? 1 : .94 + (morph[1] - 1) * .35), base * morph[0], base * (i === 0 ? 1 : .94 + (morph[1] - 1) * .4));
    const route = living && i === 0 ? leaderRoute() : visitorRoute(i);
    if (living && i > 0) {
      const first = route[i % route.length];
      rig.root.position.set(first.x, 0, first.z);
    }
    // Reserved seats use the exact bench anchors and face away from the backrest.
    const seated = living && i > 0 && i % 9 === 0;
    if (seated) {
      const bench = BENCH_SPOTS[Math.floor(i / 9) % BENCH_SPOTS.length];
      const seat = { x: bench.x + (i % 3 - 1) * .55, z: bench.z - .04, action: "sit" as const, duration: 12, facing: bench.facing };
      route.unshift(seat);
      rig.root.position.set(seat.x, 0, seat.z);
    }
    return { ...rig, seed, feminine, outfit: seed % 5, cycle: 0, mood: seed % 3, phase: i * 1.17, yaw: i === 0 ? 0 : side * -.6, route, stop: living && i === 0 ? 0 : seated ? 0 : i % route.length, hold: living && i === 0 ? 32 : seated ? 12 : i % 7, actionTime: 0, action: (living && i === 0 ? "dance" : seated ? "sit" : "idle") as HumanAction, pose: neutralPose(), vx: 0, vz: 0, gait: i * .6 };
  }), [count, variant, living]);
  const paint = (only?: number) => {
    const colors = [palette.white, palette.cyan, palette.rose, palette.metal, palette.gold, palette.ink, palette.mint, palette.hairBrown];
    meshes.current.forEach((mesh, index) => {
      if (!mesh) return;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      people.forEach((person, i) => {
        if (only !== undefined && only !== i) return;
        const part = parts[index];
        const look = person.seed + person.outfit * 3;
        let color = palette.ink;
        // The central dancer keeps the luminous white signature in every outfit.
        if (part.material === "suit") color = i === 0 && person.outfit % 2 === 0 ? palette.white : colors[look % colors.length];
        if (part.material === "trousers") color = i === 0 ? [palette.white, palette.ink, palette.metal][person.outfit % 3] : colors[(look + 3) % colors.length];
        if (part.material === "dark" && part.shape !== "round") color = [palette.ink, palette.white, palette.rose, palette.gold][look % 4];
        if (part.material === "skin") color = [palette.skin, palette.skinLight, palette.skinDeep, palette.skinWarm][person.seed % 4];
        if (part.material === "hair") color = [palette.ink, palette.hairBrown, palette.gold, palette.metal][person.seed % 4];
        if (part.material === "trim") color = palette.metal;
        if (part.material === "accent") color = colors[(look + 1) % colors.length];
        mesh.setColorAt(i, new THREE.Color(color));
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  };
  const paintRef = useRef(paint); paintRef.current = paint;
  useEffect(() => { paint(); }, [palette, people]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(({ gl }, rawDelta) => {
    if (!animate && meshes.current[0]?.userData.initialized) return;
    const dt = animate ? Math.min(rawDelta, .05) : 0;
    elapsed.current += dt;
    const audio = getStudioAudio();
    // One persistent choreography clock; genre changes blend poses rather than restart the dance.
    if (audioLinked && animate) musicTime.current += dt;
    const dance = audioLinked && animate;
    const positions = people.map(person => ({ x: person.root.position.x, z: person.root.position.z }));
    people.forEach((person, i) => {
      const j = person.joints;
      let action: HumanAction = i === 0 && dance ? "dance" : "idle";
      if (living) {
        const target = person.route[person.stop];
        const steering = steerVisitor(person.root.position.x, person.root.position.z, target.x, target.z, positions.filter((_, n) => n !== i));
        if (steering.distance < .24 || person.hold > 0) {
          if (person.hold <= 0) person.hold = target.duration;
          person.hold -= dt;
          action = target.action === "dance" ? (dance ? "dance" : "idle") : target.action;
          person.vx *= Math.exp(-8 * dt); person.vz *= Math.exp(-8 * dt);
          const facing = target.facing ?? (Math.atan2(-person.root.position.x, 2 - person.root.position.z));
          const angle = Math.atan2(Math.sin(facing - person.root.rotation.y), Math.cos(facing - person.root.rotation.y));
          person.root.rotation.y += angle * (1 - Math.exp(-4 * dt));
          if (person.hold <= 0) person.stop = (person.stop + 1) % person.route.length;
        } else {
          action = target.travel ?? (i === 0 ? "walk" : person.seed % 5 === 0 ? "run" : "walk");
          const speed = action === "cycle" ? 2.25 : action === "run" ? 1.9 : .9;
          person.vx = THREE.MathUtils.damp(person.vx, steering.dx * speed, 4, dt);
          person.vz = THREE.MathUtils.damp(person.vz, steering.dz * speed, 4, dt);
          person.root.position.x += person.vx * dt;
          person.root.position.z += person.vz * dt;
          const facing = Math.atan2(person.vx, person.vz);
          const angle = Math.atan2(Math.sin(facing - person.root.rotation.y), Math.cos(facing - person.root.rotation.y));
          person.root.rotation.y += Math.max(-dt * 2.8, Math.min(dt * 2.8, angle));
          person.gait += dt * Math.hypot(person.vx, person.vz);
        }
      } else if (i > 0) action = dance ? "dance" : "idle";
      if (person.action !== action) {
        if (person.action === "change") { person.outfit = (person.outfit + 1) % 6; paintRef.current(i); }
        person.actionTime = 0;
      }
      person.action = action;
      person.actionTime += dt;
      const speed = Math.hypot(person.vx, person.vz);
      const targetPose = action === "dance"
        ? dancePose(musicTime.current + (i === 0 ? 0 : person.phase * 3), audio.genre, audio.playing ? .45 + audio.energy * .55 : .6)
        : actionPose(action, action === "walk" || action === "run" ? person.gait : action === "drink" ? person.actionTime % 7 : person.actionTime, speed);
      if (action === "sit") targetPose.hips = .61 / person.root.scale.y;
      person.pose = blendPose(person.pose, targetPose, 1 - Math.exp(-10 * (dt || .05)));
      const p = person.pose;
      j.hips.position.y = p.hips;
      j.hips.rotation.set(0, p.twist * .35, 0);
      j.torso.rotation.set(p.lean, p.twist, action === "dance" ? p.offsetX * .1 : 0);
      j.head.rotation.set(p.head, action === "phone" ? -.12 : Math.sin(elapsed.current * .5 + person.phase) * .12, 0);
      if ((i === 0 && action === "dance") || !living) {
        const homeZ = (i === 0 ? .5 : -3.8 + Math.floor(((i - 1) % 10) / 3) * 1.65) + p.offsetZ;
        person.root.position.x = i === 0 ? THREE.MathUtils.damp(person.root.position.x, p.offsetX, 6, dt || .05) : p.offsetX;
        person.root.position.z = i === 0 ? THREE.MathUtils.damp(person.root.position.z, homeZ, 6, dt || .05) : homeZ;
        if (i > 0) person.root.position.x += (i % 2 ? -1 : 1) * (3.3 + Math.floor((i - 1) / 10) * .8 + ((i - 1) % 3) * .55);
        person.root.rotation.y = person.yaw + p.yaw;
      }
      for (const side of [-1, 1]) {
        const sideName = side < 0 ? "L" : "R";
        j[`arm${sideName}`].rotation.set(side < 0 ? p.armL : p.armR, 0, side < 0 ? p.spreadL : p.spreadR);
        j[`elbow${sideName}`].rotation.set(side < 0 ? p.elbowL : p.elbowR, 0, 0);
        j[`hand${sideName}`].rotation.set(0, p.wrist, side * p.wrist);
        const leg = solveLeg(p.hips, side < 0 ? p.footLZ : p.footRZ, side < 0 ? p.liftL : p.liftR);
        const spread = (side < 0 ? p.footLX + .115 : p.footRX - .115);
        j[`leg${sideName}`].rotation.set(leg.hip, 0, -spread);
        j[`knee${sideName}`].rotation.set(leg.knee, 0, 0);
        j[`foot${sideName}`].rotation.set(leg.foot, 0, spread);
      }
      person.root.updateMatrixWorld(true);
      parts.forEach((part, p) => {
        const mesh = meshes.current[p];
        if (!mesh) return;
        local.position.set(...part.at); local.scale.set(...part.size); local.rotation.set(0, 0, 0);
        const look = person.seed + person.outfit * 7;
        const act = person.action;
        const carrying = act === "walk" || act === "idle" || act === "wait" || act === "shop";
        const visible = !part.feature || part.feature === "mouth" || part.feature === "brow"
          || (part.feature === "cap" && look % 4 === 1) || (part.feature === "backpack" && look % 3 === 0 && act !== "sit")
          || (part.feature === "shopbag" && !person.feminine && look % 5 === 2 && carrying) || (part.feature === "handbag" && person.feminine && look % 3 !== 0 && act !== "change")
          || (part.feature === "parcel" && i > 0 && person.seed % 11 === 4 && (act === "walk" || act === "run")) || (part.feature === "shades" && look % 6 === 3)
          || (part.feature === "food" && act === "eat") || (part.feature === "cup" && person.action === "drink") || (part.feature === "phone" && person.action === "phone") || (part.feature === "litter" && i === 0 && act === "dispose" && person.actionTime < 2.2) || (part.feature === "hair" && person.feminine && person.seed % 2 === 0) || (part.feature === "skirt" && person.feminine && person.outfit === 2) || (part.feature === "jacket" && person.outfit === 1) || (part.feature === "glasses" && person.seed % 4 === 0) || (part.feature === "beard" && !person.feminine && person.seed % 2 === 0);
        if (!visible) local.scale.setScalar(0);
        if (part.feature === "mouth") { // expressions: big smile dancing, open mouth eating or running, calm otherwise
          if (act === "dance" || act === "clap") local.scale.set(.075, .022 + Math.abs(Math.sin(elapsed.current * 2 + person.phase)) * .012, .014);
          else if (act === "eat" || act === "run") local.scale.set(.04, .03, .014);
          else if (person.mood === 2) local.scale.set(.05, .009, .012);
        }
        if (part.feature === "brow") {
          const raise = act === "dance" ? .012 * Math.sin(elapsed.current * 3 + person.phase) + .008 : act === "wait" ? -.006 : 0;
          local.position.y += raise; local.rotation.z = (part.at[0] < 0 ? 1 : -1) * (person.mood === 1 ? .25 : act === "dance" ? -.15 : 0);
        }
        if (part.joint.startsWith("elbow") && person.outfit === 3 && part.material === "suit") local.scale.y *= .6;
        if (part.joint === "head" && part.material === "skin" && part.at[2] > .16) local.scale.z *= .8 + person.seed % 4 * .16;
        local.updateMatrix();
        matrix.multiplyMatrices(j[part.joint].matrixWorld, local.matrix);
        mesh.setMatrixAt(i, matrix);
      });
    });
    const leader = people[0];
    if (bikeRef.current && leader) {
      bikeRef.current.visible = living && leader.action === "cycle";
      bikeRef.current.position.copy(leader.root.position);
      bikeRef.current.rotation.y = leader.root.rotation.y;
      bikeRef.current.scale.copy(leader.root.scale);
    }
    meshes.current.forEach(mesh => { if (mesh) { mesh.instanceMatrix.needsUpdate = true; mesh.userData.initialized = true; } });
    if (living && elapsed.current - diagnostics.current > 1) {
      diagnostics.current = elapsed.current;
      gl.domElement.dataset.studioActions = Array.from(new Set(people.map(p => p.action))).join(",");
      gl.domElement.dataset.studioTime = elapsed.current.toFixed(1);
      gl.domElement.dataset.studioVisitor = people[1]?.root.position.toArray().map(v => v.toFixed(2)).join(",");
      gl.domElement.dataset.studioLeader = `${people[0]?.action}:${people[0]?.root.position.x.toFixed(2)},${people[0]?.root.position.z.toFixed(2)}`;
      gl.domElement.dataset.studioMusic = audio.playing ? audio.genre : "paused";
    }
  });
  
  return <group>
    {parts.map((part, index) => <instancedMesh key={index} ref={mesh => { meshes.current[index] = mesh; }} args={[undefined, undefined, people.length]} frustumCulled={false} castShadow={index < 8}>
      {part.shape === "round" ? <sphereGeometry args={[1, 12, 8]} /> : part.shape === "capsule" ? <capsuleGeometry args={[.5, .5, 3, 8]} /> : <boxGeometry args={[1, 1, 1]} />}
      <meshStandardMaterial color={palette.white} roughness={part.material === "skin" ? .7 : .38} metalness={part.material === "trim" ? .7 : .08} />
    </instancedMesh>)}
    <group ref={bikeRef} visible={false}>
      {[-.58, .58].map(z => <mesh key={z} position={[0, .38, z]} rotation-y={Math.PI / 2}><torusGeometry args={[.38, .035, 8, 28]} /><meshStandardMaterial color={palette.ink} metalness={.5} roughness={.4} /></mesh>)}
      <mesh position={[0, .48, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[.035, .035, 1.05, 10]} /><meshStandardMaterial color={palette.rose} metalness={.65} roughness={.25} /></mesh>
      <mesh position={[0, .67, -.2]} rotation-x={-.24}><cylinderGeometry args={[.035, .035, .48, 10]} /><meshStandardMaterial color={palette.metal} metalness={.8} /></mesh>
      <mesh position={[0, .76, .43]} rotation-x={.25}><cylinderGeometry args={[.035, .035, .68, 10]} /><meshStandardMaterial color={palette.metal} metalness={.8} /></mesh>
      <mesh position={[0, .93, -.23]}><boxGeometry args={[.28, .07, .34]} /><meshStandardMaterial color={palette.ink} roughness={.65} /></mesh>
      <mesh position={[0, 1.08, .51]} rotation-z={Math.PI / 2}><cylinderGeometry args={[.025, .025, .55, 10]} /><meshStandardMaterial color={palette.metal} metalness={.8} /></mesh>
      <mesh position={[0, .46, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[.025, .025, .45, 10]} /><meshStandardMaterial color={palette.gold} metalness={.6} /></mesh>
    </group>
  </group>;
}