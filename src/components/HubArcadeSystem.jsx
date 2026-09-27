import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';

/* ============================================================
   HUB ARCADE SYSTEM — personnage jouable, véhicules pilotables
   (kart, bateau, superyacht), bâtiment explorable, caméra
   libre à 360°. Zone dédiée près du parc/gare + port + île au
   large, sans toucher au reste de la mégascène.
   ============================================================ */

export const HUB_PLAY_ZONE = { center: [-40, 0, -136], radius: 24 };
const PORT_CENTER = [-16, 0, 26];
const ISLAND_CENTER = [90, 0, 190];

const PLACE_BOUNDS = {
  mainland: { minX: -72, maxX: 14, minZ: -162, maxZ: 42 },
  island: { minX: 78, maxX: 102, minZ: 172, maxZ: 208 },
};
const SEA_BOUNDS = { minX: -90, maxX: 170, minZ: -10, maxZ: 240 };

const DOCKS = [
  { id: 'port', place: 'mainland', position: [-16, 0, 24], radius: 16 },
  { id: 'island', place: 'island', position: [90, 0, 190], radius: 13 },
];

export const BUILDING = {
  id: 'harbor-office',
  label: 'Capitainerie',
  doorPosition: [-16, 0, 31.4],
  doorRadius: 3.4,
  exteriorPosition: [-16, 0, 35],
  exteriorSize: [9, 5, 7],
  interiorSpawn: [-16, 0, 37.4],
  interiorBounds: { minX: -19.6, maxX: -12.4, minZ: 34.2, maxZ: 40.6 },
};

const VEHICLE_PROFILES = {
  car: { maxSpeed: 15, sprintSpeed: 24, accel: 13, friction: 5.5, turnRate: 1.7, boardRadius: 3.4, eyeHeight: 0.95, chaseDistance: 6.4, chaseHeight: 2.9, domain: 'land' },
  boat: { maxSpeed: 18, sprintSpeed: 24, accel: 9, friction: 3.2, turnRate: 1.15, boardRadius: 4.6, eyeHeight: 1.3, chaseDistance: 9, chaseHeight: 4.2, domain: 'sea' },
  yacht: { maxSpeed: 22, sprintSpeed: 30, accel: 7, friction: 2.4, turnRate: 0.78, boardRadius: 8.5, eyeHeight: 2.7, chaseDistance: 16, chaseHeight: 7.5, domain: 'sea' },
};

export const VEHICLES = [
  { id: 'kart', kind: 'car', label: 'Kart de la zone de jeu', spawn: [HUB_PLAY_ZONE.center[0] - HUB_PLAY_ZONE.radius * 0.55, 0, HUB_PLAY_ZONE.center[2] - HUB_PLAY_ZONE.radius * 0.55], heading: Math.PI * 0.75 },
  { id: 'boat', kind: 'boat', label: 'Bateau du port', spawn: [-8, 0, 22], heading: 0 },
  { id: 'yacht', kind: 'yacht', label: 'Superyacht', spawn: [-24, 0, 30], heading: 0.15 },
];

const PLAYER_WALK_PROFILE = { maxSpeed: 4.2, sprintSpeed: 7.8, accel: 20, friction: 12 };
const LOOK_YAW_SENSITIVITY = 0.0032;
const LOOK_PITCH_SENSITIVITY = 0.0026;
const MAX_LOOK_PITCH = 1.2;

const deadZone = (value, dz = 0.16) => {
  const magnitude = Math.abs(value);
  return magnitude < dz ? 0 : Math.sign(value) * ((magnitude - dz) / (1 - dz));
};

const readFirstGamepad = () => {
  const pads = navigator.getGamepads?.();
  if (!pads) return null;
  for (let i = 0; i < pads.length; i += 1) {
    if (pads[i]?.connected) return pads[i];
  }
  return null;
};

const clampRect = (position, bounds, margin = 0) => {
  const nx = THREE.MathUtils.clamp(position.x, bounds.minX + margin, bounds.maxX - margin);
  const nz = THREE.MathUtils.clamp(position.z, bounds.minZ + margin, bounds.maxZ - margin);
  const clamped = nx !== position.x || nz !== position.z;
  position.x = nx;
  position.z = nz;
  return clamped;
};

const dist2D = (a, bx, bz) => Math.hypot(a.x - bx, a.z - bz);

