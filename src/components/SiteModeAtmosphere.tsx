import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";

export type ActiveMode = { id: string; accent: string; secondary: string };

const readMode = (): ActiveMode | null => {
  const root = document.documentElement;
  const id = root.dataset.siteMode;
  if (!id) return null;
  const styles = getComputedStyle(root);
  return {
    id,
    accent: styles.getPropertyValue("--mode-accent").trim() || "#4fffd2",
    secondary: styles.getPropertyValue("--mode-secondary").trim() || "#4b7cff",
  };
};

export const PresetSculpture = ({ mode, animate = true, intensity = 62 }: { mode: ActiveMode; animate?: boolean; intensity?: number }) => {
  const sculpture = useRef<Group>(null);
  const [category, presetText] = mode.id.split("-");
  const preset = Number(presetText) - 1;
  const slow = ["nature", "pets", "exploration"].includes(category);

  useFrame(({ clock }, delta) => {
    const group = sculpture.current;
    if (!group) return;
    const time = clock.getElapsedTime();
    if (animate) {
      group.rotation.y += delta * (slow ? 0.1 : 0.19) * (0.45 + intensity / 90);
      group.rotation.x = Math.sin(time * 0.22) * 0.16;
      group.position.y = Math.sin(time * 0.44) * 0.12;
    }
    group.scale.setScalar(0.85 + intensity / 240);
  });

  const primitive = (() => {
    if (category === "music") {
      if (preset === 0) return <cylinderGeometry args={[1, 1, 0.1, 64]} />;
      if (preset === 1) return <cylinderGeometry args={[0.92, 0.92, 0.07, 96]} />;
      if (preset === 2) return <torusKnotGeometry args={[0.62, 0.18, 96, 12]} />;
      if (preset === 3) return <torusGeometry args={[0.75, 0.22, 10, 48]} />;
      return <dodecahedronGeometry args={[0.86, 1]} />;
    }
    if (category === "cinema") {
      if (preset === 0) return <torusGeometry args={[0.78, 0.18, 8, 8]} />;
      if (preset === 1) return <coneGeometry args={[0.72, 1.5, 6]} />;
      if (preset === 2) return <boxGeometry args={[1.5, 0.86, 0.18]} />;
      if (preset === 3) return <torusKnotGeometry args={[0.62, 0.15, 96, 12, 2, 3]} />;
      return <octahedronGeometry args={[0.9, 1]} />;
    }
    if (category === "racing") {
      if (preset === 0 || preset === 3) return <torusGeometry args={[0.75, 0.19, 10, 48]} />;
      if (preset === 1) return <torusKnotGeometry args={[0.65, 0.15, 96, 12, 2, 5]} />;
      if (preset === 2) return <octahedronGeometry args={[0.92, 1]} />;
      return <dodecahedronGeometry args={[0.9, 0]} />;
    }
    if (category === "sport") {
      if (preset === 0) return <icosahedronGeometry args={[0.9, 2]} />;
      if (preset === 1) return <boxGeometry args={[1.2, 1.2, 1.2]} />;
      if (preset === 2) return <octahedronGeometry args={[0.9, 1]} />;
      if (preset === 3) return <torusKnotGeometry args={[0.62, 0.17, 96, 12]} />;
      return <dodecahedronGeometry args={[0.9, 1]} />;
    }
    if (category === "pets" || category === "nature") {
      if (preset === 0) return <icosahedronGeometry args={[0.9, 2]} />;
      if (preset === 1) return <coneGeometry args={[0.76, 1.35, 8]} />;
      if (preset === 2) return <octahedronGeometry args={[0.9, 1]} />;
      if (preset === 3) return <sphereGeometry args={[0.82, 20, 12]} />;
      return <dodecahedronGeometry args={[0.9, 1]} />;
    }
    if (category === "exploration") {
      if (preset === 0) return <dodecahedronGeometry args={[0.9, 0]} />;
      if (preset === 1) return <octahedronGeometry args={[0.9, 1]} />;
      if (preset === 2) return <boxGeometry args={[1.1, 1.1, 1.1]} />;
      if (preset === 3) return <torusGeometry args={[0.75, 0.15, 10, 48]} />;
      return <icosahedronGeometry args={[0.9, 1]} />;
    }
    if (category === "anime") {
      if (preset === 0) return <icosahedronGeometry args={[0.9, 1]} />;
      if (preset === 1) return <sphereGeometry args={[0.8, 16, 12]} />;
      if (preset === 2) return <octahedronGeometry args={[0.9, 0]} />;
      if (preset === 3) return <dodecahedronGeometry args={[0.9, 1]} />;
      return <torusKnotGeometry args={[0.62, 0.16, 96, 10]} />;
    }
    if (category === "creation") {
      if (preset === 0) return <boxGeometry args={[1.1, 1.1, 1.1]} />;
      if (preset === 1) return <torusKnotGeometry args={[0.62, 0.16, 96, 10]} />;
      if (preset === 2) return <octahedronGeometry args={[0.9, 1]} />;
      if (preset === 3) return <icosahedronGeometry args={[0.9, 1]} />;
      return <sphereGeometry args={[0.8, 18, 12]} />;
    }
    if (preset === 0) return <icosahedronGeometry args={[0.9, 1]} />;
    if (preset === 1) return <boxGeometry args={[1.1, 1.1, 1.1]} />;
    if (preset === 2) return <octahedronGeometry args={[0.9, 1]} />;
    if (preset === 3) return <dodecahedronGeometry args={[0.9, 1]} />;
    return <torusKnotGeometry args={[0.62, 0.16, 96, 10]} />;
  })();

  const wireframe = ["gaming", "exploration", "racing"].includes(category);

  return (
    <group ref={sculpture} scale={1.2}>
      <mesh>
        {primitive}
        <meshStandardMaterial color={mode.accent} emissive={mode.accent} emissiveIntensity={0.28} metalness={0.58} roughness={0.3} wireframe={wireframe} />
      </mesh>
      {category === "music" && (
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.12, 32]} />
          <meshBasicMaterial color={mode.secondary} />
        </mesh>
      )}
      <mesh rotation={[Math.PI / 2.7, 0.2, 0]}>
        <torusGeometry args={[1.28, 0.009, 6, 120]} />
        <meshBasicMaterial color={mode.secondary} transparent opacity={0.52} />
      </mesh>
      <mesh rotation={[0.4, 0, Math.PI / 2.2]}>
        <torusGeometry args={[1.46, 0.006, 6, 120]} />
        <meshBasicMaterial color={mode.accent} transparent opacity={0.3} />
      </mesh>
    </group>
  );
};

export const SiteModeAtmosphere = () => {
  const [mode, setMode] = useState<ActiveMode | null>(null);

  useEffect(() => {
    const sync = () => setMode(readMode());
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-site-mode"] });
    return () => observer.disconnect();
  }, []);

  if (!mode) return null;

  return <div className="site-mode-atmosphere" aria-hidden="true" data-mode-category={mode.id.split("-")[0]} data-mode-id={mode.id} />;
};

export default SiteModeAtmosphere;