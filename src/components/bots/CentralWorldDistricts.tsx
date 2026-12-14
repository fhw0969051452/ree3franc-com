import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { siteModeCategories } from "@/data/siteModeCategories";
import { Foam, Ocean } from "@/components/FerryOcean";
import { StudioPeople } from "./StudioPeople";
import type { StudioPalette } from "./studioPalette";

const FerryTrainCityPlaza = lazy(() =>
  import("@/components/FerryTrainCityPlaza").then(({ FerryTrainCityPlaza: scene }) => ({
    default: scene as React.ComponentType<{
      night: boolean; position: number[]; scale: number[]; isMobile: boolean;
      compactScene: boolean; animationsEnabled: boolean;
    }>,
  })),
);

type Props = {
  activeCategory: string;
  version: number;
  palette: StudioPalette;
  animate: boolean;
  detailScale?: number;
  onSelectCategory?: (categoryId: string) => void;
};

type DistrictId = "gaming" | "cinema" | "music" | "sport" | "pets" | "exploration" | "racing" | "anime" | "nature" | "creation";
type District = { id: DistrictId; angle: number; name: string };
type Vec3 = [number, number, number];

const CITY_RADIUS = 145;
const ROAD_END = 120;
const ROAD_START = 84;
const RING_RADIUS = 108;
const ISLAND_RADIUS = 240;
const DISTRICTS: District[] = [
  { id: "gaming", angle: 0, name: "gaming" },
  { id: "cinema", angle: 36, name: "cinema" },
  { id: "music", angle: 72, name: "music" },
  { id: "sport", angle: 108, name: "sport" },
  { id: "pets", angle: 144, name: "pets" },
  { id: "exploration", angle: 180, name: "exploration" },
  { id: "racing", angle: 216, name: "racing" },
  { id: "anime", angle: 252, name: "anime" },
  { id: "nature", angle: 288, name: "nature" },
  { id: "creation", angle: 324, name: "creation" },
];

function getDistrictCenter(angle: number): [number, number, number] {
  const radians = angle * Math.PI / 180;
  return [Math.sin(radians) * CITY_RADIUS, 0, Math.cos(radians) * CITY_RADIUS];
}

const DISTRICT_TARGETS = Object.fromEntries(
  DISTRICTS.map((district) => [district.id, getDistrictCenter(district.angle)]),
) as Record<DistrictId, [number, number, number]>;

// eslint-disable-next-line react-refresh/only-export-components
export function getCentralWorldDistrictTarget(categoryId: string): [number, number, number] {
  const target = DISTRICT_TARGETS[categoryId as DistrictId];
  return target ? [target[0], 8, target[2]] : [0, 0, 0];
}

function blendHex(from: string, to: string, amount: number) {
  return `#${new THREE.Color(from).lerp(new THREE.Color(to), amount).getHexString()}`;
}

function getDistrictPalette(palette: StudioPalette, id: DistrictId): StudioPalette {
  const category = siteModeCategories.find((item) => item.id === id);
  if (!category) return palette;
  const [accent, secondary] = category.colors[0];
  return {
    ...palette,
    white: blendHex(palette.white, accent, 0.28),
    stone: blendHex(palette.stone, secondary, 0.42),
    joint: blendHex(palette.joint, secondary, 0.22),
    metal: blendHex(palette.metal, accent, 0.34),
    mint: secondary,
    cyan: accent,
    rose: secondary,
    gold: blendHex(palette.gold, accent, 0.52),
    ink: blendHex(palette.ink, accent, 0.2),
    grass: blendHex(palette.grass, secondary, 0.3),
  };
}

function SkyDome({ palette }: { palette: StudioPalette }) {
  const material = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(palette.cyan).lerp(new THREE.Color(palette.white), 0.32) },
      horizonColor: { value: new THREE.Color(palette.gold).lerp(new THREE.Color(palette.rose), 0.36) },
      lowerColor: { value: new THREE.Color(palette.grass).lerp(new THREE.Color(palette.white), 0.58) },
    },
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 lowerColor;
      varying vec3 vDirection;
      void main() {
        float height = clamp((vDirection.y + 0.22) / 1.05, 0.0, 1.0);
        vec3 color = mix(lowerColor, horizonColor, smoothstep(0.0, 0.43, height));
        color = mix(color, topColor, smoothstep(0.43, 1.0, height));
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  }), [palette.cyan, palette.gold, palette.grass, palette.rose, palette.white]);

  return (
    <mesh material={material} renderOrder={-1000} frustumCulled={false}>
      <sphereGeometry args={[850, 32, 24]} />
    </mesh>
  );
}

type CloudPuff = { x: number; y: number; z: number; size: number; speed: number; offset: Vec3; puffScale: number };

