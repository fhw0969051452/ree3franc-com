import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getStudioAudio } from "@/lib/studioAudioBus";
import { createStoneTexture, type StudioPalette, type StudioWorld } from "./studioPalette";

type Instance = { position: [number, number, number]; scale: [number, number, number]; rotation?: [number, number, number] };
function Repeated({ items, color, shape = "box", glow = false }: { items: Instance[]; color: string; shape?: "box" | "sphere" | "cylinder"; glow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    items.forEach((item, i) => {
      dummy.position.set(...item.position); dummy.scale.set(...item.scale); dummy.rotation.set(...(item.rotation ?? [0, 0, 0])); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[undefined, undefined, items.length]} receiveShadow>
    {shape === "sphere" ? <sphereGeometry args={[1, 14, 10]} /> : shape === "cylinder" ? <cylinderGeometry args={[.5, .5, 1, 12]} /> : <boxGeometry args={[1, 1, 1]} />}
    <meshStandardMaterial color={color} roughness={glow ? .25 : .48} metalness={glow ? .3 : .12} emissive={glow ? color : undefined} emissiveIntensity={glow ? .6 : 0} />
  </instancedMesh>;
}

function MovingSpots({ palette, audioLinked }: { palette: StudioPalette; audioLinked: boolean }) {
  const rig = useRef<THREE.Group>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }, delta) => {
    const audio = getStudioAudio();
    const speed = audioLinked && audio.playing ? .4 + audio.energy : .15;
    if (rig.current) rig.current.rotation.y = THREE.MathUtils.damp(rig.current.rotation.y, Math.sin(clock.elapsedTime * speed) * .24, 3, Math.min(delta, .05));
    target.position.set(Math.sin(clock.elapsedTime * .3) * 2, 0, 0);
    target.updateMatrixWorld();
  });
  return <group>
    <primitive object={target} />
    <group ref={rig} position={[0, 5.9, -1]}>
      {[-4.5, -1.5, 1.5, 4.5].map((x, i) => <group key={x} position={[x, 0, 0]} rotation={[0, 0, x * .06]}>
        <mesh><cylinderGeometry args={[.18, .24, .42, 16]} /><meshStandardMaterial color={palette.metal} metalness={.85} roughness={.25} /></mesh>
        <mesh position={[0, -.22, 0]} rotation-x={Math.PI / 2}><circleGeometry args={[.17, 16]} /><meshBasicMaterial color={i % 2 ? palette.rose : palette.cyan} /></mesh>
        <mesh position={[0, -2.8, 0]} rotation-z={Math.PI}><coneGeometry args={[1.2, 5.2, 24, 1, true]} /><meshBasicMaterial color={i % 2 ? palette.rose : palette.cyan} transparent opacity={.045} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      </group>)}
    </group>
    <spotLight position={[-5, 6, 3]} target={target} color={palette.cyan} intensity={25} angle={.55} penumbra={.8} distance={20} />
    <spotLight position={[5, 6, 3]} target={target} color={palette.rose} intensity={25} angle={.55} penumbra={.8} distance={20} />
  </group>;
}

