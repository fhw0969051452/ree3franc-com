import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getStudioAudio } from "@/lib/studioAudioBus";
import type { StudioPalette } from "./studioPalette";

type Part = { joint: string; at: [number, number, number]; size: [number, number, number]; shape: "round" | "capsule" | "shoe"; material: "suit" | "skin" | "trim" | "dark" | "accent" | "hair" | "trousers"; feature?: "hair" | "skirt" | "jacket" | "glasses" | "beard" };
const parts: Part[] = [
  { joint: "torso", at: [0, .015, 0], size: [.255, .30, .15], shape: "round", material: "suit" },
  { joint: "hips", at: [0, 0, 0], size: [.23, .14, .16], shape: "round", material: "suit" },
  { joint: "neck", at: [0, .04, 0], size: [.095, .14, .095], shape: "capsule", material: "skin" },
  { joint: "head", at: [0, .14, 0], size: [.17, .23, .17], shape: "round", material: "skin" },
  { joint: "head", at: [0, .27, -.025], size: [.177, .11, .175], shape: "round", material: "hair" },
  { joint: "head", at: [0, .13, .17], size: [.033, .044, .04], shape: "round", material: "skin" },
  { joint: "head", at: [0, .065, .161], size: [.058, .012, .012], shape: "round", material: "dark" },
];
for (const side of [-1, 1]) {
  const s = side < 0 ? "L" : "R";
  parts.push(
    { joint: "head", at: [side * .066, .18, .155], size: [.022, .017, .012], shape: "round", material: "dark" },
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
    { joint: `foot${s}`, at: [0, .045, .09], size: [.20, .12, .35], shape: "shoe", material: "dark" },
    { joint: `foot${s}`, at: [0, -.005, .09], size: [.21, .04, .36], shape: "shoe", material: "suit" },
    { joint: `foot${s}`, at: [0, .085, .13], size: [.13, .018, .12], shape: "shoe", material: "accent" },
  );
  for (let f = 0; f < 4; f++) parts.push({ joint: `hand${s}`, at: [(f - 1.5) * .027, -.18 + Math.abs(f - 1.5) * .009, .012], size: [.011, .072, .013], shape: "capsule", material: "skin" });
}
parts.push(
  { joint: "head", at: [0, .07, -.10], size: [.20, .30, .13], shape: "round", material: "hair", feature: "hair" },
  { joint: "hips", at: [0, -.14, 0], size: [.30, .22, .19], shape: "round", material: "suit", feature: "skirt" },
  { joint: "torso", at: [0, .0, .13], size: [.21, .26, .05], shape: "round", material: "trousers", feature: "jacket" },
  { joint: "head", at: [0, .07, .145], size: [.115, .06, .045], shape: "round", material: "hair", feature: "beard" },
);
for (const side of [-1, 1]) parts.push({ joint: "head", at: [side * .067, .18, .163], size: [.047, .03, .009], shape: "round", material: "trim", feature: "glasses" });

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