function MovingClouds({ palette, animate }: { palette: StudioPalette; animate: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const puffs = useMemo<CloudPuff[]>(() => {
    const offsets: Array<[number, number, number, number]> = [
      [0, 0, 0, 1.25], [1.1, 0.04, 0.06, 0.88], [-1.05, -0.02, -0.08, 0.96],
      [0.42, 0.28, 0.03, 0.82], [-0.38, 0.25, -0.04, 0.75],
    ];
    return Array.from({ length: 10 }, (_, cloudIndex) => {
      const x = -480 + ((cloudIndex * 191) % 960);
      const z = -430 + ((cloudIndex * 317) % 860);
      const size = 8 + (cloudIndex % 4) * 2.4;
      return offsets.map(([ox, oy, oz, puffScale]) => ({
        x, y: 76 + (cloudIndex % 3) * 11, z, size,
        speed: 0.7 + (cloudIndex % 4) * 0.16,
        offset: [ox, oy, oz] as Vec3,
        puffScale,
      }));
    }).flat();
  }, []);

  const updateClouds = useCallback((time: number) => {
    const mesh = ref.current;
    if (!mesh) return;
    puffs.forEach((puff, index) => {
      const driftX = ((puff.x + time * puff.speed + 520) % 1040) - 520;
      dummy.position.set(
        driftX + puff.offset[0] * puff.size,
        puff.y + puff.offset[1] * puff.size,
        puff.z + puff.offset[2] * puff.size,
      );
      dummy.scale.set(puff.size * 1.25 * puff.puffScale, puff.size * 0.56 * puff.puffScale, puff.size * 0.82 * puff.puffScale);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [dummy, puffs]);

  useEffect(() => {
    updateClouds(0);
  }, [updateClouds]);

  useFrame(({ clock }) => {
    if (animate) updateClouds(clock.elapsedTime);
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, puffs.length]} frustumCulled={false}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshStandardMaterial color={palette.white} roughness={1} transparent opacity={0.78} depthWrite={false} />
    </instancedMesh>
  );
}

function Box({ at, size, color, roughness = 0.68, metalness = 0.08, castShadow = false }: {
  at: Vec3; size: Vec3; color: string; roughness?: number; metalness?: number; castShadow?: boolean;
}) {
  return <mesh position={at} castShadow={castShadow} receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
  </mesh>;
}

function Column({ at, height, radius = 0.28, color }: { at: Vec3; height: number; radius?: number; color: string }) {
  return <mesh position={at} castShadow>
    <cylinderGeometry args={[radius, radius * 1.18, height, 12]} />
    <meshStandardMaterial color={color} roughness={0.42} metalness={0.28} />
  </mesh>;
}

function GlowPanel({ at, size, color }: { at: Vec3; size: Vec3; color: string }) {
  return <mesh position={at}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.65} metalness={0.24} roughness={0.3} />
  </mesh>;
}

function IslandTerrain({ palette }: { palette: StudioPalette }) {
  const geometry = useMemo(() => {
    const segments = 160;
    const rings = 48;
    const vertices = [0, 0, 0];
    const indices: number[] = [];
    const ridgePeaks = [
      [-76, -205, 3.2, 36, 30],
      [76, -207, 3.5, 36, 32],
      [-184, -120, 3, 32, 40],
      [186, -116, 3.2, 34, 42],
      [-74, 205, 3.4, 40, 34],
      [165, 160, 2.8, 38, 42],
    ];

    const terrainHeight = (x: number, z: number, radius: number) => {
      const coast = THREE.MathUtils.smoothstep(radius, 174, ISLAND_RADIUS);
      const shoulder = 0.42 * coast;
      const ridges = ridgePeaks.reduce((height, [peakX, peakZ, peak, width, depth]) => {
        const dx = (x - peakX) / width;
        const dz = (z - peakZ) / depth;
        return height + peak * Math.exp(-(dx * dx + dz * dz));
      }, 0);
      const rolling = coast * (0.12 + Math.sin(x * 0.035 + z * 0.022) * 0.12);
      return shoulder + ridges + rolling;
    };

    for (let ring = 1; ring <= rings; ring++) {
      const radius = ISLAND_RADIUS * ring / rings;
      for (let segment = 0; segment < segments; segment++) {
        const angle = segment / segments * Math.PI * 2;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius;
        vertices.push(x, terrainHeight(x, z, radius), z);
      }
    }

    const firstRing = 1;
    for (let segment = 0; segment < segments; segment++) {
      const next = (segment + 1) % segments;
      indices.push(0, firstRing + segment, firstRing + next);
    }
    for (let ring = 1; ring < rings; ring++) {
      const innerStart = 1 + (ring - 1) * segments;
      const outerStart = 1 + ring * segments;
      for (let segment = 0; segment < segments; segment++) {
        const next = (segment + 1) % segments;
        const inner = innerStart + segment;
        const innerNext = innerStart + next;
        const outer = outerStart + segment;
        const outerNext = outerStart + next;
        indices.push(inner, outer, outerNext, inner, outerNext, innerNext);
      }
    }

    const terrain = new THREE.BufferGeometry();
    terrain.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    terrain.setIndex(indices);
    terrain.computeVertexNormals();
    terrain.computeBoundingSphere();
    return terrain;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return <mesh geometry={geometry} position={[0, -0.18, 0]} receiveShadow>
    <meshStandardMaterial color={palette.grass} roughness={0.96} />
  </mesh>;
}

function VariantRoof({ variant, y, palette }: { variant: number; y: number; palette: StudioPalette }) {
  if (variant === 1) {
    return <group position-y={y}>
      <mesh position={[0, 0.7, 0]}><coneGeometry args={[5.8, 1.4, 4]} /><meshStandardMaterial color={palette.metal} metalness={0.48} roughness={0.35} /></mesh>
      {[-1, 1].map((side) => <Box key={side} at={[side * 4.8, 0.28, 0]} size={[1.1, 0.7, 7]} color={palette.gold} />)}
    </group>;
  }
  if (variant === 2) {
    return <group position-y={y}>
      {[-1, 0, 1].map((i) => <mesh key={i} position={[i * 3.2, 0.48, 0]} rotation-z={Math.PI / 2}>
        <torusGeometry args={[2.3, 0.16, 8, 28, Math.PI]} />
        <meshStandardMaterial color={palette.cyan} metalness={0.56} roughness={0.25} />
      </mesh>)}
      <Box at={[0, 0.08, 0]} size={[12, 0.16, 6]} color={palette.rose} />
    </group>;
  }
  if (variant === 4) {
    return <group position-y={y}>
      <Box at={[0, 0.18, 0]} size={[11, 0.36, 7]} color={palette.ink} />
      {[-4, -2, 0, 2, 4].map((x) => <mesh key={x} position={[x, 1.1 + Math.abs(x) * 0.18, 0]} rotation-z={x < 0 ? 0.28 : -0.28}>
        <boxGeometry args={[0.26, 2.2, 7.3]} />
        <meshStandardMaterial color={x % 2 ? palette.cyan : palette.gold} metalness={0.46} roughness={0.3} />
      </mesh>)}
      <Box at={[0, 1.58, 0]} size={[10.8, 0.2, 0.24]} color={palette.white} />
    </group>;
  }
  if (variant === 5) {
    return <group position-y={y}>
      <Box at={[0, 0.2, 0]} size={[11, 0.4, 7]} color={palette.metal} />
      {[-1, 1].map((side) => <mesh key={side} position={[side * 2.7, 1.2, 0]} rotation-z={side * 0.5}>
        <boxGeometry args={[0.22, 2.7, 7.3]} />
        <meshStandardMaterial color={palette.gold} metalness={0.5} roughness={0.3} />
      </mesh>)}
      <mesh position={[0, 1.85, 0]}>
        <boxGeometry args={[5.8, 0.16, 7.1]} />
        <meshPhysicalMaterial color={palette.cyan} transparent opacity={0.62} roughness={0.16} metalness={0.28} side={THREE.DoubleSide} />
      </mesh>
      <Box at={[0, 0.48, 0]} size={[10.8, 0.14, 0.18]} color={palette.rose} />
    </group>;
  }
  return <group position-y={y}>
    <Box at={[0, 0.2, 0]} size={[11, 0.4, 7]} color={palette.white} />
    {[-4, -2, 0, 2, 4].map((x) => <Box key={x} at={[x, 0.55, 0]} size={[0.14, 0.3, 7.2]} color={palette.rose} />)}
  </group>;
}

function ArcadeDistrict({ palette, variant, detail }: { palette: StudioPalette; variant: number; detail: number }) {
  return <group>
    <Box at={[0, 6.5, 1]} size={[12, 13, 12]} color={palette.ink} castShadow />
    <Box at={[0, 13.8, 1]} size={[8, 2, 8]} color={palette.metal} castShadow />
    <GlowPanel at={[0, 7, 7.08]} size={[8.4, 5.5, 0.18]} color={palette.cyan} />
    <GlowPanel at={[-6.12, 7, 1]} size={[0.18, 5.5, 8]} color={palette.rose} />
    <Box at={[-5.7, 2.6, 0]} size={[5.5, 5, 10]} color={palette.stone} castShadow />
    <Box at={[5.7, 2.6, 1]} size={[5.5, 5, 10]} color={palette.white} castShadow />
    {[0, 1, 2].slice(0, Math.max(1, Math.round(3 * detail))).map((i) => <GlowPanel key={i} at={[-5.7 + i * 5.7, 2.8, 5.08]} size={[2.3, 1.6, 0.12]} color={i % 2 ? palette.gold : palette.mint} />)}
    <VariantRoof variant={variant} y={15.1} palette={palette} />
  </group>;
}

function CinemaDistrict({ palette, variant, detail }: { palette: StudioPalette; variant: number; detail: number }) {
  const columns = detail > 0.35 ? [-8, -4, 0, 4, 8] : [-8, 0, 8];
  return <group>
    <Box at={[0, 4.2, 2]} size={[22, 8.4, 14]} color={palette.rose} castShadow />
    <Box at={[0, 8.7, 2]} size={[17, 1.2, 11]} color={palette.metal} />
    <Box at={[0, 3.6, 9.12]} size={[14, 2, 0.22]} color={palette.ink} />
    <GlowPanel at={[0, 4.1, 9.3]} size={[12, 0.38, 0.16]} color={palette.gold} />
    {columns.map((x) => <Column key={x} at={[x, 4.2, 9.7]} height={6.2} radius={0.42} color={palette.white} />)}
    <mesh position={[0, 10.2, 2]}><sphereGeometry args={[5.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={palette.gold} metalness={0.4} roughness={0.32} /></mesh>
    <Box at={[-11.2, 3.4, 2]} size={[0.35, 6.8, 12]} color={palette.white} />
    <Box at={[11.2, 3.4, 2]} size={[0.35, 6.8, 12]} color={palette.white} />
    <VariantRoof variant={variant} y={15.8} palette={palette} />
  </group>;
}

function MusicDistrict({ palette, variant, detail }: { palette: StudioPalette; variant: number; detail: number }) {
  const seats = Array.from({ length: Math.max(3, Math.round(7 * detail)) }, (_, i) => i);
  return <group>
    {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[0, 0.55 + i * 0.52, -5 - i * 1.7]}>
      <boxGeometry args={[20 - i * 1.6, 0.8, 2.2]} />
      <meshStandardMaterial color={i % 2 ? palette.rose : palette.stone} roughness={0.6} />
    </mesh>)}
    <Box at={[0, 2.2, 6]} size={[15, 4.4, 2]} color={palette.ink} castShadow />
    <GlowPanel at={[0, 4.5, 7.05]} size={[8, 0.22, 0.15]} color={palette.cyan} />
    <mesh position={[0, 9.2, 5.2]} rotation-x={Math.PI / 2}>
      <torusGeometry args={[9.8, 0.38, 10, 48, Math.PI]} />
      <meshStandardMaterial color={palette.metal} metalness={0.58} roughness={0.3} />
    </mesh>
    {seats.map((i) => <Column key={i} at={[-9 + (i % 4) * 6, 4.5 + (i % 2) * 0.35, -1.5 + Math.floor(i / 4) * 4]} height={8.6} radius={0.12} color={i % 2 ? palette.gold : palette.white} />)}
    <VariantRoof variant={variant} y={20} palette={palette} />
  </group>;
}

function SportDistrict({ palette, variant, detail }: { palette: StudioPalette; variant: number; detail: number }) {
  const lights = Array.from({ length: Math.max(4, Math.round(8 * detail)) }, (_, i) => i);
  return <group>
    <mesh position={[0, 3.2, 1]}><cylinderGeometry args={[14, 15, 6.4, 32, 1, true]} /><meshStandardMaterial color={palette.white} side={THREE.DoubleSide} roughness={0.62} /></mesh>
    <mesh position={[0, 0.06, 1]} rotation-x={-Math.PI / 2}><circleGeometry args={[10.8, 40]} /><meshStandardMaterial color={palette.grass} roughness={0.92} /></mesh>
    <mesh position={[0, 6.5, 1]}><torusGeometry args={[12.8, 0.42, 8, 36]} /><meshStandardMaterial color={palette.gold} metalness={0.44} /></mesh>
    {lights.map((i) => {
      const a = i / lights.length * Math.PI * 2;
      const x = Math.sin(a) * 15, z = 1 + Math.cos(a) * 15;
      return <group key={i} position={[x, 0, z]}>
        <Column at={[0, 5, 0]} height={10} radius={0.16} color={palette.metal} />
        <GlowPanel at={[0, 10.2, 0]} size={[1.2, 0.35, 0.55]} color={palette.gold} />
      </group>;
    })}
    {[-1, 1].map((side) => <Box key={side} at={[side * 4, 0.18, 1]} size={[0.22, 0.08, 17]} color={palette.white} />)}
    <VariantRoof variant={variant} y={7} palette={palette} />
  </group>;
}

function PetsDistrict({ palette, variant, detail }: { palette: StudioPalette; variant: number; detail: number }) {
  const courts = Array.from({ length: Math.max(2, Math.round(4 * detail)) }, (_, i) => i);
  return <group>
    <Box at={[0, 3.6, 2]} size={[17, 7.2, 13]} color={palette.white} castShadow />
    <Box at={[0, 7.5, 2]} size={[19, 0.8, 15]} color={palette.mint} />
    <GlowPanel at={[0, 4.4, 8.62]} size={[7, 2.4, 0.12]} color={palette.gold} />
    {[-1, 1].map((side) => <group key={side} position={[side * 13, 0, 0]}>
      <Box at={[0, 2.2, 1]} size={[7, 4.4, 11]} color={palette.stone} castShadow />
      <mesh position={[0, 4.8, 1]} rotation-z={side * 0.2}><coneGeometry args={[5, 2, 4]} /><meshStandardMaterial color={palette.rose} /></mesh>
      <Box at={[0, 1.4, 6.58]} size={[4, 1.9, 0.12]} color={palette.ink} />
    </group>)}
    {courts.map((i) => <group key={i} position={[-8 + i * 5.3, 0, -10]}>
      <Box at={[0, 0.3, 0]} size={[4, 0.3, 4]} color={i % 2 ? palette.grass : palette.gold} />
      <Column at={[0, 1, 0]} height={1.2} radius={0.48} color={palette.rose} />
    </group>)}
    <VariantRoof variant={variant} y={8.2} palette={palette} />
  </group>;
}

function ExplorationDistrict({ palette, variant, detail }: { palette: StudioPalette; variant: number; detail: number }) {
  const fins = Array.from({ length: Math.max(4, Math.round(10 * detail)) }, (_, i) => i);
  return <group>
    <mesh position={[0, 2.5, 2]}><cylinderGeometry args={[9, 11, 5, 8]} /><meshStandardMaterial color={palette.stone} roughness={0.7} /></mesh>
    <mesh position={[0, 7.8, 2]}><sphereGeometry args={[6.3, 24, 16]} /><meshPhysicalMaterial color={palette.cyan} transparent opacity={0.48} roughness={0.2} metalness={0.3} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 7.8, 2]}><sphereGeometry args={[6.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={palette.metal} wireframe roughness={0.35} /></mesh>
    {fins.map((i) => {
      const a = i / fins.length * Math.PI * 2;
      return <Column key={i} at={[Math.sin(a) * 6.7, 7.5, 2 + Math.cos(a) * 6.7]} height={8} radius={0.08} color={palette.gold} />;
    })}
    <mesh position={[3.5, 12.7, 2]} rotation-z={-0.7}><cylinderGeometry args={[0.32, 0.48, 8, 12]} /><meshStandardMaterial color={palette.white} metalness={0.45} /></mesh>
    <mesh position={[5.8, 15.3, 2]} rotation-z={-0.7}><cylinderGeometry args={[0.72, 0.72, 0.14, 16]} /><meshStandardMaterial color={palette.rose} metalness={0.65} /></mesh>
    <VariantRoof variant={variant} y={18} palette={palette} />
  </group>;
}

function RacingDistrict({ palette, variant, detail }: { palette: StudioPalette; variant: number; detail: number }) {
  const bays = Array.from({ length: Math.max(3, Math.round(6 * detail)) }, (_, i) => i);
  return <group>
    <mesh position={[0, 2.7, 3]}><torusGeometry args={[12, 0.75, 8, 40]} /><meshStandardMaterial color={palette.ink} metalness={0.42} roughness={0.4} /></mesh>
    <Box at={[0, 1.4, 3]} size={[19, 2.8, 9]} color={palette.stone} castShadow />
    {bays.map((i) => <group key={i} position={[-8 + i * 3.2, 0, 7.62]}>
      <Box at={[0, 1.2, 0]} size={[2.4, 2.4, 0.16]} color={palette.ink} />
      <GlowPanel at={[0, 2.2, 0.12]} size={[1.8, 0.16, 0.12]} color={i % 2 ? palette.rose : palette.gold} />
    </group>)}
    {[-1, 1].map((side) => <group key={side} position={[side * 11, 0, -2]}>
      {[0, 1, 2].map((i) => <Box key={i} at={[0, 1 + i * 0.55, 0]} size={[4, 0.3, 13]} color={i % 2 ? palette.white : palette.metal} />)}
    </group>)}
    <VariantRoof variant={variant} y={16} palette={palette} />
  </group>;
}

function AnimeDistrict({ palette, variant, detail }: { palette: StudioPalette; variant: number; detail: number }) {
  const tiers = Array.from({ length: Math.max(3, Math.round(5 * detail)) }, (_, i) => i);
  return <group>
    {tiers.map((i) => {
      const y = 1.1 + i * 2.5, span = 15 - i * 2.7;
      return <group key={i}>
        <Box at={[0, y, 2]} size={[span * 0.78, 2.2, span * 0.72]} color={i % 2 ? palette.rose : palette.white} castShadow />
        <mesh position={[0, y + 1.32, 2]} rotation-y={Math.PI / 4}><coneGeometry args={[span * 0.72, 1.25, 4]} /><meshStandardMaterial color={i % 2 ? palette.gold : palette.metal} metalness={0.35} /></mesh>
      </group>;
    })}
    <Box at={[0, 1.8, -9]} size={[21, 0.5, 0.6]} color={palette.rose} />
    {[-8, -2.7, 2.7, 8].map((x) => <Column key={x} at={[x, 2.3, -9]} height={4.6} radius={0.22} color={palette.rose} />)}
    <Box at={[0, 4.7, -9]} size={[21, 0.5, 0.8]} color={palette.rose} />
    <VariantRoof variant={variant} y={14.2} palette={palette} />
  </group>;
}

function NatureDistrict({ palette, variant, detail }: { palette: StudioPalette; variant: number; detail: number }) {
  const ribs = Array.from({ length: Math.max(5, Math.round(12 * detail)) }, (_, i) => i);
  return <group>
    <Box at={[0, 2.6, 2]} size={[22, 5.2, 17]} color={palette.grass} castShadow />
    <mesh position={[0, 5.2, 2]}><sphereGeometry args={[11, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color={palette.cyan} transparent opacity={0.24} roughness={0.18} metalness={0.15} side={THREE.DoubleSide} /></mesh>
    {ribs.map((i) => {
      const angle = Math.PI * i / Math.max(1, ribs.length - 1);
      return <mesh key={i} position={[0, 5.2, 2]} rotation-y={angle}>
        <torusGeometry args={[10.8, 0.12, 6, 24, Math.PI]} />
        <meshStandardMaterial color={palette.white} metalness={0.35} roughness={0.28} />
      </mesh>;
    })}
    {[-1, 1].map((side) => <group key={side} position={[side * 7, 0, 2]}>
      <Column at={[0, 4, 0]} height={8} radius={0.14} color={palette.metal} />
      <mesh position={[0, 1.2, 0]}><sphereGeometry args={[2.5, 12, 8]} /><meshStandardMaterial color={side < 0 ? palette.mint : palette.grass} roughness={0.9} /></mesh>
    </group>)}
    <VariantRoof variant={variant} y={16.5} palette={palette} />
  </group>;
}

function CreationDistrict({ palette, variant, detail }: { palette: StudioPalette; variant: number; detail: number }) {
  const stacks = Array.from({ length: Math.max(2, Math.round(5 * detail)) }, (_, i) => i);
  return <group>
    <Box at={[0, 4, 2]} size={[21, 8, 15]} color={palette.stone} castShadow />
    {[-8, -4, 0, 4, 8].map((x, i) => <mesh key={x} position={[x, 8.9, 2]} rotation-z={i % 2 ? 0.22 : -0.22}>
      <boxGeometry args={[4.2, 1, 16]} /><meshStandardMaterial color={i % 2 ? palette.white : palette.metal} metalness={0.35} />
    </mesh>)}
    {stacks.map((i) => <group key={i} position={[-8 + i * 4, 0, -8]}>
      <mesh position={[0, 7 + (i % 2) * 2, 0]}><cylinderGeometry args={[0.85, 0.55, 4 + (i % 2) * 2, 10]} /><meshStandardMaterial color={palette.ink} metalness={0.45} /></mesh>
      <GlowPanel at={[0, 9 + (i % 2) * 2, 0]} size={[1, 0.22, 1]} color={i % 2 ? palette.gold : palette.cyan} />
    </group>)}
    <Column at={[11.8, 8, 1]} height={16} radius={0.18} color={palette.gold} />
    <Box at={[10.2, 15.8, 1]} size={[4, 0.28, 0.28]} color={palette.metal} />
    <Box at={[13.4, 15.8, 1]} size={[0.28, 3.4, 0.28]} color={palette.metal} />
    <VariantRoof variant={variant} y={10.2} palette={palette} />
  </group>;
}

function Landmark({ id, palette, variant, detail }: { id: DistrictId; palette: StudioPalette; variant: number; detail: number }) {
  const props = { palette, variant, detail };
  switch (id) {
    case "gaming": return <ArcadeDistrict {...props} />;
    case "cinema": return <CinemaDistrict {...props} />;
    case "music": return <MusicDistrict {...props} />;
    case "sport": return <SportDistrict {...props} />;
    case "pets": return <PetsDistrict {...props} />;
    case "exploration": return <ExplorationDistrict {...props} />;
    case "racing": return <RacingDistrict {...props} />;
    case "anime": return <AnimeDistrict {...props} />;
    case "nature": return <NatureDistrict {...props} />;
    case "creation": return <CreationDistrict {...props} />;
  }
}

function BuildingWindows({ width, height, color }: { width: number; height: number; color: string }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const windows = useMemo(() => {
    const columns = Math.max(2, Math.min(4, Math.floor(width / 2.6)));
    const rows = Math.max(1, Math.min(5, Math.floor(height / 3.2)));
    return Array.from({ length: columns * rows }, (_, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      return {
        x: (column - (columns - 1) / 2) * (width / (columns + 1)),
        y: 1.7 + row * Math.max(2.1, (height - 3.4) / Math.max(1, rows - 1)),
      };
    });
  }, [height, width]);

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    windows.forEach((window, index) => {
      dummy.position.set(window.x, window.y, 3.57);
      dummy.scale.set(0.72, 0.9, 0.06);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [windows]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, windows.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.16} roughness={0.38} />
    </instancedMesh>
  );
}

function DistrictFabric({ id, palette, detail }: { id: DistrictId; palette: StudioPalette; detail: number }) {
  const buildings = useMemo(() => Array.from({ length: Math.max(2, Math.round(4 * detail)) }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const row = Math.floor(i / 2);
    const width = 5.5 + (i % 3) * 1.4;
    const height = 5 + ((i * 7) % 4) * 1.8;
    return { x: side * (13.5 + row * 4.5), z: -6 + row * 11, width, height, color: (i + DISTRICTS.findIndex((d) => d.id === id)) % 2 ? palette.white : palette.stone };
  }), [detail, id, palette.stone, palette.white]);

  return <group>
    {buildings.map((building, i) => <group key={`${id}-block-${i}`} position={[building.x, 0, building.z]}>
      <Box at={[0, building.height / 2, 0]} size={[building.width, building.height, 7]} color={building.color} castShadow />
      <Box at={[0, building.height + 0.35, 0]} size={[building.width + 0.6, 0.7, 7.6]} color={palette.metal} />
      <BuildingWindows width={building.width} height={building.height} color={i % 2 ? palette.gold : palette.cyan} />
    </group>)}
  </group>;
}

type Visitor = { phase: number; radius: number; pace: number };

function DistrictVisitors({ palette, count, animate }: { palette: StudioPalette; count: number; animate: boolean }) {
  const bodies = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const visitors = useMemo<Visitor[]>(
    () => Array.from({ length: count }, (_, index) => ({
      phase: index * Math.PI * 2 / count,
      radius: 11 + (index % 3) * 2.2,
      pace: 0.1 + (index % 4) * 0.018,
    })),
    [count],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const updateVisitors = useCallback((time: number) => {
    const bodyMesh = bodies.current;
    const headMesh = heads.current;
    if (!bodyMesh || !headMesh) return;
    visitors.forEach((visitor, index) => {
      const angle = visitor.phase + time * visitor.pace;
      const x = Math.cos(angle) * visitor.radius;
      const z = Math.sin(angle) * visitor.radius + 2;
      dummy.position.set(x, 0.88, z);
      dummy.rotation.set(0, -angle + Math.PI / 2, 0);
      dummy.scale.set(0.82, 0.92, 0.68);
      dummy.updateMatrix();
      bodyMesh.setMatrixAt(index, dummy.matrix);
      dummy.position.set(x, 1.72 + Math.sin(angle * 2) * 0.025, z);
      dummy.scale.setScalar(0.34);
      dummy.updateMatrix();
      headMesh.setMatrixAt(index, dummy.matrix);
    });
    bodyMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
  }, [dummy, visitors]);

  useEffect(() => {
    const bodyMesh = bodies.current;
    const headMesh = heads.current;
    if (!bodyMesh || !headMesh) return;
    const outfits = [palette.cyan, palette.rose, palette.gold, palette.mint, palette.metal];
    visitors.forEach((_, index) => {
      bodyMesh.setColorAt(index, new THREE.Color(outfits[index % outfits.length]));
      headMesh.setColorAt(index, new THREE.Color([palette.skin, palette.skinLight, palette.skinWarm, palette.skinDeep][index % 4]));
    });
    if (bodyMesh.instanceColor) bodyMesh.instanceColor.needsUpdate = true;
    if (headMesh.instanceColor) headMesh.instanceColor.needsUpdate = true;
    updateVisitors(0);
  }, [palette, updateVisitors, visitors]);

  useFrame(({ clock }) => {
    if (animate) updateVisitors(clock.elapsedTime);
  });

  return (
    <group>
      <instancedMesh ref={bodies} args={[undefined, undefined, count]} frustumCulled={false}>
        <capsuleGeometry args={[0.45, 0.72, 3, 7]} />
        <meshStandardMaterial roughness={0.76} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, count]} frustumCulled={false}>
        <sphereGeometry args={[0.5, 10, 8]} />
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>
    </group>
  );
}

function VariantPavilions({ palette, selectedVersion }: { palette: StudioPalette; selectedVersion: number }) {
  return <group>
    {Array.from({ length: 5 }, (_, index) => {
      const version = index + 1;
      const x = (index - 2) * 7.5;
      const selected = version === selectedVersion;
      return <group key={version} position={[x, 0, 20]}>
        <Box at={[0, 0.22, 0]} size={[5.2, 0.44, 5.4]} color={selected ? palette.gold : palette.stone} />
        <Box at={[0, 1.65, 0]} size={[3.8, 2.4, 3.8]} color={selected ? palette.white : palette.metal} castShadow />
        {[-1, 1].map((side) => <Column key={side} at={[side * 1.5, 1.35, 1.55]} height={2.25} radius={0.1} color={palette.cyan} />)}
        <group position={[0, 2.45, 0]} scale={0.28}>
          <VariantRoof variant={version} y={0} palette={palette} />
        </group>
        <GlowPanel at={[0, 2.95, 1.96]} size={[1.5, 0.16, 0.1]} color={selected ? palette.gold : palette.rose} />
      </group>;
    })}
  </group>;
}

function District({ district, palette, selected, version, detail, animate, onSelectCategory }: {
  district: District; palette: StudioPalette; selected: boolean; version: number; detail: number; animate: boolean; onSelectCategory?: (id: string) => void;
}) {
  const variant = selected ? THREE.MathUtils.clamp(Math.trunc(version), 1, 5) : 0;
  return <group
    position={getDistrictCenter(district.angle)}
    rotation-y={(district.angle + 180) * Math.PI / 180}
    onClick={onSelectCategory ? (event) => {
      event.stopPropagation();
      onSelectCategory(district.id);
    } : undefined}
  >
    <mesh position={[0, -0.205, 0]} receiveShadow>
      <boxGeometry args={[48, 0.15, 52]} />
      <meshStandardMaterial color={palette.joint} roughness={0.88} />
    </mesh>
    <mesh position={[0, -0.02, 0]} receiveShadow>
      <boxGeometry args={[46, 0.22, 50]} />
      <meshStandardMaterial color={selected ? palette.white : palette.stone} roughness={0.82} />
    </mesh>
    <mesh position={[0, 0.105, 0]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[11.5, 12.2, 40]} />
      <meshStandardMaterial color={selected ? palette.gold : palette.metal} metalness={0.45} roughness={0.34} />
    </mesh>
    <DistrictFabric id={district.id} palette={palette} detail={detail} />
    <Landmark id={district.id} palette={palette} variant={variant} detail={detail} />
    <VariantPavilions palette={palette} selectedVersion={selected ? variant : 0} />
    <DistrictVisitors palette={palette} count={selected ? 2 : Math.max(2, Math.round(3 * detail))} animate={animate} />
    {selected && <StudioPeople count={3} audioLinked={false} palette={palette} variant={version} animate={animate} living />}
    <group position={[0, 0, -18]}>
      {[-4, 4].map((x) => <Column key={x} at={[x, 2, 0]} height={4} radius={0.18} color={palette.metal} />)}
      <Box at={[0, 4.15, 0]} size={[8.5, 0.22, 0.4]} color={selected ? palette.gold : palette.white} />
    </group>
  </group>;
}

function CityRoads({ palette, districts }: { palette: StudioPalette; districts: District[] }) {
  const avenueSegments = useMemo(() => districts.map(({ id, angle }) => {
    const radians = angle * Math.PI / 180;
    const length = ROAD_END - ROAD_START;
    const centerRadius = (ROAD_END + ROAD_START) / 2;
    const yaw = radians;
    const x = Math.sin(radians) * centerRadius;
    const z = Math.cos(radians) * centerRadius;
    return { id, x, z, yaw, length };
  }), [districts]);
  return <group>
    <IslandTerrain palette={palette} />
    {avenueSegments.map((road) => <group key={road.id} position={[road.x, -0.04, road.z]} rotation-y={road.yaw}>
      <Box at={[0, 0, 0]} size={[8, 0.14, road.length]} color={palette.ink} roughness={0.92} />
      <Box at={[-5.5, 0.01, 0]} size={[2.2, 0.16, road.length]} color={palette.stone} />
      <Box at={[5.5, 0.01, 0]} size={[2.2, 0.16, road.length]} color={palette.stone} />
      {Array.from({ length: 2 }, (_, i) => <Box key={i} at={[0, 0.09, -road.length / 4 + i * road.length / 2]} size={[0.18, 0.025, 2.7]} color={palette.white} />)}
    </group>)}
    {[-1, 1].map((side) => <group key={side}>
      <Box at={[side * 94, 0, 11.2]} size={[28, 0.14, 4.6]} color={palette.ink} roughness={0.92} />
      <Box at={[side * 94, 0.01, 7.8]} size={[28, 0.16, 1.8]} color={palette.stone} />
      <Box at={[side * 94, 0.01, 14.6]} size={[28, 0.16, 1.8]} color={palette.stone} />
      {[-17.9, -16.5].map((z) => <Box key={z} at={[side * 94, 0.05, z]} size={[28, 0.1, 0.1]} color={palette.metal} metalness={0.85} />)}
    </group>)}
    <mesh position={[0, 0.015, 0]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[RING_RADIUS - 3, RING_RADIUS + 3, 160]} />
      <meshStandardMaterial color={palette.ink} roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.025, 0]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[RING_RADIUS - 0.18, RING_RADIUS + 0.18, 160]} />
      <meshStandardMaterial color={palette.white} roughness={0.75} />
    </mesh>
    {[107.1, 108.9].map((radius) => <mesh key={radius} position={[0, 0.06, 0]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[radius - 0.09, radius + 0.09, 160]} />
      <meshStandardMaterial color={palette.metal} metalness={0.82} roughness={0.28} />
    </mesh>)}
    <mesh position={[0, 0.005, 0]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[RING_RADIUS - 7, RING_RADIUS - 4, 160]} />
      <meshStandardMaterial color={palette.stone} roughness={0.88} />
    </mesh>
    <mesh position={[0, 0.005, 0]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[RING_RADIUS + 4, RING_RADIUS + 7, 160]} />
      <meshStandardMaterial color={palette.stone} roughness={0.88} />
    </mesh>
  </group>;
}

function MovingShuttle({ palette, animate }: { palette: StudioPalette; animate: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const time = useRef(0);
  useFrame((_, delta) => {
    if (!animate || !ref.current) return;
    time.current += Math.min(delta, 0.05) * 0.075;
    const angle = time.current % (Math.PI * 2);
    ref.current.position.set(Math.sin(angle) * RING_RADIUS, 0.08, Math.cos(angle) * RING_RADIUS);
    ref.current.rotation.y = angle;
  });
  return <group ref={ref} position={[0, 0.08, RING_RADIUS]}>
    <Box at={[0, 0.8, 0]} size={[2.8, 1.3, 4.8]} color={palette.white} castShadow />
    <Box at={[0, 0.92, 0]} size={[2.86, 0.52, 4.15]} color={palette.white} roughness={0.34} />
    <Box at={[0, 0.82, 2.43]} size={[2.2, 0.62, 0.08]} color={palette.cyan} metalness={0.25} />
    <Box at={[0, 0.2, 0]} size={[2.2, 0.22, 4]} color={palette.rose} />
    {[-1, 1].map((side) => <group key={side}>
      <Box at={[side * 1.42, 1.04, -0.3]} size={[0.08, 0.52, 2.7]} color={palette.cyan} roughness={0.18} metalness={0.2} />
      {[-1.45, 1.45].map((wheel) => <mesh key={wheel} position={[side * 1.35, 0.25, wheel]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.29, 0.29, 0.16, 12]} />
        <meshStandardMaterial color={palette.ink} roughness={0.7} />
      </mesh>)}
    </group>)}
    <Box at={[-0.72, 1.48, 2.46]} size={[0.26, 0.18, 0.08]} color={palette.gold} />
    <Box at={[0.72, 1.48, 2.46]} size={[0.26, 0.18, 0.08]} color={palette.gold} />
  </group>;
}

function Harbor({ palette, animate }: { palette: StudioPalette; animate: boolean }) {
  const boat = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!animate || !boat.current) return;
    const time = clock.elapsedTime;
    boat.current.position.set(Math.sin(time * 0.12) * 3.2, -3.05 + Math.sin(time * 0.9) * 0.09, -49 + Math.cos(time * 0.12) * 2.5);
    boat.current.rotation.y = 0.16 + Math.sin(time * 0.12) * 0.08;
  });

  return <group position={[0, 0, -232]}>
    <Box at={[0, -1.82, -5]} size={[86, 3.75, 4]} color={palette.stone} castShadow />
    <Box at={[0, 0.04, 25]} size={[84, 0.22, 16]} color={palette.gold} />
    <Box at={[0, 0.2, 21]} size={[14, 0.18, 11]} color={palette.white} />
    {Array.from({ length: 7 }, (_, index) => (
      <Box
        key={`harbor-step-${index}`}
        at={[0, 0.08 - index * 0.48, 17 - index * 6]}
        size={[12, 0.28, 7]}
        color={index % 2 ? palette.stone : palette.metal}
      />
    ))}
    <Box at={[0, -3.05, -31]} size={[20, 0.42, 12]} color={palette.stone} castShadow />
    <Box at={[0, -3.34, -54]} size={[13, 0.35, 32]} color={palette.gold} castShadow />
    {[-7.5, 7.5].map((x) => <group key={`pier-${x}`}>
      <Box at={[x, -3.05, -39]} size={[0.34, 0.28, 19]} color={palette.metal} />
      {[-35, -44, -55, -66].map((z) => <Column key={z} at={[x, -5.15, z]} height={2.9} radius={0.3} color={palette.ink} />)}
      <Column at={[x, -3.05, -66]} height={0.9} radius={0.62} color={palette.gold} />
    </group>)}
    <group position={[23, 0.2, 19]}>
      <Box at={[0, 2.1, 0]} size={[13, 4.2, 9]} color={palette.white} castShadow />
      <Box at={[0, 4.35, 0]} size={[14, 0.4, 10]} color={palette.rose} />
      <Box at={[0, 2.15, 4.58]} size={[5.2, 1.8, 0.14]} color={palette.cyan} roughness={0.2} />
      <Box at={[-4.5, 2.1, 4.58]} size={[2.1, 2.6, 0.14]} color={palette.metal} />
      <Box at={[4.5, 2.1, 4.58]} size={[2.1, 2.6, 0.14]} color={palette.metal} />
      <Box at={[0, 4.7, 0]} size={[1.8, 0.3, 1.8]} color={palette.gold} />
    </group>
    <group position={[16, -3.05, -27]}>
      <Column at={[0, 3.5, 0]} height={7} radius={0.32} color={palette.metal} />
      <Box at={[0, 7.1, 0]} size={[13, 0.42, 0.5]} color={palette.gold} />
      <Box at={[5.6, 5.2, 0]} size={[0.38, 4.2, 0.38]} color={palette.metal} />
      <Box at={[13, -0.45, -8]} size={[6, 1.2, 7]} color={palette.rose} />
      <Box at={[13, -0.45, -1]} size={[6, 1.2, 7]} color={palette.cyan} />
    </group>
    <group ref={boat} position={[0, -3.05, -49]}>
      <mesh position={[0, 0.27, 0]} scale={[3.5, 0.46, 1.28]} castShadow>
        <sphereGeometry args={[1, 16, 10]} />
        <meshStandardMaterial color={palette.rose} metalness={0.28} roughness={0.35} />
      </mesh>
      <Box at={[0, 0.58, 0]} size={[5.3, 0.18, 2.2]} color={palette.white} />
      <Box at={[0, 1.12, -0.32]} size={[2.6, 0.92, 1.72]} color={palette.white} castShadow />
      <Box at={[0, 1.13, 0.56]} size={[1.8, 0.46, 0.1]} color={palette.cyan} roughness={0.2} />
      <Box at={[-1.85, 0.9, 0.04]} size={[0.12, 0.45, 1.2]} color={palette.gold} />
      <Box at={[1.85, 0.9, 0.04]} size={[0.12, 0.45, 1.2]} color={palette.gold} />
      <Column at={[0, 1.95, -0.55]} height={0.9} radius={0.07} color={palette.gold} />
    </group>
    {[-29, -21, 21, 29].map((x) => <group key={`mooring-${x}`} position={[x, -3.15, -33]}>
      <Column at={[0, 0.7, 0]} height={1.4} radius={0.34} color={palette.ink} />
      <mesh position={[0, 1.5, 0]}><torusGeometry args={[0.42, 0.12, 8, 18]} /><meshStandardMaterial color={palette.rose} /></mesh>
    </group>)}
  </group>;
}