export function StudioEnvironment({ world, palette, audioLinked }: { world: StudioWorld; palette: StudioPalette; audioLinked: boolean }) {
  const texture = useMemo(() => createStoneTexture(palette, world === "garden"), [palette, world]);
  useEffect(() => () => texture.dispose(), [texture]);
  const pulse = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const material = pulse.current?.material;
    if (material instanceof THREE.MeshStandardMaterial) {
      const audio = getStudioAudio();
      material.emissiveIntensity = .22 + (audioLinked && audio.playing ? audio.energy * .5 : Math.sin(clock.elapsedTime * .6) * .06);
    }
  });
  const columns = useMemo<Instance[]>(() => [-1, 1].flatMap(side => [0, 1, 2, 3, 4].map(i => ({ position: [side * 9.5, 3.5, 3 - i * 4] as [number, number, number], scale: [.32, 7, .32] as [number, number, number] }))), []);
  const lamps = useMemo<Instance[]>(() => [-1, 1].flatMap(side => [0, 1, 2].map(i => ({ position: [side * 7.8, 2.7, 3 - i * 4] as [number, number, number], scale: [.12, 5.4, .12] as [number, number, number] }))), []);
  const lights = lamps.map(lamp => ({ position: [lamp.position[0], 5.4, lamp.position[2]] as [number, number, number], scale: [.5, .16, .5] as [number, number, number] }));
  const seating = useMemo<Instance[]>(() => [-1, 1].flatMap(side => [0, 1, 2].map(i => ({ position: [side * 6.5, .38, -3 - i * 3] as [number, number, number], scale: [2.2, .4, .75] as [number, number, number] }))), []);
  const mullions = useMemo<Instance[]>(() => Array.from({ length: 13 }, (_, i) => ({ position: [(i - 6) * 1.6, 4, -13] as [number, number, number], scale: [.06, 8, .12] as [number, number, number] })), []);
  const ribs = useMemo<Instance[]>(() => Array.from({ length: 9 }, (_, i) => ({ position: [0, 7, -13 + i * 2.5] as [number, number, number], scale: [20, .14, .16] as [number, number, number] })), []);
  const trees = useMemo<Instance[]>(() => [-1, 1].flatMap(side => [0, 1, 2, 3].map(i => ({ position: [side * (11 + i % 2 * 2), 3.8, 4 - i * 5] as [number, number, number], scale: [1.5 + i % 2 * .4, 2, 1.6] as [number, number, number] }))), []);
  const skyline = useMemo<Instance[]>(() => Array.from({ length: 16 }, (_, i) => ({ position: [(i - 7.5) * 3.4, 1.5 + i % 4, -23 - i % 3 * 2] as [number, number, number], scale: [2, 3 + i % 4 * 2, 2] as [number, number, number] })), []);
  return <group>
    <mesh rotation-x={-Math.PI / 2} position-y={-.065} receiveShadow><planeGeometry args={[120, 120]} /><meshStandardMaterial map={texture} color={palette.white} roughness={world === "garden" ? .85 : .28} metalness={world === "garden" ? 0 : .2} /></mesh>
    <mesh position={[0, -.08, .5]} receiveShadow><cylinderGeometry args={[2.5, 2.65, .16, 64]} /><meshStandardMaterial color={palette.white} metalness={.3} roughness={.27} /></mesh>
    <mesh ref={pulse} rotation-x={Math.PI / 2} position={[0, .018, .5]}><torusGeometry args={[2.49, .025, 8, 64]} /><meshStandardMaterial color={palette.cyan} emissive={palette.cyan} emissiveIntensity={.4} /></mesh>
    <Repeated items={columns} color={palette.metal} shape="cylinder" />
    <Repeated items={lamps} color={palette.metal} shape="cylinder" />
    <Repeated items={lights} color={palette.gold} glow />
    <Repeated items={seating} color={palette.stone} />
    <MovingSpots palette={palette} audioLinked={audioLinked} />
    {world === "atrium" && <group>
      <Repeated items={mullions} color={palette.metal} />
      <Repeated items={ribs} color={palette.white} />
      <mesh position={[0, 4, -13.2]}><planeGeometry args={[23, 8]} /><meshPhysicalMaterial color={palette.cyan} transparent opacity={.12} roughness={.2} metalness={.3} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 7.05, -3]} rotation-x={Math.PI / 2}><planeGeometry args={[20, 22]} /><meshPhysicalMaterial color={palette.white} transparent opacity={.23} roughness={.1} side={THREE.DoubleSide} /></mesh>
      <Repeated items={skyline} color={palette.stone} />
    </group>}
    {world === "terrace" && <group>
      <Repeated items={skyline} color={palette.stone} />
      <Repeated items={ribs.slice(0, 5)} color={palette.gold} />
      <Repeated items={mullions.map(m => ({ ...m, position: [m.position[0], .6, -12] as [number, number, number], scale: [.06, 1.2, .06] as [number, number, number] }))} color={palette.metal} />
      <mesh position={[0, 1.2, -12]}><boxGeometry args={[21, .08, .08]} /><meshStandardMaterial color={palette.metal} metalness={.8} roughness={.2} /></mesh>
      <mesh position={[0, -.07, -18]} rotation-x={-Math.PI / 2}><planeGeometry args={[90, 10]} /><meshStandardMaterial color={palette.cyan} metalness={.6} roughness={.17} /></mesh>
    </group>}
    {world === "garden" && <group>
      <Repeated items={trees} color={palette.grass} shape="sphere" />
      <Repeated items={trees.map(t => ({ position: [t.position[0], 1.4, t.position[2]] as [number, number, number], scale: [.18, 2.8, .18] as [number, number, number] }))} color={palette.metal} shape="cylinder" />
      <mesh position={[0, .25, -8]}><cylinderGeometry args={[2.4, 2.6, .5, 48]} /><meshStandardMaterial color={palette.stone} roughness={.45} /></mesh>
      <mesh position={[0, .51, -8]} rotation-x={-Math.PI / 2}><circleGeometry args={[2.25, 48]} /><meshStandardMaterial color={palette.cyan} metalness={.5} roughness={.13} /></mesh>
      <mesh position={[0, 1.3, -8]}><torusKnotGeometry args={[.6, .11, 64, 8]} /><meshStandardMaterial color={palette.gold} metalness={.85} roughness={.2} /></mesh>
      <Repeated items={ribs.slice(0, 4)} color={palette.white} />
    </group>}
    {[-1, 1].map(side => <group key={side} position={[side * 5.6, 0, -6.3]}>
      <mesh position-y={.28}><cylinderGeometry args={[.65, .48, .56, 18]} /><meshStandardMaterial color={palette.white} roughness={.55} /></mesh>
      <mesh position-y={1.0}><sphereGeometry args={[.72, 16, 12]} /><meshStandardMaterial color={palette.grass} roughness={.8} /></mesh>
    </group>)}
  </group>;
}