// ─── Décor de la zone de jeu — plateforme, cônes, lampadaires ───
function HubArcadePlaza({ night }) {
  const [cx, cy, cz] = HUB_PLAY_ZONE.center;
  const radius = HUB_PLAY_ZONE.radius;
  const cones = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2;
    return [cx + Math.sin(angle) * (radius + 1.4), 0, cz + Math.cos(angle) * (radius + 1.4)];
  }), [cx, cz, radius]);
  const lamps = useMemo(() => ([
    [cx - radius * 0.72, 0, cz - radius * 0.4],
    [cx + radius * 0.72, 0, cz - radius * 0.4],
    [cx - radius * 0.72, 0, cz + radius * 0.4],
    [cx + radius * 0.72, 0, cz + radius * 0.4],
  ]), [cx, cz, radius]);

  return (
    <group>
      <mesh position={[cx, cy + 0.02, cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[radius, 48]} />
        <meshStandardMaterial color={night ? '#26313f' : '#3c4a58'} roughness={0.85} metalness={0.05} />
      </mesh>
      <mesh position={[cx, cy + 0.025, cz]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius - 0.35, radius, 64]} />
        <meshStandardMaterial color="#ffd23f" emissive="#ffd23f" emissiveIntensity={night ? 0.9 : 0.25} roughness={0.4} />
      </mesh>
      {cones.map((pos, i) => (
        <group key={`hub-cone-${i}`} position={pos}>
          <mesh position={[0, 0.32, 0]}>
            <coneGeometry args={[0.26, 0.64, 10]} />
            <meshStandardMaterial color="#ff6a1f" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 0.04, 10]} />
            <meshStandardMaterial color="#111318" roughness={0.6} />
          </mesh>
        </group>
      ))}
      {lamps.map((pos, i) => (
        <group key={`hub-lamp-${i}`} position={pos}>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.05, 0.07, 3.2, 8]} />
            <meshStandardMaterial color="#2b323c" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 3.15, 0]}>
            <sphereGeometry args={[0.18, 10, 10]} />
            <meshStandardMaterial color="#fff3c4" emissive="#ffe38a" emissiveIntensity={night ? 2.2 : 0.2} />
          </mesh>
          {night && <pointLight position={[0, 3.15, 0]} color="#ffe38a" intensity={1.1} distance={14} decay={2} />}
        </group>
      ))}
      <Text position={[cx, 3.6, cz + radius * 0.8]} fontSize={1.05} color="#ffd23f" anchorX="center" fontWeight="bold">
        ZONE DE JEU
      </Text>
      <Text position={[cx, 2.6, cz + radius * 0.8]} fontSize={0.34} color="#ffffff" anchorX="center">
        Personnage · Kart · Port · Bateaux
      </Text>
    </group>
  );
}

// ─── Port — quai, capitainerie, panneau vers l'île ───
function HubPort({ night }) {
  const [qx, qy, qz] = PORT_CENTER;
  return (
    <group>
      <mesh position={[qx, qy - 0.06, qz]} receiveShadow>
        <boxGeometry args={[26, 0.4, 24]} />
        <meshStandardMaterial color={night ? '#3a3f47' : '#8b8d90'} roughness={0.8} />
      </mesh>
      {[-12, -4, 4, 12].map((offset, i) => (
        <mesh key={`hub-bollard-${i}`} position={[qx + offset, qy + 0.3, qz + 11.6]}>
          <cylinderGeometry args={[0.16, 0.18, 0.6, 10]} />
          <meshStandardMaterial color="#1c1f24" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}
      <group position={BUILDING.exteriorPosition}>
        <mesh position={[0, BUILDING.exteriorSize[1] / 2, 0]} castShadow>
          <boxGeometry args={BUILDING.exteriorSize} />
          <meshStandardMaterial color={night ? '#26343f' : '#e7ecef'} roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.05, BUILDING.exteriorSize[2] / 2 + 0.02]}>
          <boxGeometry args={[1.4, 2.1, 0.05]} />
          <meshStandardMaterial color="#1a2028" roughness={0.4} />
        </mesh>
        <Text position={[0, BUILDING.exteriorSize[1] + 0.7, 0]} fontSize={0.6} color="#ffd23f" anchorX="center">
          CAPITAINERIE
        </Text>
        {night && <pointLight position={[0, 3.2, BUILDING.exteriorSize[2] / 2 + 1.2]} color="#ffe6a3" intensity={1} distance={10} decay={2} />}
      </group>
      <Text position={[qx, 3.2, qz - 11]} fontSize={0.5} color="#7ce7ff" anchorX="center">
        ⇢ Île au large
      </Text>
    </group>
  );
}

