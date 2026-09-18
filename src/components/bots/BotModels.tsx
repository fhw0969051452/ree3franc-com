import { useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export type StudioPersona = "scout" | "architect" | "sentinel";

type PersonaProps = {
  active?: boolean;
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

function Limb({ side, accent, gesture = "idle" }: { side: -1 | 1; accent: string; gesture?: "idle" | "scan" | "guard" }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }, rawDelta) => {
    const node = ref.current;
    if (!node) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const target = gesture === "scan" && side === 1 ? -1.05 : gesture === "guard" ? -0.3 : Math.sin(t * 1.2 + side) * 0.08;
    node.rotation.x = THREE.MathUtils.damp(node.rotation.x, target, 5, dt);
    node.rotation.z = side * (gesture === "guard" ? -0.42 : 0.14);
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

function Leg({ side, accent }: { side: -1 | 1; accent: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.y = Math.sin(clock.elapsedTime * 1.4 + side) * 0.012;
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

function HumanoidCore({ persona, active = true }: { persona: StudioPersona; active?: boolean }) {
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
    if (root.current) root.current.position.y = Math.sin(t * 1.2) * 0.035;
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
    <group ref={root} position={[0, -1.35, 0]}>
      <Leg side={-1} accent={config.accent} />
      <Leg side={1} accent={config.accent} />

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

      <Limb side={-1} accent={config.accent} gesture={config.gesture} />
      <Limb side={1} accent={config.secondary} gesture={config.gesture} />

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

function WaterDeck() {
  const water = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const mat = water.current?.material;
    if (mat && "emissiveIntensity" in mat) mat.emissiveIntensity = 0.2 + Math.sin(clock.elapsedTime * 1.2) * 0.08;
  });
  return (
    <group position={[0, -2.05, 0]}>
      <mesh receiveShadow><cylinderGeometry args={[3.7, 4.2, 0.42, 48]} /><meshStandardMaterial color={DEEP} metalness={0.8} roughness={0.22} /></mesh>
      <mesh ref={water} position={[0, 0.23, 0]}><cylinderGeometry args={[3.45, 3.45, 0.05, 48]} /><meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={0.22} metalness={0.7} roughness={0.08} /></mesh>
      {[0, 1, 2].map((ring) => <mesh key={ring} position={[0, 0.29 + ring * 0.018, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.1 + ring * 0.55, 0.018, 8, 64]} /><meshStandardMaterial color={ring % 2 ? CYAN : MINT} emissive={ring % 2 ? CYAN : MINT} emissiveIntensity={1.5} /></mesh>)}
    </group>
  );
}

function PortArchitecture({ persona }: { persona: StudioPersona }) {
  const traffic = useRef<THREE.Group>(null);
  useFrame((_, rawDelta) => {
    if (!traffic.current) return;
    const dt = Math.min(rawDelta, 0.05);
    traffic.current.rotation.y += dt * 0.12;
  });
  const pillars = useMemo(() => [-4.4, -2.8, 2.8, 4.4], []);
  return (
    <group>
      <WaterDeck />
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

export function StudioPersonaScene({ persona, active = true }: PersonaProps & { persona: StudioPersona }) {
  return (
    <group>
      <PortArchitecture persona={persona} />
      <HumanoidCore persona={persona} active={active} />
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
