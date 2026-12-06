import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { StudioPalette } from "./studioPalette";
import { CITY_SPOTS } from "./studioMotion";

/** Public & private hub around the studio: sky, clouds, towers, gardens, transit, shops, food, wardrobe and traffic. Procedural, offline. */
type Box = { p: [number, number, number]; s: [number, number, number]; r?: number };
function Boxes({ items, color, emissive, intensity = .8, metal = .1, rough = .55, map, shape = "box" }: { items: Box[]; color: string; emissive?: string; intensity?: number; metal?: number; rough?: number; map?: THREE.Texture; shape?: "box" | "sphere" | "cylinder" }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const mesh = ref.current; if (!mesh) return;
    const d = new THREE.Object3D();
    items.forEach((it, i) => { d.position.set(...it.p); d.scale.set(...it.s); d.rotation.set(0, it.r ?? 0, 0); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); });
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow={false} receiveShadow>
    {shape === "sphere" ? <sphereGeometry args={[1, 12, 8]} /> : shape === "cylinder" ? <cylinderGeometry args={[.5, .5, 1, 12]} /> : <boxGeometry args={[1, 1, 1]} />}
    <meshStandardMaterial color={color} map={map} emissive={emissive ?? "#000"} emissiveMap={emissive ? map : undefined} emissiveIntensity={emissive ? intensity : 0} metalness={metal} roughness={rough} />
  </instancedMesh>;
}

function useCanvas(draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, w = 256, h = 64, deps: unknown[] = []) {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d"); if (ctx) draw(ctx, w, h);
    const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function Sign({ text, at, color, width = 2.4, yaw = 0 }: { text: string; at: [number, number, number]; color: string; width?: number; yaw?: number }) {
  const tex = useCanvas((c, w, h) => {
    c.fillStyle = "#0b0b10"; c.fillRect(0, 0, w, h);
    c.strokeStyle = color; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = "#fff"; c.shadowColor = color; c.shadowBlur = 14; c.font = "bold 38px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, w / 2, h / 2 + 2);
  }, 256, 64, [text, color]);
  return <mesh position={at} rotation-y={yaw}><planeGeometry args={[width, width / 4]} /><meshStandardMaterial map={tex} emissive="#fff" emissiveMap={tex} emissiveIntensity={1.1} toneMapped={false} side={THREE.DoubleSide} /></mesh>;
}

function Sky({ palette }: { palette: StudioPalette }) {
  const material = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(palette.rose).lerp(new THREE.Color("#ffffff"), .35) }, mid: { value: new THREE.Color(palette.gold).lerp(new THREE.Color("#ffffff"), .55) }, bottom: { value: new THREE.Color(palette.white) } },
    vertexShader: "varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 v; void main(){ float h = clamp(v.y,0.,1.); vec3 c = mix(bottom, mid, smoothstep(0.,.18,h)); c = mix(c, top, smoothstep(.18,.8,h)); gl_FragColor = vec4(c,1.); }",
  }), [palette]);
  useEffect(() => () => material.dispose(), [material]);
  return <mesh material={material}><sphereGeometry args={[150, 32, 16]} /></mesh>;
}

