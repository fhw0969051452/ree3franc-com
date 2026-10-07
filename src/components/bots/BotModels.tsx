import { useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getStudioAudio } from "@/lib/studioAudioBus";

export type StudioPersona = "scout" | "architect" | "sentinel";

type PersonaProps = {
  active?: boolean;
  audioLinked?: boolean;
  crowdCount?: number;
};

const MINT = "#00ff9d";
const CYAN = "#22d3ee";
const ICE = "#e8fff6";
const DEEP = "#05110d";
const STEEL = "#263d3a";

function usePointerLook(root: RefObject<THREE.Group>, intensity = 0.16) {
  const { pointer } = useThree();
  useFrame((_, rawDelta) => {
    const node = root.current;
    if (!node) return;
    const dt = Math.min(rawDelta, 0.05);
    node.rotation.y = THREE.MathUtils.damp(node.rotation.y, pointer.x * intensity, 5, dt);
    node.rotation.x = THREE.MathUtils.damp(node.rotation.x, -pointer.y * intensity * 0.35, 5, dt);
  });
}

function Limb({ side, accent, gesture = "idle", audioLinked = true }: { side: -1 | 1; accent: string; gesture?: "idle" | "scan" | "guard"; audioLinked?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }, rawDelta) => {
    const node = ref.current;
    if (!node) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const audio = getStudioAudio();
    const dancing = audioLinked && audio.playing;
    const pace = audio.genre.includes("rock") || audio.genre.includes("metal") || audio.genre === "dubstep" ? 5.8 : audio.genre === "jazz" ? 3.2 : 4.2;
    const target = dancing ? Math.sin(t * pace + side * 1.8) * (0.65 + audio.energy * 1.2) - 0.25 : gesture === "scan" && side === 1 ? -1.05 : gesture === "guard" ? -0.3 : Math.sin(t * 1.2 + side) * 0.08;
    node.rotation.x = THREE.MathUtils.damp(node.rotation.x, target, 5, dt);
    node.rotation.z = side * (dancing ? Math.sin(t * pace * 0.5) * 0.45 : gesture === "guard" ? -0.42 : 0.14);
  });
  return (
    <group ref={ref} position={[side * 0.78, 1.55, 0]}>
      <mesh position={[0, -0.38, 0]} castShadow>
        <capsuleGeometry args={[0.13, 0.52, 6, 12]} />
        <meshStandardMaterial color={STEEL} metalness={0.72} roughness={0.23} />
      </mesh>
      <mesh position={[0, -0.78, 0.02]} castShadow>
        <sphereGeometry args={[0.17, 16, 12]} />
        <meshStandardMaterial color={ICE} metalness={0.45} roughness={0.18} />
      </mesh>
      <mesh position={[0, -0.35, 0.135]}>
        <boxGeometry args={[0.08, 0.42, 0.035]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

function Leg({ side, accent, audioLinked = true }: { side: -1 | 1; accent: string; audioLinked?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }, rawDelta) => {
    if (!ref.current) return;
    const audio = getStudioAudio();
    const pace = audio.genre.includes("rock") || audio.genre.includes("metal") ? 6.2 : 4.1;
    const target = audioLinked && audio.playing ? Math.max(0, Math.sin(clock.elapsedTime * pace + side) * (0.14 + audio.energy * 0.22)) : Math.sin(clock.elapsedTime * 1.4 + side) * 0.012;
    ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, target, 9, Math.min(rawDelta, 0.05));
  });
  return (
    <group ref={ref} position={[side * 0.34, 0.52, 0]}>
      <mesh castShadow>
        <capsuleGeometry args={[0.19, 0.72, 8, 14]} />
        <meshStandardMaterial color={DEEP} metalness={0.75} roughness={0.25} />
      </mesh>
      <RoundedBox args={[0.42, 0.18, 0.68]} radius={0.08} smoothness={3} position={[0, -0.53, 0.12]} castShadow>
        <meshStandardMaterial color={STEEL} metalness={0.65} roughness={0.25} />
      </RoundedBox>
      <mesh position={[0, -0.52, 0.47]}>
        <boxGeometry args={[0.28, 0.05, 0.06]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.8} />
      </mesh>
    </group>
  );
}

