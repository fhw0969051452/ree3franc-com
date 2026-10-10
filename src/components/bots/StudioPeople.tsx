import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getStudioAudio } from "@/lib/studioAudioBus";
import type { StudioPalette } from "./studioPalette";
import { actionPose, blendPose, dancePose, neutralPose, solveLeg, steerVisitor, visitorRoute, type HumanAction } from "./studioMotion";

type Part = { joint: string; at: [number, number, number]; size: [number, number, number]; shape: "round" | "capsule" | "shoe"; material: "suit" | "skin" | "trim" | "dark" | "accent" | "hair" | "trousers"; feature?: "hair" | "skirt" | "jacket" | "glasses" | "beard" | "cup" | "phone" };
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
    const route = visitorRoute(i);
    if (living && i > 0) {
      const first = route[i % route.length];
      rig.root.position.set(first.x, 0, first.z);
    }
    // Reserved seats: approach, sit down, rest and stand up without competing for one anchor.
    const seated = living && i > 0 && i % 9 === 0;
    if (seated) {
      const seat = { x: side * 6.5 + (i % 3 - 1) * .55, z: -3, action: "sit" as const, duration: 12, facing: 0 };
      route.unshift(seat);
      rig.root.position.set(seat.x, 0, seat.z);
    }
    return { ...rig, seed, feminine, outfit: seed % 5, phase: i * 1.17, yaw: i === 0 ? 0 : side * -.6, route, stop: seated ? 0 : i % route.length, hold: seated ? 12 : i % 7, actionTime: 0, action: (seated ? "sit" : "idle") as HumanAction, pose: neutralPose(), vx: 0, vz: 0, gait: i * .6 };
  }), [count, variant, living]);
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
      if (living && i > 0) {
        {
          const target = person.route[person.stop];
          const steering = steerVisitor(person.root.position.x, person.root.position.z, target.x, target.z, positions.filter((_, n) => n !== i));
          if (steering.distance < .24 || person.hold > 0) {
            if (person.hold <= 0) person.hold = target.duration;
            person.hold -= dt;
            action = target.action;
            person.vx *= Math.exp(-8 * dt); person.vz *= Math.exp(-8 * dt);
            const facing = target.facing ?? (Math.atan2(-person.root.position.x, 2 - person.root.position.z));
            const angle = Math.atan2(Math.sin(facing - person.root.rotation.y), Math.cos(facing - person.root.rotation.y));
            person.root.rotation.y += angle * (1 - Math.exp(-4 * dt));
            if (person.hold <= 0) person.stop = (person.stop + 1) % person.route.length;
          } else {
            action = person.seed % 5 === 0 ? "run" : "walk";
            const speed = action === "run" ? 1.8 : .9;
            person.vx = THREE.MathUtils.damp(person.vx, steering.dx * speed, 4, dt);
            person.vz = THREE.MathUtils.damp(person.vz, steering.dz * speed, 4, dt);
            person.root.position.x += person.vx * dt;
            person.root.position.z += person.vz * dt;
            const facing = Math.atan2(person.vx, person.vz);
            const angle = Math.atan2(Math.sin(facing - person.root.rotation.y), Math.cos(facing - person.root.rotation.y));
            person.root.rotation.y += Math.max(-dt * 2.8, Math.min(dt * 2.8, angle));
            person.gait += dt * Math.hypot(person.vx, person.vz);
          }
        }
      } else if (i > 0) action = dance ? "dance" : "idle";
      if (person.action !== action) person.actionTime = 0;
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
      if (i === 0 || !living) {
        person.root.position.x = p.offsetX;
        person.root.position.z = (i === 0 ? .5 : -3.8 + Math.floor(((i - 1) % 10) / 3) * 1.65) + p.offsetZ;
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
        const visible = !part.feature || (part.feature === "cup" && person.action === "drink") || (part.feature === "phone" && person.action === "phone") || (part.feature === "hair" && person.feminine && person.seed % 2 === 0) || (part.feature === "skirt" && person.feminine && person.outfit === 2) || (part.feature === "jacket" && person.outfit === 1) || (part.feature === "glasses" && person.seed % 4 === 0) || (part.feature === "beard" && !person.feminine && person.seed % 2 === 0);
        if (!visible) local.scale.setScalar(0);
        if (part.joint.startsWith("elbow") && person.outfit === 3 && part.material === "suit") local.scale.y *= .6;
        if (part.joint === "head" && part.material === "skin" && part.at[2] > .16) local.scale.z *= .8 + person.seed % 4 * .16;
        local.updateMatrix();
        matrix.multiplyMatrices(j[part.joint].matrixWorld, local.matrix);
        mesh.setMatrixAt(i, matrix);
      });
    });
    meshes.current.forEach(mesh => { if (mesh) { mesh.instanceMatrix.needsUpdate = true; mesh.userData.initialized = true; } });
    if (living && elapsed.current - diagnostics.current > 1) {
      diagnostics.current = elapsed.current;
      gl.domElement.dataset.studioActions = Array.from(new Set(people.map(p => p.action))).join(",");
      gl.domElement.dataset.studioTime = elapsed.current.toFixed(1);
      gl.domElement.dataset.studioVisitor = people[1]?.root.position.toArray().map(v => v.toFixed(2)).join(",");
      gl.domElement.dataset.studioMusic = audio.playing ? audio.genre : "paused";
    }
  });
  
  return <group>{parts.map((part, index) => <instancedMesh key={index} ref={mesh => { meshes.current[index] = mesh; }} args={[undefined, undefined, people.length]} frustumCulled={false} castShadow={index < 8}>
    {part.shape === "round" ? <sphereGeometry args={[1, 12, 8]} /> : part.shape === "capsule" ? <capsuleGeometry args={[.5, .5, 3, 8]} /> : <boxGeometry args={[1, 1, 1]} />}
    <meshStandardMaterial color={palette.white} roughness={part.material === "skin" ? .7 : .38} metalness={part.material === "trim" ? .7 : .08}  />
  </instancedMesh>)}</group>;
}