function Clouds() {
  const ref = useRef<THREE.Group>(null);
  const puffs = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ x: -90 + i * 13, y: 26 + (i * 7) % 12, z: -60 - (i * 17) % 40, s: 3 + i % 4 })), []);
  useFrame((_, d) => { if (ref.current) ref.current.children.forEach((c, i) => { c.position.x += Math.min(d, .05) * (.6 + i % 3 * .25); if (c.position.x > 95) c.position.x = -95; }); });
  return <group ref={ref}>{puffs.map((p, i) => <group key={i} position={[p.x, p.y, p.z]}>
    {[[0, 0, 0, 1.4], [1.6, -.3, .3, 1], [-1.5, -.2, -.2, 1.1], [.6, .6, 0, 1], [-.5, .5, .4, .9]].map(([x, y, z, k], j) => <mesh key={j} position={[x * p.s * .7, y * p.s * .5, z * p.s]} scale={[p.s * k, p.s * k * .62, p.s * k * .8]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#ffffff" roughness={1} emissive="#ffffff" emissiveIntensity={.35} transparent opacity={.92} /></mesh>)}
  </group>)}</group>;
}

function Train({ palette }: { palette: StudioPalette }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, d) => {
    t.current += Math.min(d, .05);
    // Arrives, waits 10 s at the platform, leaves; 40 s loop.
    const c = t.current % 40;
    const x = c < 8 ? -70 + 70 * (1 - Math.pow(1 - c / 8, 2)) : c < 18 ? 0 : 70 * Math.pow((c - 18) / 8, 2);
    if (ref.current) ref.current.position.x = Math.min(x, 90);
  });
  return <group ref={ref} position={[0, 0, CITY_SPOTS.train.z - 2.4]}>
    {[-1.5, -.5, .5, 1.5].map(k => <group key={k} position={[k * 6.2, 0, 0]}>
      <mesh position={[0, 1.55, 0]} castShadow><boxGeometry args={[6, 2.6, 2.6]} /><meshStandardMaterial color={palette.white} metalness={.5} roughness={.25} /></mesh>
      <mesh position={[0, 1.9, 1.31]}><boxGeometry args={[5.4, .8, .02]} /><meshStandardMaterial color={palette.ink} emissive={palette.gold} emissiveIntensity={.5} /></mesh>
      <mesh position={[0, .9, 1.31]}><boxGeometry args={[6, .12, .02]} /><meshStandardMaterial color={palette.rose} emissive={palette.rose} emissiveIntensity={1} toneMapped={false} /></mesh>
    </group>)}
  </group>;
}

function Traffic({ palette }: { palette: StudioPalette }) {
  const truck = useRef<THREE.Group>(null), moto = useRef<THREE.Group>(null), quad = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, d) => {
    t.current += Math.min(d, .05);
    const lap = (v: number, len: number) => ((v % len) + len) % len - len / 2;
    if (truck.current) truck.current.position.x = lap(t.current * 4, 80);
    if (moto.current) moto.current.position.x = -lap(t.current * 9 + 20, 80);
    if (quad.current) { quad.current.position.z = lap(t.current * 3, 30) - 2; }
  });
  const wheel = (x: number, z: number, r = .38) => <mesh key={`${x}${z}`} position={[x, r, z]} rotation-x={Math.PI / 2}><cylinderGeometry args={[r, r, .25, 14]} /><meshStandardMaterial color={palette.ink} roughness={.9} /></mesh>;
  return <group>
    <group ref={truck} position={[0, 0, 10.2]}>
      <mesh position={[-.6, 1.5, 0]} castShadow><boxGeometry args={[3.6, 2.4, 2]} /><meshStandardMaterial color={palette.white} roughness={.4} /></mesh>
      <mesh position={[1.75, 1.05, 0]}><boxGeometry args={[1.2, 1.5, 1.9]} /><meshStandardMaterial color={palette.rose} roughness={.3} metalness={.3} /></mesh>
      <mesh position={[2.36, 1.35, 0]}><boxGeometry args={[.02, .6, 1.6]} /><meshStandardMaterial color={palette.ink} metalness={.8} roughness={.1} /></mesh>
      {[-1.6, .2, 1.8].flatMap(x => [wheel(x, .95), wheel(x, -.95)])}
    </group>
    <group ref={moto} position={[0, 0, 12.2]} rotation-y={Math.PI}>
      {wheel(-.65, 0, .32)}{wheel(.65, 0, .32)}
      <mesh position={[0, .62, 0]}><boxGeometry args={[1.1, .3, .28]} /><meshStandardMaterial color={palette.gold} metalness={.6} roughness={.25} /></mesh>
      <mesh position={[.55, .95, 0]}><boxGeometry args={[.06, .5, .6]} /><meshStandardMaterial color={palette.metal} metalness={.8} /></mesh>
      <mesh position={[-.1, 1.15, 0]}><sphereGeometry args={[.2, 12, 8]} /><meshStandardMaterial color={palette.rose} metalness={.4} roughness={.2} /></mesh>
      <mesh position={[-.1, .82, 0]}><capsuleGeometry args={[.14, .35, 3, 8]} /><meshStandardMaterial color={palette.ink} /></mesh>
    </group>
    <group ref={quad} position={[18.6, 0, 0]}>
      {wheel(-.55, .5, .3)}{wheel(-.55, -.5, .3)}{wheel(.55, .5, .3)}{wheel(.55, -.5, .3)}
      <mesh position={[0, .62, 0]}><boxGeometry args={[.6, .35, 1.3]} /><meshStandardMaterial color={palette.mint} roughness={.35} /></mesh>
      <mesh position={[0, .95, .45]}><boxGeometry args={[.8, .05, .05]} /><meshStandardMaterial color={palette.metal} metalness={.8} /></mesh>
    </group>
  </group>;
}