function HumanoidCore({ persona, active = true, audioLinked = true }: { persona: StudioPersona; active?: boolean; audioLinked?: boolean }) {
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const chest = useRef<THREE.Mesh>(null);
  const accessory = useRef<THREE.Group>(null);
  usePointerLook(root);

  const config = {
    scout: { accent: MINT, secondary: CYAN, gesture: "scan" as const },
    architect: { accent: CYAN, secondary: MINT, gesture: "scan" as const },
    sentinel: { accent: ICE, secondary: MINT, gesture: "guard" as const },
  }[persona];

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const audio = getStudioAudio();
    const dancing = audioLinked && audio.playing;
    const genreCode = Array.from(audio.genre).reduce((sum, char) => sum + char.charCodeAt(0), 0) % 17;
    const pace = audio.genre.includes("rock") || audio.genre.includes("metal") || audio.genre === "dubstep" ? 6.4 : audio.genre === "classique" || audio.genre === "ambiance" ? 2.7 : 4.4;
    if (root.current) {
      root.current.position.y = 0.1 + (dancing ? Math.max(0, Math.sin(t * pace) * (0.12 + audio.energy * 0.22)) : Math.sin(t * 1.2) * 0.035);
      root.current.rotation.z = THREE.MathUtils.damp(root.current.rotation.z, dancing ? Math.sin(t * pace * 0.5 + genreCode) * (0.08 + audio.energy * 0.14) : 0, 8, dt);
      root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, dancing ? Math.sin(t * pace * 0.24 + genreCode) * 0.34 : 0, 6, dt);
    }
    if (head.current) {
      head.current.rotation.y = THREE.MathUtils.damp(head.current.rotation.y, Math.sin(t * 0.45) * 0.16, 4, dt);
      head.current.position.y = 2.55 + Math.sin(t * 1.25) * 0.025;
    }
    if (chest.current) {
      const pulse = active ? 1 + Math.sin(t * 2.4) * 0.025 : 1;
      chest.current.scale.setScalar(pulse);
    }
    if (accessory.current) {
      accessory.current.rotation.y += dt * (persona === "architect" ? 0.9 : 0.45);
      accessory.current.position.y = 1.8 + Math.sin(t * 1.7) * 0.12;
    }
  });

  return (
    <group ref={root} position={[0, 0.1, 0]}>
      <Leg side={-1} accent={config.accent} audioLinked={audioLinked} />
      <Leg side={1} accent={config.accent} audioLinked={audioLinked} />

      <group position={[0, 1.52, 0]}>
        <RoundedBox args={[1.18, 1.36, 0.72]} radius={0.22} smoothness={4} castShadow>
          <meshStandardMaterial color={DEEP} metalness={0.78} roughness={0.2} />
        </RoundedBox>
        <mesh ref={chest} position={[0, 0.08, 0.39]}>
          <circleGeometry args={[0.29, 32]} />
          <meshPhysicalMaterial color={config.accent} emissive={config.accent} emissiveIntensity={2.2} transmission={0.35} roughness={0.08} />
        </mesh>
        <mesh position={[0, -0.4, 0.38]}>
          <boxGeometry args={[0.72, 0.08, 0.04]} />
          <meshStandardMaterial color={config.secondary} emissive={config.secondary} emissiveIntensity={1.3} />
        </mesh>
        {[-1, 1].map((side) => (
          <RoundedBox key={side} args={[0.44, 0.28, 0.84]} radius={0.1} smoothness={3} position={[side * 0.66, 0.46, 0]} castShadow>
            <meshStandardMaterial color={STEEL} metalness={0.82} roughness={0.17} />
          </RoundedBox>
        ))}
      </group>

      <Limb side={-1} accent={config.accent} gesture={config.gesture} audioLinked={audioLinked} />
      <Limb side={1} accent={config.secondary} gesture={config.gesture} audioLinked={audioLinked} />

      <group ref={head} position={[0, 2.55, 0]}>
        <RoundedBox args={[0.92, 0.72, 0.72]} radius={0.24} smoothness={5} castShadow>
          <meshStandardMaterial color={ICE} metalness={0.55} roughness={0.15} />
        </RoundedBox>
        <RoundedBox args={[0.68, 0.3, 0.06]} radius={0.1} smoothness={4} position={[0, 0.02, 0.38]}>
          <meshStandardMaterial color={DEEP} metalness={0.9} roughness={0.08} />
        </RoundedBox>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.2, 0.03, 0.42]}>
            <sphereGeometry args={[0.055, 14, 10]} />
            <meshStandardMaterial color={config.accent} emissive={config.accent} emissiveIntensity={3.4} />
          </mesh>
        ))}
        {persona === "scout" && (
          <group position={[0.45, 0.36, 0]} rotation={[0, 0, -0.35]}>
            <mesh><cylinderGeometry args={[0.025, 0.025, 0.52, 10]} /><meshStandardMaterial color={STEEL} /></mesh>
            <mesh position={[0, 0.3, 0]}><sphereGeometry args={[0.08, 14, 10]} /><meshStandardMaterial color={MINT} emissive={MINT} emissiveIntensity={2.5} /></mesh>
          </group>
        )}
        {persona === "sentinel" && (
          <group position={[0, 0.52, 0]}>
            {[-1, 0, 1].map((side) => <mesh key={side} position={[side * 0.22, Math.abs(side) * -0.05, 0]} rotation={[0, 0, side * -0.18]}><coneGeometry args={[0.12, 0.42, 6]} /><meshStandardMaterial color={ICE} metalness={0.8} roughness={0.15} /></mesh>)}
          </group>
        )}
      </group>

      <group ref={accessory} position={[persona === "sentinel" ? 1.45 : -1.45, 1.8, 0.3]}>
        <mesh><icosahedronGeometry args={[0.22, 1]} /><meshPhysicalMaterial color={config.accent} emissive={config.accent} emissiveIntensity={2.4} transmission={0.45} roughness={0.08} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.38, 0.018, 10, 36]} /><meshStandardMaterial color={config.secondary} emissive={config.secondary} emissiveIntensity={1.8} /></mesh>
      </group>
    </group>
  );
}

