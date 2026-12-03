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
  const armillaryARef = useRef<THREE.Mesh>(null);
  const armillaryBRef = useRef<THREE.Mesh>(null);
  const crystalRef = useRef<THREE.Mesh>(null);

  const eraFilter = useMuseumStore((s) => s.eraFilter);
  const setEraFilter = useMuseumStore((s) => s.setEraFilter);
  const announce = useMuseumStore((s) => s.announce);
  const lang = useMuseumStore((s) => s.lang);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  const pastLit = eraFilter === 'all' || eraFilter === 'past';
  const futureLit = eraFilter === 'all' || eraFilter === 'future';

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1) * (reducedMotion ? 0.12 : 1.0);
    const t = clock.getElapsedTime();
    if (outerRingRef.current) outerRingRef.current.rotation.z += dt * 0.22;
    if (innerRingRef.current) innerRingRef.current.rotation.z -= dt * 0.38;
    if (armillaryARef.current) {
      armillaryARef.current.rotation.y += dt * 0.32;
      armillaryARef.current.rotation.x = 0.55 + Math.sin(t * 0.4) * 0.08;
    }
    if (armillaryBRef.current) {
      armillaryBRef.current.rotation.y -= dt * 0.26;
      armillaryBRef.current.rotation.z = -0.62 + Math.cos(t * 0.35) * 0.08;
    }
    if (crystalRef.current) {
      crystalRef.current.rotation.y += dt * 0.5;
      crystalRef.current.position.y = 1.28 + Math.sin(t * 1.4) * (reducedMotion ? 0.01 : 0.09);
    }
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
      {/* Grand Stepped Observatory Marble Dais (Layer 1 clickable to cycle eras) */}
      <mesh
        position={[0, 0.1, 0]}
        receiveShadow
        castShadow
        onClick={(e) => {
          e.stopPropagation();
          handleCycleEra();
        }}
        onUpdate={(s) => s.layers.set(1)}
      >
        <cylinderGeometry args={[3.3, 3.65, 0.2, 64]} />
        <meshStandardMaterial color="#182032" roughness={0.32} metalness={0.35} />
      </mesh>
      <mesh
        position={[0, 0.28, 0]}
        receiveShadow
        castShadow
        onClick={(e) => {
          e.stopPropagation();
          handleCycleEra();
        }}
        onUpdate={(s) => s.layers.set(1)}
      >
        <cylinderGeometry args={[2.55, 2.8, 0.18, 64]} />
        <meshStandardMaterial color="#e8e0d2" roughness={0.36} metalness={0.12} />
      </mesh>

      {/* Outer Brushed Brass 2006–2026 Timeline Ring */}
      <mesh
        ref={outerRingRef}
        position={[0, 0.4, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={() => null}
      >
        <torusGeometry args={[2.38, 0.06, 16, 84]} />
        <meshStandardMaterial
          color="#e2be76"
          emissive="#c48a2d"
          emissiveIntensity={pastLit ? 1.15 : 0.15}
          roughness={0.18}
          metalness={0.94}
        />
      </mesh>

      {/* Inner Bioluminescent 2026–2046 Ring */}
      <mesh
        ref={innerRingRef}
        position={[0, 0.43, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={() => null}
      >
        <torusGeometry args={[1.55, 0.048, 16, 64]} />
        <meshStandardMaterial
          color="#67e8ed"
          emissive="#32c9d4"
          emissiveIntensity={futureLit ? 1.45 : 0.15}
          roughness={0.14}
          metalness={0.82}
        />
      </mesh>

      {/* Kinetic Brass & Sapphire Armillary Rings */}
      <mesh ref={armillaryARef} position={[0, 1.28, 0]} raycast={() => null}>
        <torusGeometry args={[1.05, 0.024, 12, 64]} />
        <meshStandardMaterial
          color="#e8c87e"
          emissive="#b37b24"
          emissiveIntensity={pastLit ? 0.9 : 0.15}
          metalness={0.95}
          roughness={0.16}
        />
      </mesh>
      <mesh ref={armillaryBRef} position={[0, 1.28, 0]} raycast={() => null}>
        <torusGeometry args={[0.78, 0.02, 12, 64]} />
        <meshStandardMaterial
          color="#72f0f5"
          emissive="#2ec4cf"
          emissiveIntensity={futureLit ? 1.3 : 0.15}
          metalness={0.85}
          roughness={0.15}
        />
      </mesh>

      {/* Levitating Memory Core Crystal */}
      <mesh
        ref={crystalRef}
        position={[0, 1.28, 0]}
        onClick={(e) => {
          e.stopPropagation();
          handleCycleEra();
        }}
        onUpdate={(s) => s.layers.set(1)}
      >
        <octahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial
          color="#b8f7ff"
          emissive="#4adce8"
          emissiveIntensity={1.65}
          roughness={0.08}
          metalness={0.35}
        />
      </mesh>

      {/* Selective Era Accent Lights driven by Chronoscope state */}
      <pointLight
        position={[0, 6.4, 0]}
        color="#ffd794"
        intensity={pastLit ? 2.4 : 0.35}
        distance={28}
        decay={1.4}
      />
      <pointLight
        position={[0, 5.0, -17]}
        color="#5ce1e6"
        intensity={futureLit ? 2.5 : 0.25}
        distance={24}
        decay={1.4}
      />
      <pointLight
        position={[17, 5.0, 0]}
        color="#5ce1e6"
        intensity={futureLit ? 2.5 : 0.25}
        distance={24}
        decay={1.4}
      />
      <pointLight
        position={[0, 5.0, 17]}
        color="#5ce1e6"
        intensity={futureLit ? 2.5 : 0.25}
        distance={24}
        decay={1.4}
      />
      <pointLight
        position={[-17, 5.0, 0]}
        color="#5ce1e6"
        intensity={futureLit ? 2.5 : 0.25}
        distance={24}
        decay={1.4}
      />
    </group>
  );
}