// ─── Île au large — mouillage secondaire ───
function HubIsland({ night }) {
  const [ix, iy, iz] = ISLAND_CENTER;
  return (
    <group position={[ix, iy, iz]}>
      <mesh position={[0, -0.6, 0]} receiveShadow>
        <cylinderGeometry args={[14, 16, 1.3, 32]} />
        <meshStandardMaterial color={night ? '#5a5138' : '#d9c48a'} roughness={0.95} />
      </mesh>
      <mesh position={[6, 0.4, -2]}>
        <boxGeometry args={[10, 0.35, 8]} />
        <meshStandardMaterial color={night ? '#3a3f47' : '#8b8d90'} roughness={0.8} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <group key={`hub-island-palm-${i}`} position={[-4 + i * 3.4, 0, 3 - i * 1.6]}>
          <mesh position={[0, 1.4, 0]}><cylinderGeometry args={[0.13, 0.18, 2.8, 8]} /><meshStandardMaterial color="#6b4a2b" roughness={0.9} /></mesh>
          <mesh position={[0, 2.9, 0]}><sphereGeometry args={[1.1, 8, 6]} /><meshStandardMaterial color="#3d8c3a" roughness={0.9} /></mesh>
        </group>
      ))}
      <Text position={[6, 2.6, -2]} fontSize={0.5} color="#ffd23f" anchorX="center">
        ÎLE AU LARGE
      </Text>
      {night && <pointLight position={[6, 2, -2]} color="#ffe6a3" intensity={1.1} distance={16} decay={2} />}
    </group>
  );
}

// ─── Intérieur de la capitainerie — visible uniquement une fois entré ───
function HubBuildingInterior() {
  const { minX, maxX, minZ, maxZ } = BUILDING.interiorBounds;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const w = maxX - minX;
  const d = maxZ - minZ;
  return (
    <group>
      <mesh position={[cx, -0.05, cz]} receiveShadow>
        <boxGeometry args={[w, 0.1, d]} />
        <meshStandardMaterial color="#d8cdb6" roughness={0.8} />
      </mesh>
      <mesh position={[cx, 2.4, cz]}>
        <boxGeometry args={[w, 0.1, d]} />
        <meshStandardMaterial color="#f4f0e6" roughness={0.9} />
      </mesh>
      {[minZ, maxZ].map((z, i) => (
        <mesh key={`hub-interior-wall-z-${i}`} position={[cx, 1.2, z]}>
          <boxGeometry args={[w, 2.4, 0.15]} />
          <meshStandardMaterial color="#c7bda4" roughness={0.8} />
        </mesh>
      ))}
      {[minX, maxX].map((x, i) => (
        <mesh key={`hub-interior-wall-x-${i}`} position={[x, 1.2, cz]}>
          <boxGeometry args={[0.15, 2.4, d]} />
          <meshStandardMaterial color="#c7bda4" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[cx, 0.75, minZ + 0.9]}>
        <boxGeometry args={[1.6, 0.85, 0.7]} />
        <meshStandardMaterial color="#4a3524" roughness={0.6} />
      </mesh>
      <Text position={[cx, 2, cz]} fontSize={0.34} color="#5a5346" anchorX="center">
        Capitainerie — Sortie derrière vous
      </Text>
      <pointLight position={[cx, 2.1, cz]} color="#fff2d0" intensity={1.4} distance={8} decay={2} />
    </group>
  );
}

// ─── Personnage jouable — silhouette basse-poly avec cycle de marche ───
function HubPlayerCharacterMesh({ stateRef, modeRef }) {
  const groupRef = useRef();
  const leftLeg = useRef();
  const rightLeg = useRef();
  const leftArm = useRef();
  const rightArm = useRef();

  useFrame(({ clock }) => {
    const group = groupRef.current;
    const state = stateRef.current;
    if (!group || !state) return;
    group.visible = modeRef.current !== 'hub-drive';
    group.position.set(state.position.x, state.position.y, state.position.z);
    group.rotation.y = state.heading;
    const swing = Math.min(1, Math.abs(state.speed) / 3.2) * Math.sin(clock.getElapsedTime() * 9);
    if (leftLeg.current) leftLeg.current.rotation.x = swing * 0.55;
    if (rightLeg.current) rightLeg.current.rotation.x = -swing * 0.55;
    if (leftArm.current) leftArm.current.rotation.x = -swing * 0.4;
    if (rightArm.current) rightArm.current.rotation.x = swing * 0.4;
  });

  return (
    <group ref={groupRef}>
      <mesh position={[0, 1.28, 0]} castShadow>
        <capsuleGeometry args={[0.24, 0.5, 4, 8]} />
        <meshStandardMaterial color="#2e6fd9" roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.78, 0]} castShadow>
        <sphereGeometry args={[0.19, 14, 14]} />
        <meshStandardMaterial color="#f2c29a" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.9, -0.06]}>
        <sphereGeometry args={[0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
        <meshStandardMaterial color="#3a2b22" roughness={0.8} />
      </mesh>
      <group ref={leftArm} position={[0.32, 1.5, 0]}>
        <mesh position={[0, -0.28, 0]}><cylinderGeometry args={[0.07, 0.06, 0.56, 8]} /><meshStandardMaterial color="#2e6fd9" roughness={0.6} /></mesh>
      </group>
      <group ref={rightArm} position={[-0.32, 1.5, 0]}>
        <mesh position={[0, -0.28, 0]}><cylinderGeometry args={[0.07, 0.06, 0.56, 8]} /><meshStandardMaterial color="#2e6fd9" roughness={0.6} /></mesh>
      </group>
      <group ref={leftLeg} position={[0.13, 0.98, 0]}>
        <mesh position={[0, -0.32, 0]}><cylinderGeometry args={[0.09, 0.08, 0.64, 8]} /><meshStandardMaterial color="#1c2430" roughness={0.7} /></mesh>
      </group>
      <group ref={rightLeg} position={[-0.13, 0.98, 0]}>
        <mesh position={[0, -0.32, 0]}><cylinderGeometry args={[0.09, 0.08, 0.64, 8]} /><meshStandardMaterial color="#1c2430" roughness={0.7} /></mesh>
      </group>
    </group>
  );
}