function WaterDeck({ audioLinked }: { audioLinked: boolean }) {
  const water = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const mat = water.current?.material;
    const audio = getStudioAudio();
    if (mat && "emissiveIntensity" in mat) mat.emissiveIntensity = 0.25 + Math.sin(clock.elapsedTime * 1.2) * 0.08 + (audioLinked && audio.playing ? audio.energy * 2.4 : 0);
  });
  return (
    <group position={[0, -0.24, 0]}>
      <mesh receiveShadow><cylinderGeometry args={[4.4, 4.8, 0.42, 48]} /><meshStandardMaterial color={DEEP} metalness={0.8} roughness={0.22} /></mesh>
      <mesh ref={water} position={[0, 0.23, 0]}><cylinderGeometry args={[4.15, 4.15, 0.05, 48]} /><meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={0.22} metalness={0.7} roughness={0.08} /></mesh>
      {[0, 1, 2].map((ring) => <mesh key={ring} position={[0, 0.29 + ring * 0.018, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.6 + ring * 0.6, 0.018, 8, 64]} /><meshStandardMaterial color={ring % 2 ? CYAN : MINT} emissive={ring % 2 ? CYAN : MINT} emissiveIntensity={1.5} /></mesh>)}
    </group>
  );
}

function ConcertCrowd({ count, audioLinked }: { count: number; audioLinked: boolean }) {
  const bodies = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const people = useMemo(() => Array.from({ length: count }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const row = Math.floor(i / 12);
    const lane = (i % 12) / 11;
    return { x: side * (4.6 + row * 0.48 + lane * 1.8), z: -1.5 + lane * 5.8, phase: i * 1.73, scale: 0.72 + (i % 5) * 0.055 };
  }), [count]);
  useFrame(({ clock }) => {
    const body = bodies.current;
    const head = heads.current;
    if (!body || !head) return;
    const audio = getStudioAudio();
    const pulse = audioLinked && audio.playing ? 1 + audio.energy * 2.2 : 0.35;
    people.forEach((person, i) => {
      const bounce = Math.max(0, Math.sin(clock.elapsedTime * (2.2 + pulse) + person.phase)) * 0.22 * pulse;
      dummy.position.set(person.x, 0.55 + bounce, person.z);
      dummy.scale.set(person.scale, person.scale * 1.35, person.scale);
      dummy.rotation.y = person.x > 0 ? -1.25 : 1.25;
      dummy.updateMatrix(); body.setMatrixAt(i, dummy.matrix);
      dummy.position.y = 1.34 * person.scale + bounce;
      dummy.scale.setScalar(person.scale * 0.48);
      dummy.updateMatrix(); head.setMatrixAt(i, dummy.matrix);
    });
    body.instanceMatrix.needsUpdate = true;
    head.instanceMatrix.needsUpdate = true;
  });
  return <group>
    <instancedMesh ref={bodies} args={[undefined, undefined, count]} castShadow><capsuleGeometry args={[0.22, 0.54, 4, 7]} /><meshStandardMaterial color={STEEL} metalness={0.35} roughness={0.48} /></instancedMesh>
    <instancedMesh ref={heads} args={[undefined, undefined, count]} castShadow><sphereGeometry args={[0.32, 8, 6]} /><meshStandardMaterial color={ICE} emissive={MINT} emissiveIntensity={0.22} /></instancedMesh>
  </group>;
}

function StageLights({ audioLinked }: { audioLinked: boolean }) {
  const rig = useRef<THREE.Group>(null);
  useFrame(({ clock }, rawDelta) => {
    if (!rig.current) return;
    const audio = getStudioAudio();
    const speed = audioLinked && audio.playing ? 0.7 + audio.energy * 2.4 : 0.25;
    rig.current.rotation.y += Math.min(rawDelta, 0.05) * speed;
    rig.current.rotation.z = Math.sin(clock.elapsedTime * speed) * 0.08;
  });
  return <group ref={rig} position={[0, 5.5, -1.5]}>
    {[-3.6, -1.2, 1.2, 3.6].map((x, index) => <group key={x} position={[x, 0, 0]} rotation={[index % 2 ? 0.28 : -0.28, 0, index % 2 ? 0.35 : -0.35]}>
      <mesh><cylinderGeometry args={[0.18, 0.28, 0.5, 12]} /><meshStandardMaterial color={STEEL} metalness={0.8} /></mesh>
      <mesh position={[0, -2.2, 0]}><coneGeometry args={[1.1, 4, 18, 1, true]} /><meshBasicMaterial color={index % 2 ? CYAN : MINT} transparent opacity={0.085} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    </group>)}
  </group>;
}

