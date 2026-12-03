import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EraFilter, useMuseumStore } from '../../store/useMuseumStore';

const NEXT_FILTER: Record<EraFilter, EraFilter> = {
  all: 'past',
  past: 'future',
  future: 'all',
};

export function ChronoscopeHub() {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);

  const eraFilter = useMuseumStore((s) => s.eraFilter);
  const setEraFilter = useMuseumStore((s) => s.setEraFilter);
  const announce = useMuseumStore((s) => s.announce);
  const lang = useMuseumStore((s) => s.lang);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  const pastLit = eraFilter === 'all' || eraFilter === 'past';
  const futureLit = eraFilter === 'all' || eraFilter === 'future';

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1) * (reducedMotion ? 0.1 : 1.0);
    if (outerRingRef.current) outerRingRef.current.rotation.z += dt * 0.25;
    if (innerRingRef.current) innerRingRef.current.rotation.z -= dt * 0.42;
  });

  const handleCycleEra = () => {
    const next = NEXT_FILTER[eraFilter];
    setEraFilter(next);
    const label =
      next === 'past'
        ? lang === 'fr'
          ? 'Chronoscope : éclairage sur 2006–2026.'
          : 'الكرونوسكوب: إبراز حقبة 2006–2026.'
        : next === 'future'
          ? lang === 'fr'
            ? 'Chronoscope : éclairage sur 2026–2046.'
            : 'الكرونوسكوب: إبراز حقبة 2026–2046.'
          : lang === 'fr'
            ? 'Chronoscope : toutes les époques 2006–2046.'
            : 'الكرونوسكوب: عرض جميع الحقب 2006–2046.';
    announce(label);
  };

  return (
    <group position={[0, 0, 0]} name="chronoscope-hub">
      {/* Stepped Marble Base (clickable on Layer 1 to cycle era illumination) */}
      <mesh
        position={[0, 0.14, 0]}
        receiveShadow
        castShadow
        onClick={(e) => {
          e.stopPropagation();
          handleCycleEra();
        }}
        onUpdate={(s) => s.layers.set(1)}
      >
        <cylinderGeometry args={[2.7, 3.05, 0.28, 48]} />
        <meshStandardMaterial color="#eae3d7" roughness={0.44} metalness={0.08} />
      </mesh>

      {/* Outer Brushed Brass 2006–2026 Ring */}
      <mesh
        ref={outerRingRef}
        position={[0, 0.3, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={() => null}
      >
        <torusGeometry args={[2.45, 0.055, 12, 64]} />
        <meshStandardMaterial
          color="#d6b26e"
          emissive="#c48a2d"
          emissiveIntensity={pastLit ? 0.95 : 0.12}
          roughness={0.22}
          metalness={0.92}
        />
      </mesh>

      {/* Inner Bioluminescent 2026–2046 Ring */}
      <mesh
        ref={innerRingRef}
        position={[0, 0.32, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={() => null}
      >
        <torusGeometry args={[1.55, 0.045, 12, 48]} />
        <meshStandardMaterial
          color="#5ce1e6"
          emissive="#32c9d4"
          emissiveIntensity={futureLit ? 1.25 : 0.12}
          roughness={0.18}
          metalness={0.75}
        />
      </mesh>

      {/* Selective Era Accent Lights driven by Chronoscope state */}
      <pointLight
        position={[0, 5.2, 0]}
        color="#ffd28a"
        intensity={pastLit ? 1.8 : 0.25}
        distance={22}
        decay={1.5}
      />
      <pointLight
        position={[0, 4.5, -16]}
        color="#5ce1e6"
        intensity={futureLit ? 2.1 : 0.2}
        distance={20}
        decay={1.5}
      />
      <pointLight
        position={[16, 4.5, 0]}
        color="#5ce1e6"
        intensity={futureLit ? 2.1 : 0.2}
        distance={20}
        decay={1.5}
      />
      <pointLight
        position={[0, 4.5, 16]}
        color="#5ce1e6"
        intensity={futureLit ? 2.1 : 0.2}
        distance={20}
        decay={1.5}
      />
      <pointLight
        position={[-16, 4.5, 0]}
        color="#5ce1e6"
        intensity={futureLit ? 2.1 : 0.2}
        distance={20}
        decay={1.5}
      />
    </group>
  );
}