export function StudioCity({ palette }: { palette: StudioPalette }) {
  const windows = useCanvas((c, w, h) => {
    c.fillStyle = "#e9e4ee"; c.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 16) for (let x = 6; x < w; x += 14) {
      const lit = ((x * 7 + y * 13) % 11) < 6;
      c.fillStyle = lit ? ["#ffe6a8", "#ffd1e8", "#fff5d6"][(x + y) % 3] : "#3a3442"; c.fillRect(x, y, 8, 10);
    }
  }, 128, 256);
  useEffect(() => { windows.wrapS = windows.wrapT = THREE.RepeatWrapping; }, [windows]);
  const { towers, trees, foliage, hedges, lamps, flowers } = useMemo(() => {
    const towers: Box[] = [], trees: Box[] = [], foliage: Box[] = [], hedges: Box[] = [], lamps: Box[] = [], flowers: Box[] = [];
    for (let i = 0; i < 26; i++) {
      const a = -Math.PI * .95 + (i / 25) * Math.PI * 1.9, r = 36 + (i * 13) % 14;
      const x = Math.sin(a) * r, z = -Math.cos(a) * r * .8 - 6;
      if (z > 4) continue;
      towers.push({ p: [x, 0, z], s: [5 + i % 4, 10 + (i * 7) % 22, 5 + (i * 3) % 4], r: -a });
    }
    for (const t of towers) t.p[1] = t.s[1] / 2;
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? -1 : 1, x = side * (20.5 + (i % 3) * 1.6), z = -16 + Math.floor(i / 2) * 2.7;
      trees.push({ p: [x, 1.1, z], s: [.22, 2.2, .22] }); foliage.push({ p: [x, 2.9 + (i % 3) * .2, z], s: [1.2 + i % 2 * .3, 1.4, 1.2] });
      flowers.push({ p: [x + side * .9, .15, z + .5], s: [.35, .25, .35] });
    }
    // The north/south street occupies x ±17.4…19.8: keep planting and lamps clear of it.
    for (const side of [-1, 1]) for (let k = 0; k < 5; k++) hedges.push({ p: [side * 24.8, .35, -14 + k * 4.8], s: [.6, .7, 3.6] });
    for (let k = 0; k < 9; k++) for (const side of [-1, 1]) lamps.push({ p: [side * 16.7, 2.1, -14 + k * 3.2], s: [.07, 4.2, .07] });
    return { towers, trees, foliage, hedges, lamps, flowers };
  }, []);
  const neon = [palette.rose, palette.gold, palette.mint];
  const W = CITY_SPOTS;
  return <group>
    <Sky palette={palette} />
    <Clouds />
    {/* paving and roads */}
    <mesh position={[0, -.06, -10]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[160, 120]} /><meshStandardMaterial color={palette.stone} roughness={.95} /></mesh>
    <mesh position={[0, -.04, 11.2]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[160, 4.6]} /><meshStandardMaterial color={palette.ink} roughness={.9} /></mesh>
    {Array.from({ length: 20 }, (_, i) => <mesh key={i} position={[-76 + i * 8, -.03, 11.2]} rotation-x={-Math.PI / 2}><planeGeometry args={[3, .14]} /><meshStandardMaterial color="#ffffff" /></mesh>)}
    <mesh position={[18.6, -.035, -2]} rotation-x={-Math.PI / 2}><planeGeometry args={[2.4, 30]} /><meshStandardMaterial color={palette.metal} roughness={.85} /></mesh>
    {/* skyline with lit windows */}
    <Boxes items={towers} color="#ffffff" map={windows} emissive="#ffffff" intensity={.35} rough={.35} metal={.2} />
    {/* gardens */}
    <Boxes items={trees} color={palette.hairBrown} shape="cylinder" />
    <Boxes items={foliage} color={palette.grass} shape="sphere" rough={.9} />
    <Boxes items={hedges} color={palette.grass} rough={.9} />
    <Boxes items={flowers} color={palette.rose} shape="sphere" emissive={palette.rose} intensity={.2} />
    <Boxes items={lamps} color={palette.metal} metal={.8} shape="cylinder" />
    <Boxes items={lamps.map(l => ({ p: [l.p[0], 4.25, l.p[2]] as [number, number, number], s: [.22, .22, .22] as [number, number, number] }))} color="#fff6dc" emissive="#fff6dc" intensity={1.4} shape="sphere" />
    {/* train station */}
    <mesh position={[0, .4, W.train.z]} receiveShadow><boxGeometry args={[30, .8, 3]} /><meshStandardMaterial color={palette.white} roughness={.6} /></mesh>
    <mesh position={[0, 4.2, W.train.z - .8]}><boxGeometry args={[30, .2, 5]} /><meshStandardMaterial color={palette.metal} metalness={.6} roughness={.3} transparent opacity={.85} /></mesh>
    {[-13, -6.5, 0, 6.5, 13].map(x => <mesh key={x} position={[x, 2.3, W.train.z + 1]}><cylinderGeometry args={[.1, .1, 3.8, 10]} /><meshStandardMaterial color={palette.metal} metalness={.8} /></mesh>)}
    {[-.7, .7].map(o => <mesh key={o} position={[0, .05, W.train.z - 2.4 + o]}><boxGeometry args={[160, .1, .1]} /><meshStandardMaterial color={palette.metal} metalness={.9} roughness={.2} /></mesh>)}
    <Sign text="GARE · TRAIN" at={[0, 3.5, W.train.z + 1.4]} color={palette.gold} width={4} />
    <Train palette={palette} />
    {/* bus stop */}
    <group position={[W.bus.x + .6, 0, W.bus.z]}>
      <mesh position={[.6, 1.3, 0]}><boxGeometry args={[.06, 2.6, 3]} /><meshStandardMaterial color="#ffffff" transparent opacity={.35} metalness={.4} roughness={.05} /></mesh>
      <mesh position={[0, 2.65, 0]}><boxGeometry args={[1.6, .1, 3.2]} /><meshStandardMaterial color={palette.metal} metalness={.7} /></mesh>
      <mesh position={[.2, .5, 0]}><boxGeometry args={[.45, .08, 2.4]} /><meshStandardMaterial color={palette.hairBrown} /></mesh>
      <Sign text="BUS 20158" at={[-.2, 3.1, 0]} color={palette.mint} width={2.2} yaw={-Math.PI / 2} />
    </group>
    {/* metro entrance */}
    <group position={[W.metro.x - .4, 0, W.metro.z]}>
      <mesh position={[0, .05, 0]}><boxGeometry args={[2.2, .1, 3.2]} /><meshStandardMaterial color={palette.ink} /></mesh>
      {Array.from({ length: 6 }, (_, k) => <mesh key={k} position={[-.1 * k, .1 - k * .001, -1.3 + k * .45]}><boxGeometry args={[2, .04, .4]} /><meshStandardMaterial color={palette.metal} /></mesh>)}
      {[-1.1, 1.1].map(z => <mesh key={z} position={[0, .55, z * 1.4]}><boxGeometry args={[2.3, 1.1, .1]} /><meshStandardMaterial color={palette.metal} metalness={.8} roughness={.2} /></mesh>)}
      <mesh position={[1.3, 1.8, 1.7]}><cylinderGeometry args={[.06, .06, 3.6, 8]} /><meshStandardMaterial color={palette.metal} /></mesh>
      <mesh position={[1.3, 3.7, 1.7]}><sphereGeometry args={[.4, 16, 12]} /><meshStandardMaterial color={palette.gold} emissive={palette.gold} emissiveIntensity={1.4} toneMapped={false} /></mesh>
      <Sign text="MÉTRO" at={[.2, 2.4, 0]} color={palette.gold} width={2} yaw={Math.PI / 2} />
    </group>
    {/* luminous shops */}
    {[0, 1, 2].map(k => <group key={k} position={[W.shop.x - 1.6, 0, W.shop.z - 3.6 + k * 3.6]}>
      <mesh position={[0, 1.7, 0]}><boxGeometry args={[2.2, 3.4, 3.3]} /><meshStandardMaterial color={palette.white} roughness={.4} /></mesh>
      <mesh position={[1.11, 1.3, 0]}><boxGeometry args={[.02, 2, 2.6]} /><meshStandardMaterial color="#fff" emissive={neon[k]} emissiveIntensity={.45} transparent opacity={.6} /></mesh>
      <mesh position={[1.14, 2.6, 0]}><boxGeometry args={[.05, .06, 3]} /><meshStandardMaterial color={neon[k]} emissive={neon[k]} emissiveIntensity={2} toneMapped={false} /></mesh>
      <Sign text={["MODE", "SNEAKERS", "MUSIQUE"][k]} at={[1.16, 3.05, 0]} color={neon[k]} width={2.4} yaw={Math.PI / 2} />
    </group>)}
    {/* fast food kiosk */}
    <group position={[W.food.x + .4, 0, W.food.z]}>
      <mesh position={[.4, 1.2, 0]}><boxGeometry args={[1.6, 2.4, 3.4]} /><meshStandardMaterial color={palette.white} roughness={.4} /></mesh>
      <mesh position={[-.45, 1.05, 0]}><boxGeometry args={[.4, .1, 3.2]} /><meshStandardMaterial color={palette.metal} metalness={.6} /></mesh>
      <mesh position={[-.3, 2.6, 0]} rotation-z={-.25}><boxGeometry args={[1.3, .06, 3.6]} /><meshStandardMaterial color={palette.rose} emissive={palette.rose} emissiveIntensity={.3} /></mesh>
      <Sign text="BURGER · TACOS" at={[-.4, 3.2, 0]} color={palette.rose} width={3} yaw={-Math.PI / 2} />
      {[-1, 0, 1].map(z => <mesh key={z} position={[-1.4, .45, z * 1.1]}><cylinderGeometry args={[.22, .18, .9, 12]} /><meshStandardMaterial color={palette.gold} /></mesh>)}
    </group>
    {/* private wardrobe */}
    <group position={[W.wardrobe.x, 0, W.wardrobe.z - .6]}>
      <mesh position={[0, 1.4, -.9]}><boxGeometry args={[3.4, 2.8, .1]} /><meshStandardMaterial color={palette.white} roughness={.5} /></mesh>
      {[-1.7, 1.7].map(x => <mesh key={x} position={[x, 1.4, 0]}><boxGeometry args={[.1, 2.8, 1.8]} /><meshStandardMaterial color={palette.white} roughness={.5} /></mesh>)}
      <mesh position={[0, 2.85, 0]}><boxGeometry args={[3.5, .08, 1.9]} /><meshStandardMaterial color={palette.metal} metalness={.7} /></mesh>
      <mesh position={[.8, 1.4, -.83]}><planeGeometry args={[.9, 1.9]} /><meshStandardMaterial color="#ffffff" metalness={1} roughness={.04} /></mesh>
      <mesh position={[-.7, 2.3, -.6]} rotation-z={Math.PI / 2}><cylinderGeometry args={[.025, .025, 1.6, 8]} /><meshStandardMaterial color={palette.metal} metalness={.9} /></mesh>
      {[0, 1, 2, 3, 4].map(k => <mesh key={k} position={[-1.35 + k * .17, 1.85, -.6]}><boxGeometry args={[.08, .8, .5]} /><meshStandardMaterial color={[palette.rose, palette.gold, palette.mint, palette.ink, palette.white][k]} roughness={.8} /></mesh>)}
      <Sign text="VESTIAIRE" at={[0, 3.25, .1]} color={palette.rose} width={2.4} />
    </group>
    {/* Street bin used by the lead dancer's everyday route. */}
    <group position={[CITY_SPOTS.bin.x, 0, CITY_SPOTS.bin.z]}>
      <mesh position-y={.46} castShadow><cylinderGeometry args={[.28, .24, .9, 18]} /><meshStandardMaterial color={palette.metal} metalness={.7} roughness={.3} /></mesh>
      <mesh position-y={.93}><cylinderGeometry args={[.31, .31, .09, 18]} /><meshStandardMaterial color={palette.ink} roughness={.45} /></mesh>
      <mesh position={[0, .76, .255]}><boxGeometry args={[.24, .16, .025]} /><meshStandardMaterial color={palette.mint} emissive={palette.mint} emissiveIntensity={.35} /></mesh>
    </group>
    <Traffic palette={palette} />
  </group>;
}
