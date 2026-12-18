import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function Ocean({ tod, qualityBoost = false, animate = true }) {
  const ref = useRef();
  const foamRef = useRef();
  const geo = useMemo(() => new THREE.PlaneGeometry(
    qualityBoost ? 6200 : 5200,
    qualityBoost ? 6200 : 5200,
    qualityBoost ? 192 : 128,
    qualityBoost ? 192 : 128,
  ), [qualityBoost]);
  const foamGeo = useMemo(() => new THREE.PlaneGeometry(
    qualityBoost ? 5400 : 4200,
    qualityBoost ? 5400 : 4200,
    qualityBoost ? 96 : 64,
    qualityBoost ? 96 : 64,
  ), [qualityBoost]);

  const waterMat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTod: { value: 0.5 },
      uShallowColor: { value: new THREE.Color(qualityBoost ? '#62f3ff' : '#4fe5eb') },
      uDeepColor: { value: new THREE.Color(qualityBoost ? '#0a6f91' : '#0b6178') },
      uNightColor: { value: new THREE.Color('#061828') },
      uSunsetColor: { value: new THREE.Color(qualityBoost ? '#ffc37a' : '#f0b16c') },
      uSunPos: { value: new THREE.Vector3(0, 10, -20) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vWaveHeight;
      uniform float uTime;

      void main() {
        vec3 pos = position;
        float dist = length(pos.xy);
        float amp = 1.0 - smoothstep(0.0, 2600.0, dist) * 0.34;
        float h = 0.0;
        h += sin(pos.x * 0.04 + uTime * 0.4) * 0.82 * amp;
        h += sin(pos.y * 0.06 + uTime * 0.35) * 0.6 * amp;
        h += sin((pos.x * 0.7 + pos.y * 0.5) * 0.12 + uTime * 1.8) * 0.16;
        h += cos(pos.x * 0.025 - uTime * 0.2) * 1.02 * amp;
        h += sin(pos.x * 0.35 + pos.y * 0.25 + uTime * 2.5) * 0.08;
        h += sin(pos.x * 0.8 - pos.y * 0.6 + uTime * 3.0) * 0.05;
        h += cos(pos.x * 1.2 + pos.y * 0.9 + uTime * 2.2) * 0.035;
        h += sin(length(pos.xy) * 0.18 - uTime * 1.4) * 0.05;
        pos.z = h;
        vWaveHeight = h;
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        float dx = 0.5;
        float hR = sin((pos.x + dx) * 0.04 + uTime * 0.4) * 0.7 * amp + cos((pos.x + dx) * 0.025 - uTime * 0.2) * 0.9 * amp;
        float hU = sin(pos.x * 0.04 + uTime * 0.4) * 0.7 * amp + sin((pos.y + dx) * 0.06 + uTime * 0.35) * 0.5 * amp;
        vNormal = normalize(vec3(h - hR, dx, h - hU));
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTod;
      uniform float uTime;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uNightColor;
      uniform vec3 uSunsetColor;
      uniform vec3 uSunPos;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vWaveHeight;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 normal = normalize(vNormal);
        float fresnel = pow(1.0 - max(dot(viewDir, vec3(0.0, 1.0, 0.0)), 0.0), 3.0);
        fresnel = mix(0.04, 0.85, fresnel);
        bool isDay = uTod > 0.35 && uTod < 0.65;
        bool isNight = uTod < 0.25 || uTod > 0.75;
        bool isSunset = !isDay && !isNight;
        float depthFactor = smoothstep(-1.5, 1.5, vWaveHeight);
        vec3 baseColor;
        if (isDay) {
          baseColor = mix(uDeepColor, uShallowColor, depthFactor);
        } else if (isNight) {
          baseColor = mix(uNightColor, uDeepColor * 0.5, depthFactor);
        } else {
          float sunsetMix = isSunset ? 0.3 : 0.0;
          baseColor = mix(mix(uNightColor, uShallowColor, 0.4), uSunsetColor, sunsetMix);
          baseColor = mix(baseColor * 0.8, baseColor, depthFactor);
        }
        vec3 skyColor = isDay ? vec3(0.5, 0.75, 0.95) : isNight ? vec3(0.04, 0.06, 0.15) : vec3(0.8, 0.4, 0.25);
        vec3 reflectedColor = mix(baseColor, skyColor, fresnel * 0.5);
        vec3 lightDir = normalize(uSunPos - vWorldPos);
        vec3 halfDir = normalize(lightDir + viewDir);
        float spec = pow(max(dot(normal, halfDir), 0.0), 256.0);
        float specIntensity = isDay ? 1.45 : isNight ? 0.22 : 0.72;
        vec3 specColor = isDay ? vec3(1.0, 0.97, 0.9) : isNight ? vec3(0.5, 0.6, 0.8) : vec3(1.0, 0.6, 0.3);
        float foam = smoothstep(0.72, 1.32, vWaveHeight);
        foam += smoothstep(0.54, 0.96, vWaveHeight) * 0.34 * sin(vWorldPos.x * 2.0 + uTime) * 0.5 + 0.5;
        foam += smoothstep(0.92, 1.45, vWaveHeight) * 0.22;
        foam = clamp(foam, 0.0, 1.0);
        vec3 finalColor = reflectedColor + specColor * spec * (specIntensity * 1.28);
        finalColor = mix(finalColor, vec3(0.9, 0.95, 1.0), foam * (isDay ? 0.58 : 0.28));
        float dist = length(vWorldPos.xz);
        float fogFactor = smoothstep(2400.0, 4600.0, dist);
        vec3 fogColor = isDay ? vec3(0.53, 0.81, 0.92) : vec3(0.04, 0.086, 0.157);
        finalColor = mix(finalColor, fogColor, fogFactor);
        float alpha = isDay ? 0.9 : 0.94;
        gl_FragColor = vec4(finalColor, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
  }), [qualityBoost]);

  useEffect(() => () => {
    geo.dispose();
    foamGeo.dispose();
    waterMat.dispose();
  }, [geo, foamGeo, waterMat]);

  useFrame(({ clock }) => {
    if (!animate || !ref.current) return;
    const time = clock.getElapsedTime();
    waterMat.uniforms.uTime.value = time;
    waterMat.uniforms.uTod.value = tod;
    const sunAngle = tod * Math.PI * 2 - Math.PI / 2;
    waterMat.uniforms.uSunPos.value.set(Math.cos(sunAngle) * 25, Math.sin(sunAngle) * 18 + 8, 5);
    if (foamRef.current) foamRef.current.material.opacity = 0.14 + Math.sin(time * 0.3) * 0.04;
  });

  return (
    <group>
      <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, -4, 0]}>
        <primitive object={geo} />
        <primitive object={waterMat} />
      </mesh>
      <mesh ref={foamRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.9, 0]}>
        <primitive object={foamGeo} />
        <meshBasicMaterial color="#ffffff" transparent opacity={qualityBoost ? 0.12 : 0.08} side={THREE.FrontSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

export function Foam({ qualityBoost = false, animate = true, position = [0, 0, 0] }) {
  const ref = useRef();
  const foams = useMemo(() => [...Array(qualityBoost ? 70 : 35)].map(() => ({
    x: (Math.random() - 0.5) * (qualityBoost ? 360 : 200),
    z: (Math.random() - 0.5) * (qualityBoost ? 360 : 200),
    s: 0.4 + Math.random() * (qualityBoost ? 3.2 : 2),
    sp: 0.2 + Math.random() * 0.5,
    o: Math.random() * 6.28,
  })), [qualityBoost]);

  useFrame(({ clock }) => {
    if (!animate || !ref.current) return;
    const time = clock.getElapsedTime();
    ref.current.children.forEach((child, index) => {
      const foam = foams[index];
      child.position.y = -3.4 + Math.sin(time * foam.sp + foam.o) * (qualityBoost ? 0.36 : 0.3);
      child.material.opacity = (qualityBoost ? 0.1 : 0.06) + Math.sin(time * foam.sp * 2) * (qualityBoost ? 0.05 : 0.04);
      child.scale.setScalar(1 + Math.sin(time * foam.sp * 1.5) * (qualityBoost ? 0.18 : 0.1));
    });
  });

  return <group ref={ref} position={position}>{foams.map((foam, index) => (
    <mesh key={index} position={[foam.x, -3.4, foam.z]} rotation={[-Math.PI / 2, 0, Math.random() * 3.14]}>
      <circleGeometry args={[foam.s, 8]} />
      <meshStandardMaterial color="white" transparent opacity={qualityBoost ? 0.12 : 0.08} />
    </mesh>
  ))}</group>;
}