function PortArchitecture({ persona, audioLinked, crowdCount }: { persona: StudioPersona; audioLinked: boolean; crowdCount: number }) {
  const traffic = useRef<THREE.Group>(null);
  useFrame((_, rawDelta) => {
    if (!traffic.current) return;
    const dt = Math.min(rawDelta, 0.05);
    traffic.current.rotation.y += dt * 0.12;
  });
  const pillars = useMemo(() => [-4.4, -2.8, 2.8, 4.4], []);
  return (
    <group>
      <WaterDeck audioLinked={audioLinked} />
      <ConcertCrowd count={crowdCount} audioLinked={audioLinked} />
      <StageLights audioLinked={audioLinked} />
      <group ref={traffic} position={[0, -0.65, -3.5]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[Math.cos((i / 6) * Math.PI * 2) * 4.7, Math.sin(i) * 0.16, Math.sin((i / 6) * Math.PI * 2) * 1.6]}>
            <boxGeometry args={[0.7, 0.045, 0.1]} />
            <meshStandardMaterial color={i % 2 ? CYAN : MINT} emissive={i % 2 ? CYAN : MINT} emissiveIntensity={1.8} />
          </mesh>
        ))}
      </group>
      {pillars.map((x, index) => (
        <group key={x} position={[x, 0, -4.8 + (index % 2) * 0.7]}>
          <RoundedBox args={[0.48, 6.5, 0.65]} radius={0.1} smoothness={3} castShadow>
            <meshStandardMaterial color={STEEL} metalness={0.72} roughness={0.2} />
          </RoundedBox>
          <mesh position={[0, 0, 0.34]}><boxGeometry args={[0.08, 5.5, 0.025]} /><meshStandardMaterial color={persona === "sentinel" ? ICE : index % 2 ? CYAN : MINT} emissive={persona === "sentinel" ? ICE : index % 2 ? CYAN : MINT} emissiveIntensity={1.5} /></mesh>
        </group>
      ))}
      <RoundedBox args={[8.8, 0.35, 1]} radius={0.12} smoothness={3} position={[0, 2.85, -4.7]} castShadow>
        <meshPhysicalMaterial color={ICE} transmission={0.35} transparent opacity={0.72} metalness={0.45} roughness={0.12} />
      </RoundedBox>
      {persona === "architect" && [-1.8, 0, 1.8].map((x, i) => (
        <group key={x} position={[x, 0.6 + i * 0.28, -2.7]} rotation={[0, i * 0.14 - 0.14, 0]}>
          <RoundedBox args={[1.35, 0.82, 0.06]} radius={0.08} smoothness={3}>
            <meshPhysicalMaterial color={i % 2 ? MINT : CYAN} emissive={i % 2 ? MINT : CYAN} emissiveIntensity={0.42} transmission={0.55} transparent opacity={0.42} />
          </RoundedBox>
        </group>
      ))}
      {persona === "sentinel" && (
        <group position={[0, 0.75, -3.8]}>
          <mesh><torusGeometry args={[2.15, 0.16, 12, 72, Math.PI]} /><meshStandardMaterial color={ICE} emissive={MINT} emissiveIntensity={0.65} metalness={0.76} /></mesh>
        </group>
      )}
    </group>
  );
}

export function StudioPersonaScene({ persona, active = true, audioLinked = true, crowdCount = 72 }: PersonaProps & { persona: StudioPersona }) {
  return (
    <group>
      <PortArchitecture persona={persona} audioLinked={audioLinked} crowdCount={crowdCount} />
      <HumanoidCore persona={persona} active={active} audioLinked={audioLinked} />
    </group>
  );
}

export const ScoutGuide = (props: PersonaProps) => <StudioPersonaScene persona="scout" {...props} />;
export const FlowArchitect = (props: PersonaProps) => <StudioPersonaScene persona="architect" {...props} />;
export const GateSentinel = (props: PersonaProps) => <StudioPersonaScene persona="sentinel" {...props} />;

// Aliases conservés pour les rares imports internes existants.
export const LovaBot = ScoutGuide;
export const LovaAI = FlowArchitect;
export const LovaKingAI = GateSentinel;
export const LovaBotEnv = () => null;
export const LovaAIEnv = () => null;
export const LovaKingEnv = () => null;
