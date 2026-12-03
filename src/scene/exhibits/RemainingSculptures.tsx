import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EXHIBITS, Exhibit } from '../../data/exhibits';
import { useMuseumStore } from '../../store/useMuseumStore';
import { MemoryDissolveMaterial } from '../shaders/MemoryDissolveMaterial';
import { AssetLoader } from './AssetLoader';

const REMAINING_EXHIBITS = EXHIBITS.filter((e) => !e.isHeroCore);

/* ======================== #2 OPEN FOOD FACTS (BARCODE PRISM + NUTRI-SCORE INSTANCED) ======================== */
function OpenFoodFactsSculpture({ onSelect }: { onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const nodesRef = useRef<THREE.InstancedMesh>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  const nutriColors = ['#038141', '#85bb2f', '#fecb02', '#ee8100', '#e63e11'];

  useEffect(() => {
    if (!nodesRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r = 0.82 + (i % 2) * 0.16;
      const y = ((i % 5) - 2) * 0.24;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.scale.setScalar(0.8 + (i % 3) * 0.18);
      dummy.updateMatrix();
      nodesRef.current.setMatrixAt(i, dummy.matrix);
    }
    nodesRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += Math.min(delta, 0.1) * (reducedMotion ? 0.04 : 0.32);
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Frosted Barcode Prism Core */}
      <mesh castShadow onUpdate={(s) => s.layers.set(1)}>
        <cylinderGeometry args={[0.38, 0.38, 1.35, 3]} />
        <meshStandardMaterial
          color="#e8f1fa"
          roughness={0.14}
          metalness={0.25}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* 5 Nutri-Score A-E Spectrum Bars */}
      {nutriColors.map((hex, i) => (
        <mesh key={hex} position={[(i - 2) * 0.16, 0, 0.42]}>
          <boxGeometry args={[0.075, 1.05 - Math.abs(i - 2) * 0.14, 0.04]} />
          <meshStandardMaterial color={hex} emissive={hex} emissiveIntensity={0.45} roughness={0.25} />
        </mesh>
      ))}

      {/* Orbiting Open Data Citizen Nodes (InstancedMesh) */}
      <instancedMesh ref={nodesRef} args={[undefined, undefined, 20]}>
        <sphereGeometry args={[0.055, 10, 10]} />
        <meshStandardMaterial color="#b48bff" emissive="#6d48c7" emissiveIntensity={0.6} roughness={0.2} />
      </instancedMesh>
    </group>
  );
}

/* ======================== #3 PETASE & CARBIOS (ENZYME + MONOMER CHAINS) ======================== */
function PetaseProcedural({ onSelect }: { onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const beadsRef = useRef<THREE.InstancedMesh>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  useEffect(() => {
    if (!beadsRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2;
      const r = 0.78 + Math.sin(t * 3) * 0.15;
      dummy.position.set(Math.cos(t) * r, Math.cos(t * 2) * 0.48, Math.sin(t) * r);
      dummy.updateMatrix();
      beadsRef.current.setMatrixAt(i, dummy.matrix);
    }
    beadsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += Math.min(delta, 0.1) * (reducedMotion ? 0.05 : 0.36);
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <mesh castShadow onUpdate={(s) => s.layers.set(1)}>
        <torusKnotGeometry args={[0.42, 0.12, 72, 12]} />
        <meshStandardMaterial color="#e89b48" metalness={0.68} roughness={0.26} />
      </mesh>
      <instancedMesh ref={beadsRef} args={[undefined, undefined, 16]}>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshStandardMaterial
          color="#a8e6ff"
          emissive="#4db8e8"
          emissiveIntensity={0.55}
          transparent
          opacity={0.85}
          roughness={0.12}
        />
      </instancedMesh>
    </group>
  );
}

/* ======================== #5 ARTHA FRANCE LÉPINE 2024 (VISOR + POINT-CLOUD RELIEF WAVES) ======================== */
function ArthaVisorSculpture({ onSelect }: { onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  const waveGeo = useMemo(() => {
    const count = 180;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const ring = Math.floor(i / 30);
      const angle = ((i % 30) / 30) * Math.PI * 1.1 - Math.PI * 0.55;
      const dist = 0.45 + ring * 0.14;
      positions[i * 3] = Math.sin(angle) * dist;
      positions[i * 3 + 1] = ((ring % 3) - 1) * 0.16;
      positions[i * 3 + 2] = Math.cos(angle) * dist + 0.15;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      waveGeo.dispose();
    };
  }, [waveGeo]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    if (groupRef.current) groupRef.current.rotation.y += dt * (reducedMotion ? 0.04 : 0.28);
    if (pointsRef.current && !reducedMotion) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 2.2) * 0.08;
      pointsRef.current.scale.setScalar(s);
    }
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Sleek Artha Visor Arc */}
      <mesh position={[0, 0.22, 0]} rotation={[0, Math.PI, 0]} castShadow onUpdate={(s) => s.layers.set(1)}>
        <torusGeometry args={[0.52, 0.06, 12, 32, Math.PI]} />
        <meshStandardMaterial color="#1f293a" metalness={0.85} roughness={0.22} />
      </mesh>
      {/* Luminous Tactile Lumbar Belt Ring */}
      <mesh position={[0, -0.35, 0]} rotation={[Math.PI / 2, 0, 0]} onUpdate={(s) => s.layers.set(1)}>
        <torusGeometry args={[0.58, 0.07, 12, 40]} />
        <meshStandardMaterial
          color="#e89b48"
          emissive="#c4741d"
          emissiveIntensity={0.65}
          roughness={0.3}
          metalness={0.75}
        />
      </mesh>
      {/* 3D Point-Cloud Tactile Relief Waves */}
      <points ref={pointsRef} geometry={waveGeo} position={[0, 0.18, 0]}>
        <pointsMaterial color="#67e8ed" size={0.055} transparent opacity={0.9} />
      </points>
    </group>
  );
}

