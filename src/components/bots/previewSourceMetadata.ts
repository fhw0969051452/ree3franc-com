import * as THREE from "three";
import { OrbitControls } from "three-stdlib";

// Preview source markers contain hyphens. R3F interprets them as nested
// properties, unlike the DOM, so give host objects a harmless metadata path.
export function installPreviewSourceMetadata() {
  if (!import.meta.env.DEV) return;
  const metadata = new WeakMap<object, { tsd: { source?: string } }>();
  for (const Type of [THREE.Object3D, THREE.Material, THREE.BufferGeometry, THREE.Color, THREE.Fog, THREE.FogExp2, OrbitControls]) {
    if (Object.getOwnPropertyDescriptor(Type.prototype, "data")) continue;
    Object.defineProperty(Type.prototype, "data", {
      configurable: true,
      get() {
        if (!metadata.has(this)) metadata.set(this, { tsd: {} });
        return metadata.get(this);
      },
    });
  }
}