export function StudioPeople({ count, audioLinked, palette, variant = 0, animate = true }: { count: number; audioLinked: boolean; palette: StudioPalette; variant?: number; animate?: boolean }) {
  const meshes = useRef<Array<THREE.InstancedMesh | null>>([]);
  const local = useMemo(() => new THREE.Object3D(), []);
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const people = useMemo(() => Array.from({ length: count + 1 }, (_, i) => {
    const rig = makeRig();
    const seed = i + variant * 7;
    const feminine = seed % 3 !== 0;
    const build = .86 + seed % 5 * .075;
    rig.joints.torso.scale.set(feminine ? build * .90 : build, 1, .92 + seed % 3 * .09);
    rig.joints.hips.scale.set(feminine ? 1.10 : .98, 1, 1);
    rig.joints.head.scale.set(.9 + seed % 4 * .06, .94 + seed % 3 * .06, .94 + seed % 2 * .1);
    const side = i % 2 ? -1 : 1;
    const row = Math.floor((i - 1) / 10);
    const lane = (i - 1) % 10;
    rig.root.position.set(i === 0 ? 0 : side * (3.3 + row * .8 + (lane % 3) * .55), 0, i === 0 ? .5 : -3.8 + Math.floor(lane / 3) * 1.65);
    rig.root.scale.set(i === 0 ? 1.45 : .83 + (seed % 5) * .05, i === 0 ? 1.45 : .83 + (seed % 7) * .045, i === 0 ? 1.45 : .83 + (seed % 5) * .05);
    return { ...rig, seed, feminine, outfit: seed % 5, phase: i * 1.17, yaw: i === 0 ? 0 : side * -.6 };
  }), [count, variant]);
  useEffect(() => {
    const colors = [palette.white, palette.cyan, palette.rose, palette.metal, palette.gold, palette.ink];
    meshes.current.forEach((mesh, index) => {
      if (!mesh) return;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      people.forEach((person, i) => {
        const part = parts[index];
        let color = palette.ink;
        if (part.material === "suit") color = colors[person.seed % colors.length];
        if (part.material === "trousers") color = colors[(person.seed + 3) % colors.length];
        if (part.material === "skin") color = [palette.skin, palette.skinLight, palette.skinDeep, palette.skinWarm][person.seed % 4];
        if (part.material === "hair") color = [palette.ink, palette.hairBrown, palette.gold, palette.metal][person.seed % 4];
        if (part.material === "trim") color = palette.metal;
        if (part.material === "accent") color = colors[(person.seed + 1) % colors.length];
        mesh.setColorAt(i, new THREE.Color(color));
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [palette, people]);
  useFrame(({ clock }, rawDelta) => {
    if (!animate && meshes.current[0]?.userData.initialized) return;
    const dt = Math.min(rawDelta, .05);
    const audio = getStudioAudio();
    const dance = audioLinked && animate;
    const speed = /rock|metal|dubstep|electro/i.test(audio.genre) ? 5.6 : /jazz|class|ambiance/i.test(audio.genre) ? 2.6 : 4;
    const energy = dance ? (audio.playing ? .35 + audio.energy * .65 : .35) : .06;
    people.forEach((person, i) => {
      const j = person.joints;
      const t = clock.elapsedTime * speed + person.phase;
      const phrase = Math.floor(clock.elapsedTime / 6 + i * .3) % 4;
      const beat = Math.sin(t);
      // Genre-specific choreography: rock jumps/headbang, electro pumps, hip-hop bounce, soft sway.
      const style = !dance ? 0 : /rock|metal|punk/i.test(audio.genre) ? 1 : /electro|dubstep|house|techno|edm/i.test(audio.genre) ? 2 : /hip|rap|funk|urban/i.test(audio.genre) ? 3 : /jazz|class|ambiance|lofi|chill/i.test(audio.genre) ? 4 : 0;
      const jump = style === 1 ? Math.max(0, beat) * energy * .22 : style === 3 ? -Math.abs(beat) * energy * .08 : 0;
      j.hips.position.y = .99 - Math.abs(beat) * energy * .06 + jump;
      j.hips.rotation.y = Math.sin(t * (style === 4 ? .3 : .5)) * energy * (style === 4 ? .45 : .25);
      j.torso.rotation.z = THREE.MathUtils.damp(j.torso.rotation.z, beat * energy * (style === 4 ? .2 : .1), 7, dt);
      j.head.rotation.y = Math.sin(t * .25) * .2;
      j.head.rotation.x = dance ? beat * (style === 1 ? .3 : style === 3 ? .15 : .06) : Math.sin(clock.elapsedTime) * .02;
      person.root.rotation.y = person.yaw + Math.sin(t * .25) * energy * (style === 2 ? .5 : .18);
      for (const side of [-1, 1]) {
        const s = side < 0 ? "L" : "R";
        const wave = Math.sin(t + side * 1.4);
        const raised = dance && (phrase === 1 || (style === 2 && Math.sin(t * .5) > 0));
        j[`arm${s}`].rotation.z = side * (raised ? 1.7 + wave * .25 : .12 + energy * (.25 + wave * .3));
        j[`arm${s}`].rotation.x = THREE.MathUtils.damp(j[`arm${s}`].rotation.x, dance ? -.25 + wave * energy * .6 : -.08, 8, dt);
        j[`elbow${s}`].rotation.x = dance ? -.5 - (.5 + Math.sin(t + side)) * energy * .65 : -.14;
        j[`hand${s}`].rotation.z = wave * energy * .2;
        j[`leg${s}`].rotation.x = dance ? wave * energy * .13 : 0;
        j[`knee${s}`].rotation.x = dance ? Math.max(0, -wave) * energy * .25 : .025;
        j[`foot${s}`].rotation.x = -j[`leg${s}`].rotation.x - j[`knee${s}`].rotation.x;
      }
      person.root.updateMatrixWorld(true);
      parts.forEach((part, p) => {
        const mesh = meshes.current[p];
        if (!mesh) return;
        local.position.set(...part.at); local.scale.set(...part.size); local.rotation.set(0, 0, 0);
        const visible = !part.feature || (part.feature === "hair" && person.feminine && person.seed % 2 === 0) || (part.feature === "skirt" && person.feminine && person.outfit === 2) || (part.feature === "jacket" && person.outfit === 1) || (part.feature === "glasses" && person.seed % 4 === 0) || (part.feature === "beard" && !person.feminine && person.seed % 2 === 0);
        if (!visible) local.scale.setScalar(0);
        if (part.joint.startsWith("elbow") && person.outfit === 3 && part.material === "suit") local.scale.y *= .6;
        if (part.joint === "head" && part.material === "skin" && part.at[2] > .16) local.scale.z *= .8 + person.seed % 4 * .16;
        local.updateMatrix();
        matrix.multiplyMatrices(j[part.joint].matrixWorld, local.matrix);
        mesh.setMatrixAt(i, matrix);
      });
    });
    meshes.current.forEach(mesh => { if (mesh) { mesh.instanceMatrix.needsUpdate = true; mesh.userData.initialized = true; } });
  });
  
  return <group>{parts.map((part, index) => <instancedMesh key={index} ref={mesh => { meshes.current[index] = mesh; }} args={[undefined, undefined, people.length]} frustumCulled={false} castShadow={index < 8}>
    {part.shape === "round" ? <sphereGeometry args={[1, 12, 8]} /> : part.shape === "capsule" ? <capsuleGeometry args={[.5, .5, 3, 8]} /> : <boxGeometry args={[1, 1, 1]} />}
    <meshStandardMaterial color={palette.white} roughness={part.material === "skin" ? .7 : .38} metalness={part.material === "trim" ? .7 : .08}  />
  </instancedMesh>)}</group>;
}