import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';

/* ============================================================
   HUB ARCADE SYSTEM — personnage jouable + kart pilotable
   Zone de jeu dédiée près du parc/gare, façon petit jeu flash :
   contrôles clavier, manette et glisser tactile, vues 1ère/3e
   personne, sans toucher au reste de la mégascène.
   ============================================================ */

export const HUB_PLAY_ZONE = { center: [-40, 0, -136], radius: 24 };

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

function forwardVector(heading, out) {
  out.set(Math.sin(heading), 0, Math.cos(heading));
  return out;
}

// ─── Décor de la zone de jeu — plateforme, cônes, lampadaires ───
export function HubArcadePlaza({ night }) {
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
        Personnage · Kart · 1ère / 3e personne
      </Text>
    </group>
  );
}

// ─── Personnage jouable — silhouette basse-poly avec cycle de marche ───
export function HubPlayerCharacterMesh({ stateRef, modeRef }) {
  const groupRef = useRef();
  const leftLeg = useRef();
  const rightLeg = useRef();
  const leftArm = useRef();
  const rightArm = useRef();

  useFrame(({ clock }) => {
    const group = groupRef.current;
    const state = stateRef.current;
    if (!group || !state) return;
    group.visible = !modeRef.current.startsWith('drive');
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
export function HubDrivableCarMesh({ stateRef }) {
  const groupRef = useRef();
  const wheelRefs = useRef([]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    const state = stateRef.current;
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

// ─── Contrôleur unifié — clavier, manette, glisser tactile ───
export function HubArcadeSystem({ controlsRef, modeRef, stopIntroRotation, night }) {
  const { camera, gl } = useThree();
  const keysRef = useRef(new Set());
  const viewModeRef = useRef('third');
  const prevPadRef = useRef({ exit: false, view: false });
  const dragRef = useRef({ active: false, id: null, x: 0, y: 0 });

  const playerStateRef = useRef({
    position: new THREE.Vector3(HUB_PLAY_ZONE.center[0], 0, HUB_PLAY_ZONE.center[2] + HUB_PLAY_ZONE.radius * 0.7),
    heading: Math.PI,
    speed: 0,
  });
  const carStateRef = useRef({
    position: new THREE.Vector3(HUB_PLAY_ZONE.center[0] - HUB_PLAY_ZONE.radius * 0.55, 0, HUB_PLAY_ZONE.center[2] - HUB_PLAY_ZONE.radius * 0.55),
    heading: Math.PI * 0.75,
    speed: 0,
  });

  const forwardTmp = useMemo(() => new THREE.Vector3(), []);
  const desiredCamPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLookAt = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const canvas = gl.domElement;
    const onKeyDown = (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))) return;
      if (!modeRef.current.startsWith('walk') && !modeRef.current.startsWith('drive')) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(event.code)) {
        event.preventDefault();
        keysRef.current.add(event.code);
      } else if (event.code === 'KeyV') {
        viewModeRef.current = viewModeRef.current === 'first' ? 'third' : 'first';
      } else if (event.code === 'Escape') {
        window.exitHubPlay?.();
      }
    };
    const onKeyUp = (event) => keysRef.current.delete(event.code);
    const onPointerDown = (event) => {
      if (!modeRef.current.startsWith('walk') && !modeRef.current.startsWith('drive')) return;
      dragRef.current = { active: true, id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture?.(event.pointerId);
    };
    const onPointerMove = (event) => {
      if (!dragRef.current.active || dragRef.current.id !== event.pointerId) return;
      dragRef.current.dx = event.clientX - dragRef.current.x;
      dragRef.current.dy = event.clientY - dragRef.current.y;
    };
    const endDrag = (event) => {
      if (dragRef.current.id !== event.pointerId) return;
      dragRef.current = { active: false, id: null, x: 0, y: 0, dx: 0, dy: 0 };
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

  useEffect(() => {
    const beginMode = (mode, resetState) => {
      stopIntroRotation?.();
      if (controlsRef.current) controlsRef.current.enabled = false;
      resetState();
      viewModeRef.current = 'third';
      keysRef.current.clear();
      modeRef.current = mode;
    };
    window.startHubWalk = () => beginMode('walk-third', () => {
      const p = playerStateRef.current;
      p.position.set(HUB_PLAY_ZONE.center[0], 0, HUB_PLAY_ZONE.center[2] + HUB_PLAY_ZONE.radius * 0.7);
      p.heading = Math.PI;
      p.speed = 0;
    });
    window.startHubDrive = () => beginMode('drive-third', () => {
      const c = carStateRef.current;
      c.position.set(HUB_PLAY_ZONE.center[0] - HUB_PLAY_ZONE.radius * 0.55, 0, HUB_PLAY_ZONE.center[2] - HUB_PLAY_ZONE.radius * 0.55);
      c.heading = Math.PI * 0.75;
      c.speed = 0;
    });
    window.toggleHubView = () => {
      viewModeRef.current = viewModeRef.current === 'first' ? 'third' : 'first';
    };
    window.exitHubPlay = () => {
      modeRef.current = 'orbit';
      if (controlsRef.current) controlsRef.current.enabled = true;
      window.resetFerryCamera?.();
    };
    return () => {
      delete window.startHubWalk;
      delete window.startHubDrive;
      delete window.toggleHubView;
      delete window.exitHubPlay;
    };
  }, [controlsRef, modeRef, stopIntroRotation]);

  useFrame((_, rawDelta) => {
    const mode = modeRef.current;
    const isWalking = mode.startsWith('walk');
    const isDriving = mode.startsWith('drive');
    if (!isWalking && !isDriving) return;
    const dt = Math.min(rawDelta, 0.05);
    const keys = keysRef.current;
    const pad = readFirstGamepad();
    const axes = pad?.axes ?? [];
    const buttons = pad?.buttons ?? [];
    const padThrottle = -deadZone(axes[1] ?? 0);
    const padTurn = deadZone(axes[0] ?? 0);
    const padSprint = (buttons[6]?.value ?? 0) > 0.4 || Boolean(buttons[10]?.pressed);
    const padExit = Boolean(buttons[1]?.pressed);
    const padView = Boolean(buttons[3]?.pressed);
    if (padExit && !prevPadRef.current.exit) window.exitHubPlay?.();
    if (padView && !prevPadRef.current.view) window.toggleHubView?.();
    prevPadRef.current = { exit: padExit, view: padView };

    const drag = dragRef.current;
    const dragThrottle = drag.active ? THREE.MathUtils.clamp(-(drag.dy ?? 0) / 90, -1, 1) : 0;
    const dragTurn = drag.active ? THREE.MathUtils.clamp((drag.dx ?? 0) / 90, -1, 1) : 0;

    const keyThrottle = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const keyTurn = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight') || padSprint;

    const throttle = THREE.MathUtils.clamp(keyThrottle + padThrottle + dragThrottle, -1, 1);
    const turn = THREE.MathUtils.clamp(keyTurn + padTurn + dragTurn, -1, 1);

    const state = isDriving ? carStateRef.current : playerStateRef.current;
    const maxSpeed = isDriving ? (sprint ? 24 : 15) : (sprint ? 7.8 : 4.2);
    const accel = isDriving ? 13 : 18;
    const friction = isDriving ? 5.5 : 11;
    const turnRate = isDriving ? 1.7 : 2.8;

    const desiredSpeed = throttle * maxSpeed;
    state.speed += (desiredSpeed - state.speed) * (1 - Math.exp(-accel * dt));
    if (throttle === 0) state.speed *= Math.exp(-friction * dt);

    const turnScale = isDriving ? THREE.MathUtils.clamp(Math.abs(state.speed) / maxSpeed, 0.18, 1) : 1;
    state.heading += turn * turnRate * dt * turnScale * (state.speed < 0 ? -1 : 1);

    forwardVector(state.heading, forwardTmp);
    state.position.addScaledVector(forwardTmp, state.speed * dt);

    const [cx, , cz] = HUB_PLAY_ZONE.center;
    const dx = state.position.x - cx;
    const dz = state.position.z - cz;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const limit = HUB_PLAY_ZONE.radius - (isDriving ? 1.4 : 0.6);
    if (dist > limit) {
      const scale = limit / dist;
      state.position.x = cx + dx * scale;
      state.position.z = cz + dz * scale;
      state.speed *= 0.4;
    }

    const eyeHeight = isDriving ? 0.95 : 1.62;
    const chaseDistance = isDriving ? 6.4 : 4.6;
    const chaseHeight = isDriving ? 2.9 : 2.6;

    if (viewModeRef.current === 'first') {
      desiredCamPos.copy(state.position).addScaledVector(forwardTmp, isDriving ? 0.35 : 0.15);
      desiredCamPos.y = eyeHeight;
      desiredLookAt.copy(state.position).addScaledVector(forwardTmp, 10);
      desiredLookAt.y = eyeHeight;
    } else {
      desiredCamPos.copy(state.position).addScaledVector(forwardTmp, -chaseDistance);
      desiredCamPos.y = chaseHeight;
      desiredLookAt.copy(state.position).addScaledVector(forwardTmp, 2.4);
      desiredLookAt.y = eyeHeight;
    }

    const blend = 1 - Math.exp(-8 * dt);
    camera.position.lerp(desiredCamPos, blend);
    camera.up.set(0, 1, 0);
    camera.lookAt(desiredLookAt);
  });

  return (
    <>
      <HubArcadePlaza night={night} />
      <HubPlayerCharacterMesh stateRef={playerStateRef} modeRef={modeRef} />
      <HubDrivableCarMesh stateRef={carStateRef} />
    </>
  );
}

export default HubArcadeSystem;