// ─── Kart jouable — arcade façon jeu flash ───
function HubCarMesh({ state: vehicleState }) {
  const groupRef = useRef();
  const wheelRefs = useRef([]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    const state = vehicleState;
    if (!group || !state) return;
    group.position.set(state.position.x, state.position.y, state.position.z);
    group.rotation.y = state.heading;
    const spin = state.speed * delta * 2.2;
    wheelRefs.current.forEach((wheel) => { if (wheel) wheel.rotation.x += spin; });
  });

  const wheelPositions = [[-0.62, 0.32, 0.78], [0.62, 0.32, 0.78], [-0.62, 0.32, -0.78], [0.62, 0.32, -0.78]];

  return (
    <group ref={groupRef}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[1.3, 0.42, 2.1]} />
        <meshStandardMaterial color="#e0332f" roughness={0.35} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.86, -0.1]}>
        <boxGeometry args={[0.9, 0.34, 1.05]} />
        <meshStandardMaterial color="#151920" roughness={0.4} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.5, 1.08]}>
        <boxGeometry args={[1.05, 0.24, 0.1]} />
        <meshStandardMaterial color="#fff6d0" emissive="#fff2a8" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0, 0.9, -1.15]}>
        <boxGeometry args={[1.35, 0.3, 0.08]} />
        <meshStandardMaterial color="#111318" roughness={0.5} />
      </mesh>
      {wheelPositions.map((pos, i) => (
        <mesh key={`hub-kart-wheel-${i}`} ref={(el) => { wheelRefs.current[i] = el; }} position={pos} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.32, 0.32, 0.26, 14]} />
          <meshStandardMaterial color="#1a1a1e" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

// ─── Bateau / Superyacht jouables ───
function HubBoatMesh({ state: vehicleState, kind }) {
  const groupRef = useRef();
  const isYacht = kind === 'yacht';

  useFrame(({ clock }) => {
    const group = groupRef.current;
    const state = vehicleState;
    if (!group || !state) return;
    group.position.set(state.position.x, state.position.y + Math.sin(clock.getElapsedTime() * 0.9) * 0.05, state.position.z);
    group.rotation.y = state.heading;
    group.rotation.z = Math.sin(clock.getElapsedTime() * 0.7) * 0.01;
  });

  if (isYacht) {
    return (
      <group ref={groupRef}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[3.2, 1.1, 9.5]} />
          <meshPhysicalMaterial color="#f4f7fb" roughness={0.1} metalness={0.1} clearcoat={0.8} />
        </mesh>
        <mesh position={[0, 1.45, -1.2]}>
          <boxGeometry args={[2.4, 0.9, 3.6]} />
          <meshPhysicalMaterial color="#e7edf5" roughness={0.15} metalness={0.1} clearcoat={0.6} />
        </mesh>
        <mesh position={[0, 2.05, -1.2]}>
          <cylinderGeometry args={[0.06, 0.06, 1.6, 8]} />
          <meshStandardMaterial color="#1c2430" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.55, 4.6]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[1.6, 1.3, 4]} />
          <meshPhysicalMaterial color="#f4f7fb" roughness={0.1} metalness={0.1} clearcoat={0.8} />
        </mesh>
        <pointLight position={[0, 2.4, -1.2]} color="#7ce7ff" intensity={0.8} distance={10} decay={2} />
      </group>
    );
  }

  return (
    <group ref={groupRef}>
      <mesh position={[0, 0.32, 0]} castShadow>
        <boxGeometry args={[1.5, 0.6, 4.2]} />
        <meshStandardMaterial color="#e0332f" roughness={0.35} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.72, -0.4]}>
        <boxGeometry args={[1.1, 0.5, 1.4]} />
        <meshStandardMaterial color="#151920" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.32, 2.1]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.75, 0.8, 4]} />
        <meshStandardMaterial color="#e0332f" roughness={0.35} />
      </mesh>
    </group>
  );
}

