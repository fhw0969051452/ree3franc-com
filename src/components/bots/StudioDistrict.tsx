import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { ErrorBoundary } from "react-error-boundary";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { StudioPalette } from "./studioPalette";
import { BENCH_SPOTS } from "./studioMotion";
import race from "@/assets/studio-district/race.asset.json";
import sedan from "@/assets/studio-district/sedan-sports.asset.json";
import suv from "@/assets/studio-district/suv.asset.json";
import bench from "@/assets/studio-district/bench.asset.json";
const districtAssets: Record<string, { url: string }> = { race, "sedan-sports": sedan, suv, bench };

function DistrictModel({ name, at, length, height, depth, yaw = 0 }: { name: string; at: [number, number, number]; length: number; height?: number; depth?: number; yaw?: number }) {
  const { scene } = useGLTF(districtAssets[name].url);
  const model = useMemo(() => {
    const object = scene.clone(true);
    const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
    const scale = length / Math.max(size.x, size.z, .001);
    object.scale.set(scale, height ? height / Math.max(size.y, .001) : scale, depth ? depth / Math.max(size.z, .001) : scale);
    const bounds = new THREE.Box3().setFromObject(object);
    const center = bounds.getCenter(new THREE.Vector3());
    object.position.set(-center.x, -bounds.min.y, -center.z);
    object.traverse(child => { if (child instanceof THREE.Mesh) { child.castShadow = true; child.receiveShadow = true; } });
    return object;
  }, [scene, length, height, depth]);
  return <group position={at} rotation-y={yaw}><primitive object={model} /></group>;
}

function OptionalDistrictModel(props: React.ComponentProps<typeof DistrictModel>) {
  return <ErrorBoundary fallback={null}><DistrictModel {...props} /></ErrorBoundary>;
}

function FountainJets({ palette }: { palette: StudioPalette }) {
  const drops = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const time = useRef(0);
  useFrame((_, delta) => {
    time.current += Math.min(delta, .05);
    const mesh = drops.current;
    if (!mesh) return;
    for (let i = 0; i < 96; i++) {
      const arc = (i % 8) * Math.PI / 4;
      const flight = (time.current * .6 + Math.floor(i / 8) / 12) % 1;
      const radius = flight * 1.8;
      dummy.position.set(Math.sin(arc) * radius, .54 + Math.sin(flight * Math.PI) * 1.8, -8 + Math.cos(arc) * radius);
      dummy.scale.set(.025, .055, .025); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={drops} args={[undefined, undefined, 96]} frustumCulled={false}><sphereGeometry args={[1, 6, 4]} /><meshStandardMaterial color={palette.cyan} emissive={palette.cyan} emissiveIntensity={.2} metalness={.4} roughness={.15} /></instancedMesh>;
}

export function StudioDistrict({ palette }: { palette: StudioPalette }) {
  const asphalt = useMemo(() => {
    const data = new Uint8Array(128 * 128 * 4);
    const base = new THREE.Color(palette.ink), light = new THREE.Color(palette.metal);
    for (let i = 0; i < 128 * 128; i++) {
      const color = base.clone().lerp(light, .07 + ((i * 137) % 71) / 500);
      data[i * 4] = color.r * 255; data[i * 4 + 1] = color.g * 255; data[i * 4 + 2] = color.b * 255; data[i * 4 + 3] = 255;
    }
    const map = new THREE.DataTexture(data, 128, 128); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(4, 8); map.needsUpdate = true;
    return map;
  }, [palette]);
  const parkingMarks = useMemo(() => {
    const shapes: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const g = new THREE.BoxGeometry(3.8, .015, .055); g.translate(side * 9, -.018, 4 - i * 2.7); shapes.push(g);
    }
    const result = mergeGeometries(shapes); shapes.forEach(g => g.dispose()); return result;
  }, []);
  useEffect(() => () => { asphalt.dispose(); parkingMarks?.dispose(); }, [asphalt, parkingMarks]);
  return <group>
    {[-1, 1].map(side => <mesh key={side} position={[side * 9, -.03, -1.5]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[4.5, 13]} /><meshStandardMaterial map={asphalt} roughness={.94} /></mesh>)}
    {parkingMarks && <mesh geometry={parkingMarks}><meshStandardMaterial color={palette.white} roughness={.8} /></mesh>}
    <FountainJets palette={palette} />
    <Suspense fallback={null}>
      <OptionalDistrictModel name="race" at={[-9, 0, 1]} length={3.7} yaw={Math.PI / 2} />
      <OptionalDistrictModel name="sedan-sports" at={[9, 0, 1]} length={3.8} yaw={-Math.PI / 2} />
      <OptionalDistrictModel name="suv" at={[9, 0, -4.4]} length={3.8} yaw={-Math.PI / 2} />
      {BENCH_SPOTS.map((spot, index) => <OptionalDistrictModel key={index} name="bench" at={[spot.x, .08, spot.z]} length={2.6} height={1.05} depth={.75} yaw={spot.facing + Math.PI} />)}
    </Suspense>
  </group>;
}