import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { StudioPalette } from "./studioPalette";
import { getStudioAudio } from "@/lib/studioAudioBus";

type Piece = { p: [number, number, number]; s: [number, number, number]; r?: [number, number, number]; color: string; shape?: "box" | "cylinder" | "sphere" | "cone" | "ring" };
function Kit({ pieces }: { pieces: Piece[] }) {
  return <group>{(["box", "cylinder", "sphere", "cone", "ring"] as const).map(shape => <Batch key={shape} shape={shape} pieces={pieces.filter(p => (p.shape ?? "box") === shape)} />)}</group>;
}
function Batch({ pieces, shape }: { pieces: Piece[]; shape: string }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    pieces.forEach((piece, i) => {
      dummy.position.set(...piece.p); dummy.scale.set(...piece.s); dummy.rotation.set(...(piece.r ?? [0, 0, 0])); dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, new THREE.Color(piece.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [pieces]);
  if (!pieces.length) return null;
  return <instancedMesh ref={ref} args={[undefined, undefined, pieces.length]} receiveShadow>
    {shape === "cylinder" ? <cylinderGeometry args={[.5, .5, 1, 12]} /> : shape === "cone" ? <coneGeometry args={[.5, 1, 12]} /> : shape === "sphere" ? <sphereGeometry args={[.5, 12, 8]} /> : shape === "ring" ? <torusGeometry args={[.5, .035, 6, 24]} /> : <boxGeometry args={[1, 1, 1]} />}
    <meshStandardMaterial roughness={.45} metalness={.18} />
  </instancedMesh>;
}

function WaterJets({ count, position, palette, animate, intensity }: { count: number; position: [number, number, number]; palette: StudioPalette; animate: boolean; intensity: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const time = useRef(0);
  useFrame((_, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    if (animate) time.current += Math.min(delta, .05);
    const audio = getStudioAudio();
    for (let i = 0; i < count; i++) {
      const angle = i / count * Math.PI * 2;
      const h = .8 + (.5 + .5 * Math.sin(time.current * 1.8 + i)) * intensity / 65 + (audio.playing ? audio.energy * .5 : 0);
      dummy.position.set(Math.cos(angle) * 1.15, h / 2, Math.sin(angle) * 1.15);
      dummy.scale.set(.045, h, .045); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <group position={position}>
    <mesh position-y={-.06}><cylinderGeometry args={[1.65, 1.8, .25, 32]} /><meshStandardMaterial color={palette.stone} /></mesh>
    <mesh rotation-x={-Math.PI / 2} position-y={.08}><circleGeometry args={[1.5, 32]} /><meshStandardMaterial color={palette.cyan} roughness={.16} metalness={.55} /></mesh>
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}><cylinderGeometry args={[1, 1, 1, 6]} /><meshStandardMaterial color={palette.cyan} transparent opacity={.62} roughness={.12} /></instancedMesh>
  </group>;
}

/** Deliberately stylized modular scenery, with a distinct composition per version. */
export function ModeScenography({ category, version, palette: c, animate, intensity }: { category: string; version: number; palette: StudioPalette; animate: boolean; intensity: number }) {
  const pieces = useMemo(() => {
    const a: Piece[] = [];
    const add = (p: Piece["p"], s: Piece["s"], color: string, shape?: Piece["shape"], r?: Piece["r"]) => a.push({ p, s, color, shape, r });
    const table = (x: number, z: number, width = 2) => { add([x, 1, z], [width, .12, 1.1], c.stone); for (const dx of [-.7, .7]) add([x + dx, .5, z], [.08, 1, .08], c.metal); };
    const screen = (x: number, z: number, width = 1.5) => { add([x, 2, z], [width, 1.1, .12], c.ink); add([x, 2, z + .07], [width * .92, .95, .015], c.cyan); add([x, .85, z], [.08, 1.6, .08], c.metal); };
    const portal = (x: number, z: number, h = 4) => { for (const dx of [-1.1, 1.1]) add([x + dx, h / 2, z], [.22, h, .25], c.gold); add([x, h, z], [2.5, .22, .25], c.rose); };
    const plant = (x: number, z: number, h = 3) => { add([x, h / 2, z], [.16, h, .16], c.hairBrown, "cylinder"); add([x, h, z], [1.8, 2.2, 1.8], c.grass, "sphere"); };
    const seat = (x: number, z: number) => { add([x, .45, z], [.75, .16, .75], c.rose); add([x, .9, z - .3], [.75, .9, .12], c.rose); add([x, .22, z], [.15, .44, .15], c.metal); };
    // Version-specific rear architecture: arcade wall, colonnade, stepped terrace, canopy, circular pavilion.
    for (let i = 0; i < 3 + version; i++) {
      const x = (i - (2 + version) / 2) * (version === 5 ? 2.2 : 2.8);
      if (version === 1) portal(x, -10, 3.5);
      if (version === 2) add([x, 2.5, -10], [.18, 5, .18], c.gold, "cylinder");
      if (version === 3) add([x, .25 + i % 3 * .3, -10], [2.5, .5 + i % 3 * .6, 2], c.stone);
      if (version === 4) { add([x, 4, -10], [2.4, .12, 4], c.rose); add([x, 2, -11], [.1, 4, .1], c.metal); }
      if (version === 5) add([x, 3.6, -10], [2.8, 2.8, 1], c.gold, "ring");
    }
    if (category === "music") {
      const z = version === 5 ? -5 : -3.2;
      table(0, z, 4.5);
      for (const x of [-1.4, 1.4]) { add([x, 1.1, z], [.85, .08, .85], c.ink, "cylinder"); add([x, 1.16, z], [.17, .04, .17], c.gold, "cylinder"); }
      for (let i = 0; i < 8; i++) { add([(i - 3.5) * .11, 1.11, z], [.05, .035, .5], c.metal); add([(i - 3.5) * .11, 1.15, z + (i % 3 - 1) * .15], [.08, .03, .08], c.rose); }
      for (const x of [-6.2, 6.2]) { add([x, 1.4, z], [1.2, 2.8, 1.1], c.ink); for (const y of [.7, 1.9]) add([x, y, z + .57], [.75, .75, .1], c.metal, "cylinder", [Math.PI / 2, 0, 0]); }
      if (version === 2) { table(-6, 2); seat(-5, 2); seat(-7, 2); }
      if (version === 3) for (let i = 0; i < 5; i++) add([(i - 2) * .38, 1.9, -7], [.28, 1.6 + i % 2, .3], c.gold, "cylinder");
      if (version >= 4) for (let x = -2; x <= 2; x++) for (let z = 0; z < 3; z++) add([x * .8, .03, 2.5 + z * .8], [.75, .025, .75], (x + z) % 2 ? c.rose : c.cyan);
    } else if (category === "gaming") {
      for (let i = 0; i < version + 2; i++) { const x = (i - (version + 1) / 2) * 2; screen(x, -6); if (version === 2) add([x, .7, -6], [1.3, 1.4, .8], c.ink); else table(x, -5.8, 1.5); }
      if (version >= 4) portal(0, -8, 5);
    } else if (category === "cinema") {
      for (let row = 0; row < version + 1; row++) for (let i = 0; i < 6; i++) seat((i - 2.5) * 1.3, -3 - row * 1.4);
      if (version === 1 || version === 5) add([0, .02, 3], [2.6, .03, 9], c.rose);
      if (version === 3) for (const x of [-7, 7]) screen(x, -4, 2);
    } else if (category === "sport") {
      if (version === 1 || version === 4) { portal(-4, -7, 2); portal(4, -7, 2); }
      if (version === 2) { add([0, 2, -7], [.15, 4, .15], c.metal); add([0, 4, -7], [2, 1.2, .1], c.white); add([0, 3.8, -6.3], [.9, .9, 1], c.rose, "ring", [Math.PI / 2, 0, 0]); }
      if (version === 3) for (let i = 0; i < 5; i++) { table((i - 2) * 2.4, -6, 1.8); add([(i - 2) * 2.4, 1.2, -6], [.18, .18, 1.2], c.ink, "cylinder", [Math.PI / 2, 0, 0]); }
      if (version === 5) { add([0, .5, -5], [7, 1, 5], c.stone); for (const x of [-3.5, 3.5]) for (const z of [-7.5, -2.5]) add([x, 1.6, z], [.16, 2.4, .16], c.rose); }
    } else if (category === "pets") {
      for (let i = 0; i < version + 2; i++) { const x = (i - (version + 1) / 2) * 2.2; if (version === 1) { add([x, .6, -6], [1.6, 1.2, 1.4], c.stone); add([x, 1.5, -6], [2, .8, 1.8], c.rose, "cone"); } else if (version === 3 || version === 5) { add([x, 1, -6], [.15, 2, .15], c.gold, "cylinder"); add([x, 2, -6], [1.3, .15, 1.3], c.rose); } else plant(x, -7, 2.5); }
      if (version === 5) for (const x of [-3, 0, 3]) add([x, 1, 2.5], [1.8, 1.8, 1], c.cyan, "ring");
    } else if (category === "exploration") {
      if (version === 1) { add([0, 2, -6], [3.5, 3.5, 1], c.gold, "ring"); add([0, 2, -6], [1, 1, 1], c.cyan, "sphere"); }
      if (version === 2 || version === 5) for (let i = 0; i < 7; i++) add([(i - 3) * 2.5, 1 + i % 3, -9], [3, 2 + i % 3 * 2, 3], version === 2 ? c.white : c.grass, "cone");
      if (version === 3) for (const x of [-5, 0, 5]) portal(x, -7, 4.5);
      if (version === 4) for (let i = 0; i < 12; i++) add([(i - 5.5) * .7, .12, -6], [.65, .24, 5], c.hairBrown);
    } else if (category === "racing") {
      for (let i = 0; i < 10 + version * 2; i++) { const t = i / (10 + version * 2) * Math.PI * 2; add([Math.cos(t) * (5 + version * .2), .3, -4 + Math.sin(t) * 3], [.5, .6, .5], i % 2 ? c.rose : c.white); }
      if (version === 1 || version === 5) for (const x of [-7, 7]) { table(x, -6); portal(x, -7, 3); }
      if (version === 4) for (const x of [-5, 5]) add([x, 2, -5], [.07, 4, .07], c.cyan);
    } else if (category === "anime") {
      if (version === 1) for (let i = 0; i < 7; i++) add([(i - 3) * 1.2, .02, -4], [1.1, .04, 4], i % 2 ? c.stone : c.grass);
      if (version === 2 || version === 5) for (const x of [-6, 0, 6]) { portal(x, -7, 3 + version * .3); plant(x, -9); }
      if (version === 3) for (let i = 0; i < 5; i++) screen((i - 2) * 2.7, -7, 2);
      if (version === 4) for (let i = 0; i < 6; i++) add([(i - 2.5) * 2, 1, -7], [1.4, 2, 1.4], c.metal, "cylinder");
    } else if (category === "nature") {
      for (let i = 0; i < 14 + version * 2; i++) { const x = (i % 8 - 3.5) * 2.4; const z = -7 - Math.floor(i / 8) * 3; if (version === 3 || version === 4) add([x, 1 + i % 3, z], [3, 2 + i % 3 * 2, 3], version === 4 ? c.gold : c.stone, "cone"); else plant(x, z, 2.5 + i % 3); }
      if (version === 2) for (const x of [-6, 0, 6]) portal(x, -8, 5);
    } else {
      for (let i = 0; i < version + 2; i++) { const x = (i - (version + 1) / 2) * 2.6; table(x, -6); add([x, 1.6, -6], [.8, 1, .8], i % 2 ? c.gold : c.rose, version === 1 ? "sphere" : version === 2 ? "cylinder" : version === 3 ? "box" : version === 4 ? "cone" : "ring"); }
      if (version === 3) for (const x of [-7, 7]) screen(x, -5, 2);
    }
    return a;
  }, [category, version, c]);
  const water = category === "music" || ["nature", "pets"].includes(category) && [2, 4].includes(version);
  return <group><Kit pieces={pieces} />{water && <><WaterJets count={8 + version * 2} position={[-7, .15, 2.8]} palette={c} animate={animate} intensity={intensity} /><WaterJets count={8 + version * 2} position={[7, .15, 2.8]} palette={c} animate={animate} intensity={intensity} /></>}</group>;
}