// ─── Contrôleur unifié — clavier, manette, glisser tactile ───
export function HubArcadeSystem({ controlsRef, modeRef, stopIntroRotation, night }) {
  const { camera, gl } = useThree();
  const keysRef = useRef(new Set());
  const lookRef = useRef({ yaw: 0, pitch: 0 });
  const viewModeRef = useRef('third');
  const prevPadRef = useRef({ exit: false, view: false, interact: false });
  const moveDragRef = useRef({ id: null, startX: 0, startY: 0, dx: 0, dy: 0 });
  const lookDragRef = useRef({ id: null, lastX: 0, lastY: 0, accumDX: 0, accumDY: 0 });

  const activeVehicleIdRef = useRef(null);
  const activePlaceRef = useRef('mainland');
  const contextRef = useRef({ type: null, targetId: null });

  const playerStateRef = useRef({
    position: new THREE.Vector3(HUB_PLAY_ZONE.center[0], 0, HUB_PLAY_ZONE.center[2] + HUB_PLAY_ZONE.radius * 0.7),
    heading: Math.PI,
    speed: 0,
  });
  const vehicleStatesRef = useRef(Object.fromEntries(VEHICLES.map((v) => ([
    v.id,
    { position: new THREE.Vector3(v.spawn[0], v.spawn[1], v.spawn[2]), heading: v.heading, speed: 0 },
  ]))));

  const forwardTmp = useMemo(() => new THREE.Vector3(), []);
  const rightTmp = useMemo(() => new THREE.Vector3(), []);
  const moveTmp = useMemo(() => new THREE.Vector3(), []);
  const desiredCamPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLookAt = useMemo(() => new THREE.Vector3(), []);
  const lookDirTmp = useMemo(() => new THREE.Vector3(), []);
  const orbitDirTmp = useMemo(() => new THREE.Vector3(), []);

  // ─── Entrées clavier + glisser tactile (deux zones : déplacement / regard) ───
  useEffect(() => {
    const canvas = gl.domElement;
    const isPlaying = () => modeRef.current === 'hub-walk' || modeRef.current === 'hub-drive' || modeRef.current === 'hub-indoor';
    const onKeyDown = (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))) return;
      if (!isPlaying()) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(event.code)) {
        event.preventDefault();
        keysRef.current.add(event.code);
      } else if (event.code === 'KeyV') {
        viewModeRef.current = viewModeRef.current === 'first' ? 'third' : 'first';
      } else if (event.code === 'KeyE' || event.code === 'Enter') {
        window.hubInteract?.();
      } else if (event.code === 'Escape') {
        window.exitHubPlay?.();
      }
    };
    const onKeyUp = (event) => keysRef.current.delete(event.code);
    const onPointerDown = (event) => {
      if (!isPlaying()) return;
      const rect = canvas.getBoundingClientRect();
      const onLeftHalf = (event.clientX - rect.left) < rect.width / 2;
      if (onLeftHalf && moveDragRef.current.id === null) {
        moveDragRef.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0 };
        canvas.setPointerCapture?.(event.pointerId);
      } else if (!onLeftHalf && lookDragRef.current.id === null) {
        lookDragRef.current = { id: event.pointerId, lastX: event.clientX, lastY: event.clientY, accumDX: 0, accumDY: 0 };
        canvas.setPointerCapture?.(event.pointerId);
      }
    };
    const onPointerMove = (event) => {
      if (event.pointerId === moveDragRef.current.id) {
        moveDragRef.current.dx = event.clientX - moveDragRef.current.startX;
        moveDragRef.current.dy = event.clientY - moveDragRef.current.startY;
      } else if (event.pointerId === lookDragRef.current.id) {
        lookDragRef.current.accumDX += event.clientX - lookDragRef.current.lastX;
        lookDragRef.current.accumDY += event.clientY - lookDragRef.current.lastY;
        lookDragRef.current.lastX = event.clientX;
        lookDragRef.current.lastY = event.clientY;
      }
    };
    const endDrag = (event) => {
      if (event.pointerId === moveDragRef.current.id) {
        moveDragRef.current = { id: null, startX: 0, startY: 0, dx: 0, dy: 0 };
      } else if (event.pointerId === lookDragRef.current.id) {
        lookDragRef.current = { id: null, lastX: 0, lastY: 0, accumDX: 0, accumDY: 0 };
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', endDrag);
      canvas.removeEventListener('pointercancel', endDrag);
    };
  }, [gl, modeRef]);

  // ─── API globale — cohérente avec le reste des rigs caméra du hub ───
  useEffect(() => {
    const setMode = (nextMode) => {
      modeRef.current = nextMode;
      window.dispatchEvent(new CustomEvent('hub-mode-change', { detail: nextMode }));
    };

    const enterWalkMode = () => {
      stopIntroRotation?.();
      if (controlsRef.current) controlsRef.current.enabled = false;
      keysRef.current.clear();
      lookRef.current = { yaw: 0, pitch: 0 };
      setMode('hub-walk');
    };

    window.startHubWalk = () => {
      enterWalkMode();
      activePlaceRef.current = 'mainland';
      const p = playerStateRef.current;
      p.position.set(HUB_PLAY_ZONE.center[0], 0, HUB_PLAY_ZONE.center[2] + HUB_PLAY_ZONE.radius * 0.7);
      p.heading = Math.PI;
      p.speed = 0;
    };

    window.startHubDrive = () => { window.boardHubVehicle?.('kart'); };

    window.boardHubVehicle = (vehicleId) => {
      const vehicle = VEHICLES.find((v) => v.id === vehicleId);
      if (!vehicle) return;
      stopIntroRotation?.();
      if (controlsRef.current) controlsRef.current.enabled = false;
      keysRef.current.clear();
      lookRef.current = { yaw: 0, pitch: 0 };
      activeVehicleIdRef.current = vehicleId;
      setMode('hub-drive');
    };

    window.exitHubVehicle = () => {
      const vehicleId = activeVehicleIdRef.current;
      const vehicle = VEHICLES.find((v) => v.id === vehicleId);
      const state = vehicleId ? vehicleStatesRef.current[vehicleId] : null;
      const p = playerStateRef.current;
      lookRef.current = { yaw: 0, pitch: 0 };
      if (vehicle && state && VEHICLE_PROFILES[vehicle.kind].domain === 'sea') {
        const dock = DOCKS.find((d) => dist2D(state.position, d.position[0], d.position[2]) < d.radius);
        if (dock) {
          activePlaceRef.current = dock.place;
          p.position.set(dock.position[0], 0, dock.position[2]);
          p.heading = state.heading + Math.PI;
        } else {
          // Loin de tout quai : le personnage descend simplement sur le pont.
          p.position.set(state.position.x, state.position.y, state.position.z);
          p.heading = state.heading;
        }
      } else if (state) {
        activePlaceRef.current = 'mainland';
        p.position.set(state.position.x, 0, state.position.z + 2.2);
        p.heading = state.heading;
      }
      p.speed = 0;
      activeVehicleIdRef.current = null;
      setMode('hub-walk');
      if (controlsRef.current) controlsRef.current.enabled = false;
    };

    window.enterHubBuilding = () => {
      stopIntroRotation?.();
      lookRef.current = { yaw: 0, pitch: 0 };
      const p = playerStateRef.current;
      p.position.set(BUILDING.interiorSpawn[0], 0, BUILDING.interiorSpawn[2]);
      p.heading = Math.PI;
      p.speed = 0;
      setMode('hub-indoor');
    };

    window.exitHubBuilding = () => {
      lookRef.current = { yaw: 0, pitch: 0 };
      const p = playerStateRef.current;
      p.position.set(BUILDING.doorPosition[0], 0, BUILDING.doorPosition[2] - 1.6);
      p.heading = 0;
      p.speed = 0;
      activePlaceRef.current = 'mainland';
      setMode('hub-walk');
    };

    window.hubInteract = () => {
      const mode = modeRef.current;
      if (mode === 'hub-drive') { window.exitHubVehicle?.(); return; }
      if (mode === 'hub-indoor') { window.exitHubBuilding?.(); return; }
      const ctx = contextRef.current;
      if (ctx.type === 'board') window.boardHubVehicle?.(ctx.targetId);
      else if (ctx.type === 'enter') window.enterHubBuilding?.();
    };

    window.toggleHubView = () => {
      viewModeRef.current = viewModeRef.current === 'first' ? 'third' : 'first';
    };

    window.exitHubPlay = () => {
      setMode('orbit');
      activeVehicleIdRef.current = null;
      if (controlsRef.current) controlsRef.current.enabled = true;
      window.resetFerryCamera?.();
    };

    return () => {
      delete window.startHubWalk;
      delete window.startHubDrive;
      delete window.boardHubVehicle;
      delete window.exitHubVehicle;
      delete window.enterHubBuilding;
      delete window.exitHubBuilding;
      delete window.hubInteract;
      delete window.toggleHubView;
      delete window.exitHubPlay;
    };
  }, [controlsRef, modeRef, stopIntroRotation]);

  useFrame((_, rawDelta) => {
    const mode = modeRef.current;
    const isDriving = mode === 'hub-drive';
    const isWalkingOrIndoor = mode === 'hub-walk' || mode === 'hub-indoor';
    if (!isDriving && !isWalkingOrIndoor) return;
    const dt = Math.min(rawDelta, 0.05);
    const keys = keysRef.current;
    const pad = readFirstGamepad();
    const axes = pad?.axes ?? [];
    const buttons = pad?.buttons ?? [];
    const padThrottle = -deadZone(axes[1] ?? 0);
    const padTurn = deadZone(axes[0] ?? 0);
    const padLookX = deadZone(axes[2] ?? 0);
    const padLookY = deadZone(axes[3] ?? 0);
    const padSprint = (buttons[6]?.value ?? 0) > 0.4 || Boolean(buttons[10]?.pressed);
    const padExit = Boolean(buttons[1]?.pressed);
    const padView = Boolean(buttons[3]?.pressed);
    const padInteract = Boolean(buttons[0]?.pressed);
    if (padExit && !prevPadRef.current.exit) window.exitHubPlay?.();
    if (padView && !prevPadRef.current.view) window.toggleHubView?.();
    if (padInteract && !prevPadRef.current.interact) window.hubInteract?.();
    prevPadRef.current = { exit: padExit, view: padView, interact: padInteract };

    // ─── Regard libre à 360° — souris/glisser droite + stick droit ───
    const look = lookRef.current;
    look.yaw += lookDragRef.current.accumDX * LOOK_YAW_SENSITIVITY + padLookX * dt * 2.4;
    look.pitch = THREE.MathUtils.clamp(look.pitch + lookDragRef.current.accumDY * LOOK_PITCH_SENSITIVITY + padLookY * dt * 1.8, -MAX_LOOK_PITCH, MAX_LOOK_PITCH);
    lookDragRef.current.accumDX = 0;
    lookDragRef.current.accumDY = 0;

    const moveDrag = moveDragRef.current;
    const dragThrottle = moveDrag.id !== null ? THREE.MathUtils.clamp(-moveDrag.dy / 80, -1, 1) : 0;
    const dragTurn = moveDrag.id !== null ? THREE.MathUtils.clamp(moveDrag.dx / 80, -1, 1) : 0;

    const keyThrottle = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const keyTurn = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || padSprint;

    const throttle = THREE.MathUtils.clamp(keyThrottle + padThrottle + dragThrottle, -1, 1);
    const turn = THREE.MathUtils.clamp(keyTurn + padTurn + dragTurn, -1, 1);

    let eyeHeight;
    let chaseDistance;
    let chaseHeight;
    let subjectPosition;

    if (isDriving) {
      const vehicle = VEHICLES.find((v) => v.id === activeVehicleIdRef.current);
      const profile = vehicle ? VEHICLE_PROFILES[vehicle.kind] : VEHICLE_PROFILES.car;
      const state = vehicle ? vehicleStatesRef.current[vehicle.id] : null;
      if (state) {
        const maxSpeed = sprint ? profile.sprintSpeed : profile.maxSpeed;
        const desiredSpeed = throttle * maxSpeed;
        state.speed += (desiredSpeed - state.speed) * (1 - Math.exp(-profile.accel * dt));
        if (throttle === 0) state.speed *= Math.exp(-profile.friction * dt);
        const turnScale = THREE.MathUtils.clamp(Math.abs(state.speed) / maxSpeed, 0.18, 1);
        state.heading += turn * profile.turnRate * dt * turnScale * (state.speed < 0 ? -1 : 1);
        forwardTmp.set(Math.sin(state.heading), 0, Math.cos(state.heading));
        state.position.addScaledVector(forwardTmp, state.speed * dt);
        const bounds = profile.domain === 'sea' ? SEA_BOUNDS : PLACE_BOUNDS.mainland;
        if (clampRect(state.position, bounds, 1)) state.speed *= 0.35;
        eyeHeight = profile.eyeHeight;
        chaseDistance = profile.chaseDistance;
        chaseHeight = profile.chaseHeight;
        subjectPosition = state.position;
      }
    } else {
      const state = playerStateRef.current;
      const maxSpeed = sprint ? PLAYER_WALK_PROFILE.sprintSpeed : PLAYER_WALK_PROFILE.maxSpeed;
      forwardTmp.set(Math.sin(look.yaw), 0, Math.cos(look.yaw));
      rightTmp.set(Math.sin(look.yaw + Math.PI / 2), 0, Math.cos(look.yaw + Math.PI / 2));
      moveTmp.set(0, 0, 0).addScaledVector(forwardTmp, throttle).addScaledVector(rightTmp, turn);
      if (moveTmp.lengthSq() > 1) moveTmp.normalize();
      const desiredSpeed = moveTmp.length() * maxSpeed;
      state.speed += (desiredSpeed - state.speed) * (1 - Math.exp(-PLAYER_WALK_PROFILE.accel * dt));
      if (moveTmp.lengthSq() < 0.0001) state.speed *= Math.exp(-PLAYER_WALK_PROFILE.friction * dt);
      if (moveTmp.lengthSq() > 0.0001) {
        moveTmp.normalize();
        state.position.addScaledVector(moveTmp, state.speed * dt);
        state.heading = Math.atan2(moveTmp.x, moveTmp.z);
      }
      const bounds = mode === 'hub-indoor' ? BUILDING.interiorBounds : PLACE_BOUNDS[activePlaceRef.current];
      clampRect(state.position, bounds, 0.6);
      eyeHeight = 1.62;
      chaseDistance = 4.6;
      chaseHeight = 2.6;
      subjectPosition = state.position;

      // ─── Contexte d'interaction — véhicule ou porte à proximité ───
      if (mode === 'hub-walk') {
        let nearestType = null;
        let nearestId = null;
        let nearestDist = Infinity;
        VEHICLES.forEach((vehicle) => {
          const vState = vehicleStatesRef.current[vehicle.id];
          const profile = VEHICLE_PROFILES[vehicle.kind];
          const d = dist2D(state.position, vState.position.x, vState.position.z);
          if (d < profile.boardRadius && d < nearestDist) {
            nearestDist = d;
            nearestType = 'board';
            nearestId = vehicle.id;
          }
        });
        const doorDist = dist2D(state.position, BUILDING.doorPosition[0], BUILDING.doorPosition[2]);
        if (doorDist < BUILDING.doorRadius && doorDist < nearestDist) {
          nearestDist = doorDist;
          nearestType = 'enter';
          nearestId = BUILDING.id;
        }
        const prev = contextRef.current;
        if (prev.type !== nearestType || prev.targetId !== nearestId) {
          contextRef.current = { type: nearestType, targetId: nearestId };
          window.dispatchEvent(new CustomEvent('hub-context-change', { detail: { ...contextRef.current } }));
        }
      } else if (contextRef.current.type !== null) {
        contextRef.current = { type: null, targetId: null };
        window.dispatchEvent(new CustomEvent('hub-context-change', { detail: { type: null, targetId: null } }));
      }
    }

    if (!subjectPosition) return;

    // ─── Caméra libre à 360° — orbite complète autour du sujet piloté ───
    if (viewModeRef.current === 'first') {
      lookDirTmp.set(Math.sin(look.yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.cos(look.yaw) * Math.cos(look.pitch));
      desiredCamPos.copy(subjectPosition).addScaledVector(lookDirTmp, isDriving ? 0.4 : 0.15);
      desiredCamPos.y = eyeHeight;
      desiredLookAt.copy(desiredCamPos).addScaledVector(lookDirTmp, 10);
    } else {
      const orbitDir = orbitDirTmp.set(Math.sin(look.yaw) * Math.cos(look.pitch), Math.sin(look.pitch), Math.cos(look.yaw) * Math.cos(look.pitch));
      desiredCamPos.copy(subjectPosition).addScaledVector(orbitDir, -chaseDistance);
      desiredCamPos.y += chaseHeight * 0.55 + Math.max(0, -orbitDir.y) * chaseHeight * 1.4;
      desiredLookAt.copy(subjectPosition);
      desiredLookAt.y += eyeHeight;
    }

    const blend = 1 - Math.exp(-8 * dt);
    camera.position.lerp(desiredCamPos, blend);
    camera.up.set(0, 1, 0);
    camera.lookAt(desiredLookAt);
  });

  return (
    <>
      <HubArcadePlaza night={night} />
      <HubPort night={night} />
      <HubIsland night={night} />
      <HubBuildingInterior />
      <HubPlayerCharacterMesh stateRef={playerStateRef} modeRef={modeRef} />
      {VEHICLES.map((vehicle) => (
        vehicle.kind === 'car'
          ? <HubCarMesh key={vehicle.id} state={vehicleStatesRef.current[vehicle.id]} />
          : <HubBoatMesh key={vehicle.id} state={vehicleStatesRef.current[vehicle.id]} kind={vehicle.kind} />
      ))}
    </>
  );
}

export default HubArcadeSystem;