/* ======================== #9 NEUROMORPHIC FRUGAL AI (SPARSE SPIKE CRYSTAL + uDissolve) ======================== */
function NeuromorphicSculpture({ restored, onSelect }: { restored: boolean; onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    if (groupRef.current) groupRef.current.rotation.y += dt * (reducedMotion ? 0.04 : 0.25);
    if (pulseRef.current) {
      // Event-driven sparse spiking: glows strongly on pointer interaction, quiet at rest
      const targetScale = hovered ? 1.12 + Math.sin(clock.getElapsedTime() * 8) * 0.08 : 0.96;
      pulseRef.current.scale.setScalar(
        THREE.MathUtils.damp(pulseRef.current.scale.x, targetScale, 8, dt)
      );
    }
  });

  return (
    <group
      ref={groupRef}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <mesh castShadow onUpdate={(s) => s.layers.set(1)}>
        <boxGeometry args={[1.05, 0.16, 1.05]} />
        <MemoryDissolveMaterial color="#b48bff" restored={restored} reducedMotion={reducedMotion} />
      </mesh>
      {/* Sparse Neural Pathway Ring */}
      <mesh ref={pulseRef} position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.45, 0.032, 10, 32]} />
        <meshStandardMaterial
          color="#67e8ed"
          emissive="#67e8ed"
          emissiveIntensity={hovered ? 2.4 : 0.25}
          roughness={0.18}
        />
      </mesh>
    </group>
  );
}

/* ======================== #10 ESA LISA (3 SPACECRAFT + 6 LASERS + VERTEX-SHADER SPACETIME GRID) ======================== */
const SPACETIME_VERT = /* glsl */ `
  precision mediump float;
  uniform float uTime;
  varying float vWave;
  void main() {
    vec3 p = position;
    float dist = length(p.xz);
    float wave = sin(dist * 5.2 - uTime * 2.4) * 0.08 * exp(-dist * 0.55);
    p.y += wave;
    vWave = wave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const SPACETIME_FRAG = /* glsl */ `
  precision mediump float;
  uniform float uRestored;
  varying float vWave;
  void main() {
    vec3 base = mix(vec3(0.24, 0.46, 0.72), vec3(0.36, 0.88, 0.95), uRestored);
    vec3 glow = base + vec3(0.3, 0.5, 0.6) * abs(vWave) * 8.0;
    gl_FragColor = vec4(glow, mix(0.32, 0.72, uRestored));
  }