export function CentralWorldDistricts({ activeCategory, version, palette, animate, detailScale = 1, onSelectCategory }: Props) {
  const detail = THREE.MathUtils.clamp(detailScale, 0, 1);
  const [stationReady, setStationReady] = useState(false);
  const districts = useMemo(() => DISTRICTS, []);
  const districtPalettes = useMemo(
    () => new Map(districts.map((district) => [district.id, getDistrictPalette(palette, district.id)])),
    [districts, palette],
  );
  const activePalette = districtPalettes.get(activeCategory as DistrictId) ?? palette;

  useEffect(() => {
    const timer = window.setTimeout(() => setStationReady(true), 400);
    return () => window.clearTimeout(timer);
  }, []);

  return <group>
    <Ocean tod={0.5} qualityBoost={detail > 0.85} animate={animate} />
    <Foam position={[0, 0, -ISLAND_RADIUS]} qualityBoost={detail > 0.85} animate={animate} />
    <SkyDome palette={activePalette} />
    <MovingClouds palette={activePalette} animate={animate} />
    <CityRoads palette={activePalette} districts={districts} />
    <Harbor palette={activePalette} animate={animate} />
    {stationReady && (
      <Suspense fallback={null}>
        <FerryTrainCityPlaza
          night={false}
          position={[0, -0.73, 65]}
          scale={[0.65, 0.65, 0.65]}
          isMobile={detail < 0.68}
          compactScene={detail < 0.9}
          animationsEnabled={false}
        />
      </Suspense>
    )}
    {districts.map((district) => <District
      key={district.id}
      district={district}
      palette={districtPalettes.get(district.id) ?? palette}
      selected={district.id === activeCategory}
      version={version}
      detail={detail}
      animate={animate}
      onSelectCategory={onSelectCategory}
    />)}
    <MovingShuttle palette={activePalette} animate={animate} />
  </group>;
}
