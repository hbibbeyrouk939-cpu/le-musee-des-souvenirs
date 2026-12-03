import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EXHIBITS, Exhibit } from '../../data/exhibits';
import { useMuseumStore } from '../../store/useMuseumStore';
import { MemoryDissolveMaterial } from '../shaders/MemoryDissolveMaterial';
import { AssetLoader } from './AssetLoader';

const HERO_EXHIBITS = EXHIBITS.filter((e) => e.isHeroCore);

/* ======================== 1. JWST 18-HEX GOLDEN MIRROR (INSTANCED) ======================== */
function JWSTProcedural({ onSelect }: { onSelect: () => void }) {
  const hexRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  useEffect(() => {
    if (!hexRef.current) return;
    const dummy = new THREE.Object3D();
    const r = 0.34;
    const dx = r * 1.75;
    const dy = r * 1.52;
    // Exact 18-segment honeycomb ring (6 inner + 12 outer, center open for secondary baffle)
    const coords: [number, number][] = [
      // Inner 6
      [dx, 0],
      [-dx, 0],
      [dx * 0.5, dy],
      [-dx * 0.5, dy],
      [dx * 0.5, -dy],
      [-dx * 0.5, -dy],
      // Outer 12
      [dx * 2, 0],
      [-dx * 2, 0],
      [dx * 1.5, dy],
      [-dx * 1.5, dy],
      [dx * 1.5, -dy],
      [-dx * 1.5, -dy],
      [dx, dy * 2],
      [-dx, dy * 2],
      [0, dy * 2],
      [dx, -dy * 2],
      [-dx, -dy * 2],
      [0, -dy * 2],
    ];

    coords.forEach(([x, y], idx) => {
      dummy.position.set(x, y, 0);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      hexRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    hexRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.1);
    groupRef.current.rotation.y += dt * (reducedMotion ? 0.04 : 0.22);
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
        ref={hexRef}
        args={[undefined, undefined, 18]}
        castShadow
        onUpdate={(self) => self.layers.set(1)}
      >
        <cylinderGeometry args={[0.31, 0.31, 0.06, 6]} />
        <meshStandardMaterial color="#f5c94c" metalness={0.95} roughness={0.14} />
      </instancedMesh>

      {/* Secondary Mirror Tripod */}
      <mesh position={[0, 0, 0.95]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.92, 1.85, 3, 1, true]} />
        <meshStandardMaterial color="#1b2230" metalness={0.85} roughness={0.3} wireframe />
      </mesh>

      {/* 5-Layer Kapton Sunshield */}
      {[0, 1, 2].map((layer) => (
        <mesh key={layer} position={[0, -1.15 - layer * 0.07, 0]} rotation={[0.12, Math.PI / 4, 0]}>
          <boxGeometry args={[2.5 - layer * 0.15, 0.018, 1.55 - layer * 0.1]} />
          <meshStandardMaterial color="#c8b9d9" metalness={0.78} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

/* ======================== 2. CRISPR-CAS9 DNA HELIX + AMBER CLEAVAGE PLANE ======================== */
function CrisprProcedural({ onSelect }: { onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const planeRef = useRef<THREE.Mesh>(null);
  const rungsRef = useRef<THREE.InstancedMesh>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  const { strandA, strandB } = useMemo(() => {
    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const angle = t * Math.PI * 3.5;
      const y = (t - 0.5) * 1.9;
      ptsA.push(new THREE.Vector3(Math.cos(angle) * 0.38, y, Math.sin(angle) * 0.38));
      ptsB.push(new THREE.Vector3(-Math.cos(angle) * 0.38, y, -Math.sin(angle) * 0.38));
    }
    return {
      strandA: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 48, 0.045, 10, false),
      strandB: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 48, 0.045, 10, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      strandA.dispose();
      strandB.dispose();
    };
  }, [strandA, strandB]);

  useEffect(() => {
    if (!rungsRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 12; i++) {
      const t = (i + 0.5) / 12;
      const angle = t * Math.PI * 3.5;
      const y = (t - 0.5) * 1.82;
      dummy.position.set(0, y, 0);
      dummy.rotation.set(0, -angle, Math.PI / 2);
      dummy.updateMatrix();
      rungsRef.current.setMatrixAt(i, dummy.matrix);
    }
    rungsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    if (groupRef.current) groupRef.current.rotation.y += dt * (reducedMotion ? 0.05 : 0.45);
    if (planeRef.current && !reducedMotion) {
      planeRef.current.position.y = Math.sin(clock.getElapsedTime() * 1.4) * 0.48;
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
      <mesh geometry={strandA} castShadow onUpdate={(s) => s.layers.set(1)}>
        <meshStandardMaterial color="#e5a95c" metalness={0.78} roughness={0.22} />
      </mesh>
      <mesh geometry={strandB} castShadow onUpdate={(s) => s.layers.set(1)}>
        <meshStandardMaterial color="#d8e3f0" metalness={0.65} roughness={0.28} />
      </mesh>
      <instancedMesh ref={rungsRef} args={[undefined, undefined, 12]}>
        <cylinderGeometry args={[0.02, 0.02, 0.74, 8]} />
        <meshStandardMaterial color="#586980" metalness={0.7} roughness={0.35} />
      </instancedMesh>
      {/* Amber Optical Cleavage Plane */}
      <mesh ref={planeRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.76, 36]} />
        <meshStandardMaterial
          color="#ffb347"
          emissive="#ff931e"
          emissiveIntensity={1.1}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/* ======================== 3. OCEAN CLEANUP & MR TURBINO VORTEX ======================== */
function OceanVortexProcedural({ onSelect }: { onSelect: () => void }) {
  const vortexRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  useFrame((_, delta) => {
    if (!vortexRef.current) return;
    vortexRef.current.rotation.y += Math.min(delta, 0.1) * (reducedMotion ? 0.08 : 0.85);
  });

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Sculpted Coral Reef Base */}
      <mesh position={[0, -0.45, 0]} castShadow onUpdate={(s) => s.layers.set(1)}>
        <dodecahedronGeometry args={[0.62, 1]} />
        <meshStandardMaterial color="#d4a373" roughness={0.78} metalness={0.05} />
      </mesh>

      {/* Hydrodynamic Mr Turbino Glass Vortex */}
      <group ref={vortexRef} position={[0, 0.32, 0]}>
        {[0, 1, 2, 3].map((idx) => (
          <mesh key={idx} position={[0, idx * 0.24 - 0.3, 0]} rotation={[Math.PI / 2, 0, idx * 0.6]}>
            <torusGeometry args={[0.25 + idx * 0.16, 0.028, 12, 40]} />
            <meshStandardMaterial
              color="#46d3a7"
              emissive="#1e9c78"
              emissiveIntensity={0.65}
              transparent
              opacity={0.72}
              roughness={0.15}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ======================== 4. mRNA CANCER VACCINE (FUTURE 2046 + uDissolve) ======================== */
function MrnaSculpture({ restored, onSelect }: { restored: boolean; onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += Math.min(delta, 0.1) * (reducedMotion ? 0.05 : 0.35);
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Lipid Nanoparticle Outer Capsule */}
      <mesh castShadow onUpdate={(s) => s.layers.set(1)}>
        <icosahedronGeometry args={[0.68, 2]} />
        <MemoryDissolveMaterial color="#5ce1e6" restored={restored} reducedMotion={reducedMotion} />
      </mesh>
      {/* Orbiting T-Cell Spheres */}
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.98, Math.sin(a * 2) * 0.28, Math.sin(a) * 0.98]}>
            <sphereGeometry args={[0.11, 16, 16]} />
            <MemoryDissolveMaterial
              color="#f4c95d"
              restored={restored}
              reducedMotion={reducedMotion}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/* ======================== 5. MOF CRYSTALLINE LATTICE (INSTANCED + uDissolve) ======================== */
function MofLatticeSculpture({ restored, onSelect }: { restored: boolean; onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const nodesRef = useRef<THREE.InstancedMesh>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  useEffect(() => {
    if (!nodesRef.current) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          dummy.position.set(x * 0.44, y * 0.44, z * 0.44);
          dummy.scale.setScalar((x === 0 && y === 0 && z === 0) ? 1.35 : 0.85);
          dummy.updateMatrix();
          nodesRef.current.setMatrixAt(idx++, dummy.matrix);
        }
      }
    }
    nodesRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += Math.min(delta, 0.1) * (reducedMotion ? 0.04 : 0.3);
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
        ref={nodesRef}
        args={[undefined, undefined, 27]}
        castShadow
        onUpdate={(s) => s.layers.set(1)}
      >
        <octahedronGeometry args={[0.14, 0]} />
        <MemoryDissolveMaterial color="#4de8b2" restored={restored} reducedMotion={reducedMotion} />
      </instancedMesh>
      {/* Lattice Frame Cage */}
      <mesh onUpdate={(s) => s.layers.set(1)}>
        <boxGeometry args={[0.92, 0.92, 0.92]} />
        <meshStandardMaterial color="#67e8ed" wireframe transparent opacity={restored ? 0.65 : 0.25} />
      </mesh>
    </group>
  );
}

/* ======================== 6. ITER MAGNETIC TOKAMAK (INSTANCED COILS + uDissolve) ======================== */
function IterTokamakSculpture({ restored, onSelect }: { restored: boolean; onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const coilsRef = useRef<THREE.InstancedMesh>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  useEffect(() => {
    if (!coilsRef.current) return;
    const dummy = new THREE.Object3D();
    const count = 18;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.66, 0, Math.sin(a) * 0.66);
      dummy.rotation.set(0, -a, 0);
      dummy.updateMatrix();
      coilsRef.current.setMatrixAt(i, dummy.matrix);
    }
    coilsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += Math.min(delta, 0.1) * (reducedMotion ? 0.05 : 0.38);
  });

  return (
    <group
      ref={groupRef}
      rotation={[0.25, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Swirling Plasma Torus Core */}
      <mesh rotation={[Math.PI / 2, 0, 0]} onUpdate={(s) => s.layers.set(1)}>
        <torusGeometry args={[0.66, 0.2, 20, 48]} />
        <MemoryDissolveMaterial
          color="#5ce1e6"
          edgeColorA="#5ce1e6"
          edgeColorB="#ff9e44"
          restored={restored}
          reducedMotion={reducedMotion}
          metalness={0.45}
          roughness={0.15}
        />
      </mesh>

      {/* 18 Toroidal Magnetic Field Coils (InstancedMesh = 1 Draw Call) */}
      <instancedMesh ref={coilsRef} args={[undefined, undefined, 18]} castShadow>
        <torusGeometry args={[0.31, 0.032, 10, 24]} />
        <meshStandardMaterial color="#d6b26e" metalness={0.9} roughness={0.22} />
      </instancedMesh>
    </group>
  );
}

/* ======================== HERO SCULPTURE DISPATCHER ======================== */
function renderHeroArtifact(ex: Exhibit, restored: boolean, onSelect: () => void) {
  switch (ex.asset.fallbackType) {
    case 'jwstMirror':
      return (
        <AssetLoader
          modelPath={ex.asset.modelPath}
          targetSize={3.2}
          onSelect={onSelect}
          fallback={<JWSTProcedural onSelect={onSelect} />}
        />
      );
    case 'dnaHelix':
      return (
        <AssetLoader
          modelPath={ex.asset.modelPath}
          targetSize={1.75}
          onSelect={onSelect}
          fallback={<CrisprProcedural onSelect={onSelect} />}
        />
      );
    case 'oceanVortex':
      return (
        <AssetLoader
          modelPath={ex.asset.modelPath}
          targetSize={1.65}
          onSelect={onSelect}
          fallback={<OceanVortexProcedural onSelect={onSelect} />}
        />
      );
    case 'mrnaCapsule':
      return <MrnaSculpture restored={restored} onSelect={onSelect} />;
    case 'mofLattice':
      return <MofLatticeSculpture restored={restored} onSelect={onSelect} />;
    case 'iterTokamak':
      return <IterTokamakSculpture restored={restored} onSelect={onSelect} />;
    default:
      return null;
  }
}

export function HeroSculptures() {
  const restoredIds = useMuseumStore((s) => s.restoredIds);
  const requestFocusExhibit = useMuseumStore((s) => s.requestFocusExhibit);

  return (
    <group name="hero-6-exhibits">
      {HERO_EXHIBITS.map((ex) => {
        const [x, y, z] = ex.spatial.position;
        const elevation = ex.id === 'jwst-telescope' ? y : y + 2.4;
        const isRestored = ex.era === 'past' || restoredIds.includes(ex.id);

        return (
          <group key={ex.id} position={[x, elevation, z]}>
            {renderHeroArtifact(ex, isRestored, () => requestFocusExhibit(ex.id))}
          </group>
        );
      })}
    </group>
  );
}
