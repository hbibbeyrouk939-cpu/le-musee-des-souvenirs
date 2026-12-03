import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EXHIBITS, Exhibit } from '../../data/exhibits';
import { useMuseumStore } from '../../store/useMuseumStore';

const MONOLITH_EXHIBITS = EXHIBITS.filter((e) => e.id !== 'jwst-telescope');

function computeMonolithTransform(ex: Exhibit): {
  position: [number, number, number];
  rotationY: number;
} {
  const [x, , z] = ex.spatial.position;
  const [ox, , oz] = ex.spatial.cameraOffset;
  // Place the illuminated museum monolith slightly behind the pedestal opposite the camera offset
  const dir = new THREE.Vector2(ox, oz).normalize();
  const bx = x - dir.x * 1.95;
  const bz = z - dir.y * 1.95;
  const rotationY = Math.atan2(dir.x, dir.y);
  return { position: [bx, 2.85, bz], rotationY };
}

function FramedArtworkPlate({
  exhibit,
  restored,
  onSelect,
}: {
  exhibit: Exhibit;
  restored: boolean;
  onSelect: () => void;
}) {
  const texture = useTexture(exhibit.imagePath);

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
  }, [texture]);

  const { position, rotationY } = useMemo(() => computeMonolithTransform(exhibit), [exhibit]);
  const isFuture = exhibit.era === 'future';
  const dimFactor = isFuture && !restored ? 0.42 : 1.0;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Architectural Obsidian Backing Monolith */}
      <mesh
        position={[0, 0, -0.09]}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onUpdate={(s) => s.layers.set(1)}
      >
        <boxGeometry args={[3.55, 2.15, 0.14]} />
        <meshStandardMaterial color="#0e131e" roughness={0.38} metalness={0.42} />
      </mesh>

      {/* Brushed Brass / Cyan Gallery Frame Rim */}
      <mesh position={[0, 0, -0.02]} raycast={() => null}>
        <boxGeometry args={[3.42, 2.02, 0.05]} />
        <meshStandardMaterial
          color={isFuture ? (restored ? '#67e8ed' : '#4a7082') : '#d6b26e'}
          emissive={isFuture ? (restored ? '#2ebac7' : '#183747') : '#523b15'}
          emissiveIntensity={isFuture && restored ? 0.85 : 0.35}
          metalness={0.88}
          roughness={0.22}
        />
      </mesh>

      {/* Photorealistic 16:9 Exhibition Print Canvas */}
      <mesh
        position={[0, 0, 0.025]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onUpdate={(s) => s.layers.set(1)}
      >
        <planeGeometry args={[3.28, 1.845]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.24}
          metalness={0.05}
          color={isFuture && !restored ? '#7fa4b8' : '#ffffff'}
          emissive={isFuture && !restored ? '#132836' : '#ffffff'}
          emissiveMap={texture}
          emissiveIntensity={0.38 * dimFactor}
        />
      </mesh>

      {/* Museum Overhead Picture Light Bar */}
      <mesh position={[0, 1.18, 0.18]} raycast={() => null}>
        <boxGeometry args={[1.4, 0.05, 0.08]} />
        <meshStandardMaterial
          color="#d6b26e"
          emissive={isFuture ? '#67e8ed' : '#ffdda1'}
          emissiveIntensity={0.85}
          metalness={0.85}
          roughness={0.2}
        />
      </mesh>

      {/* Monolith Ground Support Stem */}
      <mesh position={[0, -1.96, -0.09]} castShadow raycast={() => null}>
        <boxGeometry args={[0.38, 1.8, 0.24]} />
        <meshStandardMaterial color="#161c29" roughness={0.45} metalness={0.5} />
      </mesh>
    </group>
  );
}

/**
 * Subtle floating golden dust motes drifting through the Oculus sunbeams.
 */
function AtmosphericDustMotes() {
  const pointsRef = useRef<THREE.Points>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  const geo = useMemo(() => {
    const count = 260;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(Math.random()) * 21;
      const theta = Math.random() * Math.PI * 2;
      arr[i * 3] = Math.cos(theta) * r;
      arr[i * 3 + 1] = 0.8 + Math.random() * 9.5;
      arr[i * 3 + 2] = Math.sin(theta) * r;
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return buffer;
  }, []);

  useEffect(() => {
    return () => {
      geo.dispose();
    };
  }, [geo]);

  useFrame((_, delta) => {
    if (!pointsRef.current || reducedMotion) return;
    pointsRef.current.rotation.y += Math.min(delta, 0.1) * 0.018;
  });

  return (
    <points ref={pointsRef} geometry={geo} raycast={() => null}>
      <pointsMaterial color="#f5dfae" size={0.075} transparent opacity={0.48} depthWrite={false} />
    </points>
  );
}

export function GalleryMonoliths() {
  const restoredIds = useMuseumStore((s) => s.restoredIds);
  const requestFocusExhibit = useMuseumStore((s) => s.requestFocusExhibit);

  return (
    <group name="gallery-photorealistic-monoliths">
      <AtmosphericDustMotes />
      {MONOLITH_EXHIBITS.map((ex) => {
        const isRestored = ex.era === 'past' || restoredIds.includes(ex.id);
        return (
          <Suspense key={ex.id} fallback={null}>
            <FramedArtworkPlate
              exhibit={ex}
              restored={isRestored}
              onSelect={() => requestFocusExhibit(ex.id)}
            />
          </Suspense>
        );
      })}
    </group>
  );
}