`;

function LisaSculpture({ restored, onSelect }: { restored: boolean; onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  const gridUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRestored: { value: restored ? 1 : 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const vertices: [number, number, number][] = [
    [0, 0.26, -0.78],
    [-0.68, 0.26, 0.4],
    [0.68, 0.26, 0.4],
  ];

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    gridUniforms.uTime.value += dt * (reducedMotion ? 0.15 : 1.0);
    gridUniforms.uRestored.value = THREE.MathUtils.damp(
      gridUniforms.uRestored.value,
      restored ? 1.0 : 0.2,
      3,
      dt
    );
    if (groupRef.current) groupRef.current.rotation.y += dt * (reducedMotion ? 0.04 : 0.22);
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* 3 Equilateral LISA Spacecraft Nodes */}
      {vertices.map((pos, i) => (
        <mesh key={i} position={pos} castShadow onUpdate={(s) => s.layers.set(1)}>
          <octahedronGeometry args={[0.16, 0]} />
          <MemoryDissolveMaterial color="#63b8ff" restored={restored} reducedMotion={reducedMotion} />
        </mesh>
      ))}

      {/* Laser Interferometer Triangle Ring */}
      <mesh position={[0, 0.26, 0.01]} rotation={[Math.PI / 2, 0, Math.PI / 6]}>
        <torusGeometry args={[0.78, 0.016, 8, 3]} />
        <meshStandardMaterial
          color="#ff6b6b"
          emissive="#ff4757"
          emissiveIntensity={restored ? 1.8 : 0.6}
        />
      </mesh>

      {/* Rippling Vertex-Shader Spacetime Grid */}
      <mesh position={[0, -0.35, 0]} rotation={[0, 0, 0]}>
        <planeGeometry args={[1.9, 1.9, 20, 20]} />
        <shaderMaterial
          vertexShader={SPACETIME_VERT}
          fragmentShader={SPACETIME_FRAG}
          uniforms={gridUniforms}
          wireframe
          transparent
        />
      </mesh>
    </group>
  );
}

/* ======================== #12 CARBFIX DAC+S BASALT COLUMNS (INSTANCED + uDissolve) ======================== */
function BasaltMineralSculpture({ restored, onSelect }: { restored: boolean; onSelect: () => void }) {
  const colsRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  useEffect(() => {
    if (!colsRef.current) return;
    const dummy = new THREE.Object3D();
    const layout: [number, number, number][] = [
      [0, 0, 1.35],
      [0.36, 0, 1.05],
      [-0.36, 0, 0.95],
      [0.18, 0.31, 1.15],
      [-0.18, 0.31, 0.85],
      [0.18, -0.31, 0.9],
      [-0.18, -0.31, 1.1],
    ];
    layout.forEach(([x, z, h], idx) => {
      dummy.position.set(x, (h - 1.1) * 0.5, z);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      colsRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    colsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += Math.min(delta, 0.1) * (reducedMotion ? 0.03 : 0.2);
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <instancedMesh
        ref={colsRef}
        args={[undefined, undefined, 7]}
        castShadow
        onUpdate={(s) => s.layers.set(1)}
      >
        <cylinderGeometry args={[0.18, 0.19, 1.0, 6]} />
        <MemoryDissolveMaterial
          color={restored ? '#e9eef4' : '#3a4a5e'}
          edgeColorA="#63b8ff"
          edgeColorB="#ffffff"
          restored={restored}
          reducedMotion={reducedMotion}
          metalness={0.28}
          roughness={0.55}
        />
      </instancedMesh>
    </group>
  );
}

function renderRemainingArtifact(ex: Exhibit, restored: boolean, onSelect: () => void) {
  switch (ex.asset.fallbackType) {
    case 'barcodePrism':
      return <OpenFoodFactsSculpture onSelect={onSelect} />;
    case 'petaseEnzyme':
      return (
        <AssetLoader
          modelPath={ex.asset.modelPath}
          targetSize={1.65}
          onSelect={onSelect}
          fallback={<PetaseProcedural onSelect={onSelect} />}
        />
      );
    case 'arthaVisor':
      return <ArthaVisorSculpture onSelect={onSelect} />;
    case 'neuromorphicChip':
      return <NeuromorphicSculpture restored={restored} onSelect={onSelect} />;
    case 'lisaTriangle':
      return <LisaSculpture restored={restored} onSelect={onSelect} />;
    case 'basaltMineral':
      return <BasaltMineralSculpture restored={restored} onSelect={onSelect} />;
    default:
      return null;
  }
}

export function RemainingSculptures() {
  const restoredIds = useMuseumStore((s) => s.restoredIds);
  const requestFocusExhibit = useMuseumStore((s) => s.requestFocusExhibit);

  return (
    <group name="remaining-6-exhibits">
      {REMAINING_EXHIBITS.map((ex) => {
        const [x, y, z] = ex.spatial.position;
        const isRestored = ex.era === 'past' || restoredIds.includes(ex.id);
        return (
          <group key={ex.id} position={[x, y + 2.35, z]}>
            {renderRemainingArtifact(ex, isRestored, () => requestFocusExhibit(ex.id))}
          </group>
        );
      })}
    </group>
  );
}
