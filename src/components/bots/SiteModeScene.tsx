import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import catAsset from "@/assets/studio-cat.glb.asset.json";
import dogAsset from "@/assets/studio-dog.glb.asset.json";
import { ModeScenography } from "./ModeScenography";
import { StudioEnvironment } from "./StudioEnvironment";
import { StudioPeople } from "./StudioPeople";
import { readStudioPalette, type StudioPalette, type StudioWorld } from "./studioPalette";

function Animal({ kind, position, animate, phase }: { kind: "cat" | "dog"; position: [number, number, number]; animate: boolean; phase: number }) {
  const { scene, animations } = useGLTF(kind === "cat" ? catAsset.url : dogAsset.url);
  const root = useRef<THREE.Group>(null);
  const model = useMemo(() => {
    const object = clone(scene);
    const bounds = new THREE.Box3().setFromObject(object);
    const size = bounds.getSize(new THREE.Vector3());
    object.scale.setScalar((kind === "cat" ? .8 : 1.15) / Math.max(size.y, .001));
    const scaled = new THREE.Box3().setFromObject(object);
    const center = scaled.getCenter(new THREE.Vector3());
    object.position.set(-center.x, -scaled.min.y, -center.z);
    return object;
  }, [scene, kind]);
  const { actions } = useAnimations(animations, model);
  useEffect(() => {
    const action = actions["Walking"] ?? actions["Idle"];
    action?.reset().play();
    return () => { action?.stop(); };
  }, [actions]);
  useEffect(() => { Object.values(actions).forEach(action => { if (action) action.paused = !animate; }); }, [actions, animate]);
  useFrame(({ clock }) => {
    if (!animate || !root.current) return;
    const t = clock.elapsedTime * .3 + phase;
    root.current.position.x = position[0] + Math.sin(t) * 1.3;
    root.current.position.z = position[2] + Math.cos(t) * .7;
    root.current.rotation.y = Math.atan2(Math.cos(t) * 1.3, -Math.sin(t) * .7);
  });
  return <group ref={root} position={position}><primitive object={model} /></group>;
}

function CategoryDecor({ category, version, palette, animate }: { category: string; version: number; palette: StudioPalette; animate: boolean }) {
  const art = useRef<THREE.Group>(null);
  useFrame((_, delta) => { if (animate && art.current) art.current.rotation.y += Math.min(delta, .05) * .18; });
  const screen = ["gaming", "cinema", "anime"].includes(category);
  return <group>
    {screen && <group position={[0, 3.4, -7]}>
      <mesh><boxGeometry args={[8, 4, .18]} /><meshStandardMaterial color={palette.ink} roughness={.3} /></mesh>
      <mesh position-z={.11}><planeGeometry args={[7.6, 3.6]} /><meshStandardMaterial color={version % 2 ? palette.cyan : palette.rose} emissive={palette.cyan} emissiveIntensity={.18} /></mesh>
      {[0, 1, 2, 3, 4].map(i => <mesh key={i} position={[(i - 2) * 1.1, Math.sin(i + version) * .6, .15]}><icosahedronGeometry args={[.4 + i % 2 * .1, 0]} /><meshStandardMaterial color={i % 2 ? palette.gold : palette.white} /></mesh>)}
    </group>}
    {category === "music" && <group position={[0, .6, -4]}>
      <mesh><boxGeometry args={[4, .25, 1.1]} /><meshStandardMaterial color={palette.ink} /></mesh>
      {[-1.2, 1.2].map(x => <mesh key={x} position={[x, .15, 0]}><cylinderGeometry args={[.42, .42, .08, 32]} /><meshStandardMaterial color={palette.gold} metalness={.7} roughness={.3} /></mesh>)}
    </group>}
    {category === "sport" && <group position={[0, .04, -3]}>
      <mesh rotation-x={-Math.PI / 2}><planeGeometry args={[10, 5]} /><meshStandardMaterial color={palette.grass} roughness={.85} /></mesh>
      {[-4.8, 0, 4.8].map(x => <mesh key={x} position={[x, .02, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[.06, 4.8]} /><meshBasicMaterial color={palette.white} /></mesh>)}
      <mesh position={[2, .35, 0]}><sphereGeometry args={[.32, 16, 12]} /><meshStandardMaterial color={palette.white} wireframe={version % 2 === 0} /></mesh>
    </group>}
    {category === "racing" && <group position={[0, .02, -4]}>
      <mesh rotation-x={-Math.PI / 2}><ringGeometry args={[3, 4.4, 64]} /><meshStandardMaterial color={palette.ink} side={THREE.DoubleSide} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={.01}><ringGeometry args={[3.6, 3.64, 64]} /><meshBasicMaterial color={palette.gold} side={THREE.DoubleSide} /></mesh>
    </group>}
    {["creation", "exploration", "nature"].includes(category) && <group ref={art} position={[0, 2, -6]}>
      <mesh>{category === "creation" ? <torusKnotGeometry args={[1.2, .22, 64, 8, 2, version + 2]} /> : category === "exploration" ? <icosahedronGeometry args={[1.6, 1]} /> : <torusGeometry args={[1.5, .12, 8, 48]} />}<meshStandardMaterial color={palette.gold} metalness={.65} roughness={.25} /></mesh>
    </group>}
    {category === "pets" && [-2.2, 2.2].map(x => <mesh key={x} position={[x, .15, 2]}><cylinderGeometry args={[.4, .28, .3, 20, 1, true]} /><meshStandardMaterial color={palette.rose} side={THREE.DoubleSide} /></mesh>)}
  </group>;
}

export function SiteModeScene({ category, version, accent, secondary, animate, intensity = 62 }: { category: string; version: number; accent: string; secondary: string; animate: boolean; intensity?: number }) {
  const base = useMemo(() => readStudioPalette(".site-mode-stage"), []);
  const palette = useMemo(() => ({ ...base, cyan: accent, rose: secondary }), [base, accent, secondary]);
  const outdoors = ["pets", "nature", "sport", "exploration"].includes(category);
  const world: StudioWorld = outdoors ? (["garden", "garden", "terrace", "terrace", "garden"] as const)[version - 1] : (["atrium", "terrace", "atrium", "terrace", "garden"] as const)[version - 1];
  return <>
    <color attach="background" args={[palette.white]} />
    <fog attach="fog" args={[palette.white, 22, 70]} />
    <ambientLight intensity={.8} />
    <directionalLight position={[4, 8, 8]} intensity={2} />
    <Environment resolution={64}><Lightformer intensity={2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[15, 15, 1]} /><Lightformer color={palette.cyan} intensity={1} position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} /></Environment>
    <StudioEnvironment world={world} palette={palette} audioLinked={animate && category === "music"} />
    <StudioPeople count={category === "music" ? 24 : 10 + version * 2} palette={palette} audioLinked={animate && category === "music"} variant={version + ["gaming", "cinema", "music", "sport", "pets", "exploration", "racing", "anime", "nature", "creation"].indexOf(category) * 5} animate={animate} />
    <ModeScenography category={category} version={version} palette={palette} animate={animate} intensity={intensity} />
    <CategoryDecor category={category} version={version} palette={palette} animate={animate} />
    {["pets", "nature"].includes(category) && <Suspense fallback={null}>
      <Animal kind="cat" position={[-1.9, 0, 2.2]} animate={animate} phase={version} />
      <Animal kind="dog" position={[2.3, 0, 2.4]} animate={animate} phase={version + 2} />
      {category === "pets" && version > 2 && <Animal kind="cat" position={[0, 0, 3.1]} animate={animate} phase={version + 4} />}
    </Suspense>}
  </>;
}