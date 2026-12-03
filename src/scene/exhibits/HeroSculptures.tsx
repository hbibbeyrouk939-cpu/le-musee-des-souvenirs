import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EXHIBITS, Exhibit } from '../../data/exhibits';
import { useMuseumStore } from '../../store/useMuseumStore';
import { MemoryDissolveMaterial } from '../shaders/MemoryDissolveMaterial';
import { AssetLoader } from './AssetLoader';

const HERO_EXHIBITS = EXHIBITS.filter((e) => e.isHeroCore);

/* ======================== 1. JWST HIGH-DETAIL GOLDEN OBSERVATORY ======================== */
function JWSTProcedural({ onSelect }: { onSelect: () => void }) {
  const hexRef = useRef<THREE.InstancedMesh>(null);
  const backplateRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  // Authentic kite-shaped 5-layer Kapton sunshield geometry
  const sunshieldGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 1.75);
    shape.lineTo(1.25, 0.2);
    shape.lineTo(0, -1.45);
    shape.lineTo(-1.25, 0.2);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
  }, []);

  // 3 precision carbon-fiber secondary mirror support struts
  const struts = useMemo(() => {
    const topOrigin = new THREE.Vector3(0, 1.12, 0.04);
    const leftOrigin = new THREE.Vector3(-0.98, -0.78, 0.04);
    const rightOrigin = new THREE.Vector3(0.98, -0.78, 0.04);
    const secTarget = new THREE.Vector3(0, 0.0, 1.48);
    return [topOrigin, leftOrigin, rightOrigin].map(
      (o) => new THREE.TubeGeometry(new THREE.LineCurve3(o, secTarget), 4, 0.022, 8, false)
    );
  }, []);

  useEffect(() => {
    return () => {
      sunshieldGeo.dispose();
      struts.forEach((g) => g.dispose());
    };
  }, [sunshieldGeo, struts]);

  useEffect(() => {
    if (!hexRef.current || !backplateRef.current) return;
    const dummy = new THREE.Object3D();
    const r = 0.34;
    const dx = r * 1.78;
    const dy = r * 1.54;
    const coords: [number, number][] = [
      // Inner 6
      [dx, 0], [-dx, 0], [dx * 0.5, dy], [-dx * 0.5, dy], [dx * 0.5, -dy], [-dx * 0.5, -dy],
      // Outer 12
      [dx * 2, 0], [-dx * 2, 0], [dx * 1.5, dy], [-dx * 1.5, dy], [dx * 1.5, -dy], [-dx * 1.5, -dy],
      [dx, dy * 2], [-dx, dy * 2], [0, dy * 2], [dx, -dy * 2], [-dx, -dy * 2], [0, -dy * 2],
    ];

    coords.forEach(([x, y], idx) => {
      // Subtle parabolic dish curvature toward focal point
      const dist = Math.hypot(x, y);
      const zCurve = dist * dist * 0.095;
      dummy.position.set(x, y, zCurve);
      dummy.rotation.set(Math.PI / 2 - y * 0.09, x * 0.09, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      hexRef.current!.setMatrixAt(idx, dummy.matrix);

      // Matte black beryllium actuator backing cell behind each gold mirror
      dummy.position.set(x, y, zCurve - 0.055);
      dummy.scale.set(1.04, 1.4, 1.04);
      dummy.updateMatrix();
      backplateRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    hexRef.current.instanceMatrix.needsUpdate = true;
    backplateRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(({ clock }, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.1);
    groupRef.current.rotation.y += dt * (reducedMotion ? 0.03 : 0.18);
    if (!reducedMotion) {
      groupRef.current.position.y = Math.sin(clock.getElapsedTime() * 0.7) * 0.14;
    }
  });

  return (
    <group
      ref={groupRef}
      scale={1.18}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* 18 Beveled Gold-Coated Hexagonal Mirror Segments */}
      <instancedMesh
        ref={hexRef}
        args={[undefined, undefined, 18]}
        castShadow
        onUpdate={(self) => self.layers.set(1)}
      >
        <cylinderGeometry args={[0.315, 0.325, 0.045, 6]} />
        <meshStandardMaterial
          color="#f9cf4f"
          emissive="#8a5a0c"
          emissiveIntensity={0.28}
          metalness={0.97}
          roughness={0.09}
        />
      </instancedMesh>

      {/* 18 Dark Beryllium Structural Backplates */}
      <instancedMesh ref={backplateRef} args={[undefined, undefined, 18]}>
        <cylinderGeometry args={[0.32, 0.32, 0.04, 6]} />
        <meshStandardMaterial color="#181f2c" metalness={0.82} roughness={0.35} />
      </instancedMesh>

      {/* Central Optical Baffle Cone (Aft Optics Subsystem) */}
      <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.14, 0.28, 0.42, 16]} />
        <meshStandardMaterial color="#141a24" metalness={0.75} roughness={0.4} />
      </mesh>

      {/* ISIM Instrument Module Behind Primary Mirror */}
      <mesh position={[0, 0, -0.32]}>
        <boxGeometry args={[1.05, 1.05, 0.48]} />
        <meshStandardMaterial color="#1f2736" metalness={0.8} roughness={0.32} />
      </mesh>

      {/* 3 Precision Tripod Struts & Golden Secondary Mirror Housing */}
      {struts.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshStandardMaterial color="#252e40" metalness={0.88} roughness={0.26} />
        </mesh>
      ))}
      <mesh position={[0, 0, 1.48]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.16, 0.21, 0.14, 24]} />
        <meshStandardMaterial color="#1c2433" metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, 1.4]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.03, 24]} />
        <meshStandardMaterial color="#ffd966" metalness={0.98} roughness={0.08} />
      </mesh>

      {/* Authentic 5-Layer Diamond Kapton Sunshield */}
      {[0, 1, 2, 3, 4].map((layer) => {
        const s = 1.0 - layer * 0.045;
        return (
          <mesh
            key={layer}
            geometry={sunshieldGeo}
            position={[0, -1.24 - layer * 0.075, 0.15]}
            rotation={[Math.PI / 2 + 0.08, 0, 0]}
            scale={[s, s, 1]}
          >
            <meshStandardMaterial
              color={layer === 0 ? '#e3d5f2' : layer === 4 ? '#f2b8d4' : '#c6b4df'}
              metalness={0.88}
              roughness={0.18}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}

      {/* Spacecraft Bus & Golden Solar Array Under Sunshield */}
      <mesh position={[0, -1.75, -0.25]}>
        <boxGeometry args={[0.72, 0.34, 0.85]} />
        <meshStandardMaterial color="#c9a554" metalness={0.88} roughness={0.28} />
      </mesh>
      <mesh position={[0, -1.78, -1.25]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[0.38, 0.02, 1.1]} />
        <meshStandardMaterial color="#1e407a" emissive="#122b57" emissiveIntensity={0.45} metalness={0.75} roughness={0.2} />
      </mesh>
    </group>
  );
}

/* ======================== 2. CRISPR-CAS9 HIGH-DETAIL DNA + CAS9 ENZYME SHELL ======================== */
function CrisprProcedural({ onSelect }: { onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const cleavageRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  const { strandA, strandB, guideRna, basePairs } = useMemo(() => {
    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    const ptsRna: THREE.Vector3[] = [];
    const segs = 40;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const angle = t * Math.PI * 4.0;
      const y = (t - 0.5) * 2.15;
      ptsA.push(new THREE.Vector3(Math.cos(angle) * 0.42, y, Math.sin(angle) * 0.42));
      ptsB.push(new THREE.Vector3(-Math.cos(angle) * 0.42, y, -Math.sin(angle) * 0.42));
      if (t >= 0.25 && t <= 0.78) {
        const ra = angle + 0.55;
        ptsRna.push(new THREE.Vector3(Math.cos(ra) * 0.56, y, Math.sin(ra) * 0.56));
      }
    }

    const pairColors: [string, string][] = [
      ['#f4b942', '#4fd1c5'], // A-T
      ['#ff7b7b', '#7aa7ff'], // G-C
    ];
    const pairs = Array.from({ length: 16 }, (_, i) => {
      const t = (i + 0.5) / 16;
      const angle = t * Math.PI * 4.0;
      const y = (t - 0.5) * 2.02;
      const [c1, c2] = pairColors[i % 2];
      return { angle, y, c1, c2 };
    });

    return {
      strandA: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 72, 0.052, 12, false),
      strandB: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 72, 0.052, 12, false),
      guideRna: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsRna), 36, 0.036, 10, false),
      basePairs: pairs,
    };
  }, []);

  useEffect(() => {
    return () => {
      strandA.dispose();
      strandB.dispose();
      guideRna.dispose();
    };
  }, [strandA, strandB, guideRna]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    if (groupRef.current) groupRef.current.rotation.y += dt * (reducedMotion ? 0.05 : 0.42);
    if (cleavageRef.current && !reducedMotion) {
      const t = clock.getElapsedTime();
      cleavageRef.current.position.y = Math.sin(t * 1.35) * 0.42;
      cleavageRef.current.rotation.z = t * 0.6;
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
      {/* Dual Sculpted Sugar-Phosphate Backbones */}
      <mesh geometry={strandA} castShadow onUpdate={(s) => s.layers.set(1)}>
        <meshStandardMaterial color="#eab664" metalness={0.85} roughness={0.18} />
      </mesh>
      <mesh geometry={strandB} castShadow onUpdate={(s) => s.layers.set(1)}>
        <meshStandardMaterial color="#dce8f8" metalness={0.78} roughness={0.22} />
      </mesh>

      {/* Glowing Guide-RNA Ribbon */}
      <mesh geometry={guideRna}>
        <meshStandardMaterial
          color="#67e8ed"
          emissive="#25b8c7"
          emissiveIntensity={1.2}
          roughness={0.2}
          metalness={0.5}
        />
      </mesh>

      {/* 16 Color-Coded Nucleotide Base Pairs + Hydrogen Bond Nodes */}
      {basePairs.map((bp, i) => (
        <group key={i} position={[0, bp.y, 0]} rotation={[0, -bp.angle, 0]}>
          <mesh position={[0.19, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.024, 0.024, 0.38, 10]} />
            <meshStandardMaterial color={bp.c1} emissive={bp.c1} emissiveIntensity={0.35} roughness={0.25} />
          </mesh>
          <mesh position={[-0.19, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.024, 0.024, 0.38, 10]} />
            <meshStandardMaterial color={bp.c2} emissive={bp.c2} emissiveIntensity={0.35} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffd98a" emissiveIntensity={0.65} />
          </mesh>
        </group>
      ))}

      {/* Translucent Sculpted Cas9 Molecular Ribonucleoprotein Lobe */}
      <mesh position={[0.14, 0.05, 0]} scale={[1.15, 0.72, 1.05]}>
        <icosahedronGeometry args={[0.68, 2]} />
        <meshStandardMaterial
          color="#7ab8e8"
          emissive="#1c4a70"
          emissiveIntensity={0.35}
          transparent
          opacity={0.2}
          roughness={0.12}
          metalness={0.2}
        />
      </mesh>

      {/* Animated Amber Optical Cleavage Laser Ring */}
      <group ref={cleavageRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.68, 0.022, 12, 48]} />
          <meshStandardMaterial
            color="#ffba52"
            emissive="#ff931e"
            emissiveIntensity={1.9}
            roughness={0.15}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.45, 0.72, 48]} />
          <meshStandardMaterial
            color="#ffb347"
            emissive="#ff931e"
            emissiveIntensity={0.85}
            transparent
            opacity={0.28}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}

/* ======================== 3. OCEAN CLEANUP & MR TURBINO HYDRODYNAMIC VORTEX ======================== */
function OceanVortexProcedural({ onSelect }: { onSelect: () => void }) {
  const vortexRef = useRef<THREE.Group>(null);
  const impellerRef = useRef<THREE.Group>(null);
  const bubblesRef = useRef<THREE.InstancedMesh>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  // Twin helical water-vortex ribbons rising upward
  const { helixA, helixB } = useMemo(() => {
    const makeHelix = (phase: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 36; i++) {
        const t = i / 36;
        const angle = t * Math.PI * 5.2 + phase;
        const r = 0.22 + t * 0.54;
        const y = -0.35 + t * 1.45;
        pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.026, 8, false);
    };
    return { helixA: makeHelix(0), helixB: makeHelix(Math.PI) };
  }, []);

  useEffect(() => {
    return () => {
      helixA.dispose();
      helixB.dispose();
    };
  }, [helixA, helixB]);

  useEffect(() => {
    if (!bubblesRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 28; i++) {
      const t = i / 28;
      const a = t * Math.PI * 8;
      const r = 0.24 + t * 0.48;
      dummy.position.set(Math.cos(a) * r, -0.3 + t * 1.35, Math.sin(a) * r);
      dummy.scale.setScalar(0.55 + (i % 4) * 0.25);
      dummy.updateMatrix();
      bubblesRef.current.setMatrixAt(i, dummy.matrix);
    }
    bubblesRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    if (vortexRef.current) vortexRef.current.rotation.y += dt * (reducedMotion ? 0.08 : 0.95);
    if (impellerRef.current) impellerRef.current.rotation.y -= dt * (reducedMotion ? 0.1 : 2.1);
  });

  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Sculpted Organic Reef Cluster Base */}
      <group position={[0, -0.58, 0]} onUpdate={(s) => s.layers.set(1)}>
        <mesh castShadow>
          <dodecahedronGeometry args={[0.58, 2]} />
          <meshStandardMaterial color="#cfa072" roughness={0.72} metalness={0.08} />
        </mesh>
        {[
          [0.36, 0.16, 0.22, 0.26, '#e0896b'],
          [-0.38, 0.12, 0.18, 0.24, '#d9a56c'],
          [0.08, 0.2, -0.36, 0.22, '#e89d76'],
        ].map(([x, y, z, r, hex], i) => (
          <mesh key={i} position={[x as number, y as number, z as number]} castShadow>
            <icosahedronGeometry args={[r as number, 1]} />
            <meshStandardMaterial color={hex as string} roughness={0.65} />
          </mesh>
        ))}
      </group>

      {/* Mr Turbino Stainless Hydrodynamic Collector Ring */}
      <mesh position={[0, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.045, 14, 40]} />
        <meshStandardMaterial color="#d8e4f0" metalness={0.92} roughness={0.18} />
      </mesh>

      {/* Rotating Passive Hydro-Impeller Blades */}
      <group ref={impellerRef} position={[0, -0.22, 0]}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2]} rotation={[0.35, -a, 0]}>
              <boxGeometry args={[0.24, 0.03, 0.08]} />
              <meshStandardMaterial color="#e0bc75" metalness={0.9} roughness={0.2} />
            </mesh>
          );
        })}
      </group>

      {/* Swirling Aquamarine Helical Vortex Ribbons & Micro-Bubbles */}
      <group ref={vortexRef} position={[0, 0.12, 0]}>
        <mesh geometry={helixA}>
          <meshStandardMaterial
            color="#46e3b7"
            emissive="#1aa882"
            emissiveIntensity={0.95}
            transparent
            opacity={0.82}
            roughness={0.12}
          />
        </mesh>
        <mesh geometry={helixB}>
          <meshStandardMaterial
            color="#67e8ed"
            emissive="#25b8cc"
            emissiveIntensity={0.85}
            transparent
            opacity={0.75}
            roughness={0.12}
          />
        </mesh>
        <instancedMesh ref={bubblesRef} args={[undefined, undefined, 28]}>
          <sphereGeometry args={[0.04, 10, 10]} />
          <meshStandardMaterial
            color="#c2faff"
            emissive="#5ce1e6"
            emissiveIntensity={0.9}
            transparent
            opacity={0.85}
            roughness={0.08}
          />
        </instancedMesh>
      </group>
    </group>
  );
}

/* ======================== 4. mRNA CANCER VACCINE (LIPID NANOPARTICLE + COILED mRNA + T-CELLS) ======================== */
function MrnaSculpture({ restored, onSelect }: { restored: boolean; onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const spikesRef = useRef<THREE.InstancedMesh>(null);
  const orbitRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  // Coiled internal mRNA strand visible inside the lipid nanoparticle
  const mrnaCoilGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      const a = t * Math.PI * 7.0;
      const r = Math.sin(t * Math.PI) * 0.42;
      const y = (t - 0.5) * 0.85;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 72, 0.032, 10, false);
  }, []);

  useEffect(() => {
    return () => {
      mrnaCoilGeo.dispose();
    };
  }, [mrnaCoilGeo]);

  // 42 Fibonacci-distributed PEG-lipid surface receptor spikes
  useEffect(() => {
    if (!spikesRef.current) return;
    const dummy = new THREE.Object3D();
    const count = 42;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      const dir = new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius).normalize();
      dummy.position.copy(dir).multiplyScalar(0.68);
      dummy.quaternion.setFromUnitVectors(up, dir);
      dummy.updateMatrix();
      spikesRef.current.setMatrixAt(i, dummy.matrix);
    }
    spikesRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    if (groupRef.current) groupRef.current.rotation.y += dt * (reducedMotion ? 0.05 : 0.32);
    if (orbitRef.current) orbitRef.current.rotation.y -= dt * (reducedMotion ? 0.06 : 0.52);
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Glowing Internal Coiled mRNA Blueprint */}
      <mesh geometry={mrnaCoilGeo}>
        <meshStandardMaterial
          color="#ffd56b"
          emissive="#ffaa2b"
          emissiveIntensity={restored ? 1.85 : 0.65}
          roughness={0.2}
        />
      </mesh>

      {/* Translucent Lipid Bilayer Nanoparticle Shell with Dissolve Shader */}
      <mesh castShadow onUpdate={(s) => s.layers.set(1)}>
        <icosahedronGeometry args={[0.64, 3]} />
        <MemoryDissolveMaterial
          color="#5ce1e6"
          restored={restored}
          reducedMotion={reducedMotion}
          metalness={0.35}
          roughness={0.14}
        />
      </mesh>

      {/* 42 Instanced PEG-Lipid Receptor Spikes */}
      <instancedMesh ref={spikesRef} args={[undefined, undefined, 42]}>
        <cylinderGeometry args={[0.026, 0.012, 0.18, 8]} />
        <meshStandardMaterial
          color="#9cf2f7"
          emissive="#32c9d4"
          emissiveIntensity={restored ? 1.0 : 0.3}
          metalness={0.75}
          roughness={0.2}
        />
      </instancedMesh>

      {/* Orbiting Activated T-Cell Immune Sentinels */}
      <group ref={orbitRef}>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 1.06, Math.sin(a * 2) * 0.34, Math.sin(a) * 1.06]}>
              <mesh>
                <icosahedronGeometry args={[0.12, 1]} />
                <MemoryDissolveMaterial
                  color="#f4c95d"
                  restored={restored}
                  reducedMotion={reducedMotion}
                />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.17, 0.014, 8, 24]} />
                <meshStandardMaterial color="#67e8ed" emissive="#67e8ed" emissiveIntensity={1.2} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/* ======================== 5. MOF RETICULAR CRYSTAL LATTICE + CONDENSED WATER DROPS ======================== */
function MofLatticeSculpture({ restored, onSelect }: { restored: boolean; onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const nodesRef = useRef<THREE.InstancedMesh>(null);
  const strutsRef = useRef<THREE.InstancedMesh>(null);
  const dropsRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  // Teardrop condensed water droplet geometry via LatheGeometry
  const dropletGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.09),
      new THREE.Vector2(0.06, -0.05),
      new THREE.Vector2(0.065, 0.0),
      new THREE.Vector2(0.035, 0.065),
      new THREE.Vector2(0.0, 0.12),
    ];
    return new THREE.LatheGeometry(pts, 16);
  }, []);

  useEffect(() => {
    return () => {
      dropletGeo.dispose();
    };
  }, [dropletGeo]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const step = 0.5;
    if (nodesRef.current) {
      let idx = 0;
      for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
          for (let z = -1; z <= 1; z++) {
            dummy.position.set(x * step, y * step, z * step);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.setScalar(x === 0 && y === 0 && z === 0 ? 1.4 : 0.92);
            dummy.updateMatrix();
            nodesRef.current.setMatrixAt(idx++, dummy.matrix);
          }
        }
      }
      nodesRef.current.instanceMatrix.needsUpdate = true;
    }

    // 54 Organic Linker Struts connecting every adjacent node along X, Y, Z axes
    if (strutsRef.current) {
      let sIdx = 0;
      for (let a = -1; a <= 1; a++) {
        for (let b = -1; b <= 1; b++) {
          for (let seg = 0; seg < 2; seg++) {
            const mid = (seg - 0.5) * step;
            // X-axis strut
            dummy.position.set(mid, a * step, b * step);
            dummy.rotation.set(0, 0, Math.PI / 2);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            strutsRef.current.setMatrixAt(sIdx++, dummy.matrix);
            // Y-axis strut
            dummy.position.set(a * step, mid, b * step);
            dummy.rotation.set(0, 0, 0);
            dummy.updateMatrix();
            strutsRef.current.setMatrixAt(sIdx++, dummy.matrix);
            // Z-axis strut
            dummy.position.set(a * step, b * step, mid);
            dummy.rotation.set(Math.PI / 2, 0, 0);
            dummy.updateMatrix();
            strutsRef.current.setMatrixAt(sIdx++, dummy.matrix);
          }
        }
      }
      strutsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    if (groupRef.current) groupRef.current.rotation.y += dt * (reducedMotion ? 0.04 : 0.28);
    if (dropsRef.current && !reducedMotion) {
      dropsRef.current.position.y = Math.sin(clock.getElapsedTime() * 1.5) * 0.12;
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
      {/* 27 Reticular Metal-Cluster Octahedra */}
      <instancedMesh
        ref={nodesRef}
        args={[undefined, undefined, 27]}
        castShadow
        onUpdate={(s) => s.layers.set(1)}
      >
        <octahedronGeometry args={[0.11, 0]} />
        <MemoryDissolveMaterial color="#4de8b2" restored={restored} reducedMotion={reducedMotion} />
      </instancedMesh>

      {/* 54 Precision Organic Linker Struts */}
      <instancedMesh ref={strutsRef} args={[undefined, undefined, 54]}>
        <cylinderGeometry args={[0.018, 0.018, 0.46, 8]} />
        <meshStandardMaterial
          color="#d6b26e"
          emissive="#45310f"
          emissiveIntensity={restored ? 0.65 : 0.2}
          metalness={0.88}
          roughness={0.22}
        />
      </instancedMesh>

      {/* Glistening Condensed Atmospheric Water Droplets Rising from Pores */}
      <group ref={dropsRef}>
        {[
          [0.26, 0.68, 0.22],
          [-0.28, 0.78, -0.18],
          [0.0, 0.88, 0.0],
          [0.22, -0.1, -0.25],
          [-0.24, 0.25, 0.24],
        ].map(([x, y, z], i) => (
          <mesh key={i} geometry={dropletGeo} position={[x, y, z]}>
            <meshStandardMaterial
              color="#9cf0ff"
              emissive="#3ec8e8"
              emissiveIntensity={restored ? 1.4 : 0.4}
              roughness={0.06}
              metalness={0.2}
              transparent
              opacity={0.9}
            />
          </mesh>
        ))}
      </group>

      {/* Solar Collector Halo Ring */}
      <mesh position={[0, -0.78, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.88, 0.025, 10, 48]} />
        <meshStandardMaterial color="#f4c95d" emissive="#c48a2d" emissiveIntensity={0.8} metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}

/* ======================== 6. ITER MAGNETIC FUSION TOKAMAK (TRUE D-SHAPED COILS + PLASMA) ======================== */
function IterTokamakSculpture({ restored, onSelect }: { restored: boolean; onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const plasmaRef = useRef<THREE.Mesh>(null);
  const coilsRef = useRef<THREE.InstancedMesh>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  // Authentic D-shaped Toroidal Field (TF) coil geometry
  const dCoilGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [
      new THREE.Vector3(-0.22, -0.42, 0),
      new THREE.Vector3(-0.22, 0.42, 0),
      new THREE.Vector3(0.08, 0.46, 0),
      new THREE.Vector3(0.32, 0.24, 0),
      new THREE.Vector3(0.36, 0.0, 0),
      new THREE.Vector3(0.32, -0.24, 0),
      new THREE.Vector3(0.08, -0.46, 0),
    ];
    const curve = new THREE.CatmullRomCurve3(pts, true);
    return new THREE.TubeGeometry(curve, 32, 0.032, 8, true);
  }, []);

  useEffect(() => {
    return () => {
      dCoilGeo.dispose();
    };
  }, [dCoilGeo]);

  useEffect(() => {
    if (!coilsRef.current) return;
    const dummy = new THREE.Object3D();
    const count = 18;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62);
      dummy.rotation.set(0, -a, 0);
      dummy.updateMatrix();
      coilsRef.current.setMatrixAt(i, dummy.matrix);
    }
    coilsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    if (groupRef.current) groupRef.current.rotation.y += dt * (reducedMotion ? 0.04 : 0.3);
    if (plasmaRef.current) plasmaRef.current.rotation.z += dt * (reducedMotion ? 0.08 : 1.4);
  });

  return (
    <group
      ref={groupRef}
      rotation={[0.24, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Central Solenoid Superconducting Magnet Column */}
      <mesh castShadow onUpdate={(s) => s.layers.set(1)}>
        <cylinderGeometry args={[0.22, 0.22, 1.05, 24]} />
        <meshStandardMaterial color="#243147" metalness={0.88} roughness={0.26} />
      </mesh>
      <mesh position={[0, 0.54, 0]}>
        <cylinderGeometry args={[0.27, 0.24, 0.08, 24]} />
        <meshStandardMaterial color="#e0bc75" metalness={0.94} roughness={0.18} />
      </mesh>

      {/* Burning 150-Million-Degree Plasma Torus Core */}
      <mesh rotation={[Math.PI / 2, 0, 0]} onUpdate={(s) => s.layers.set(1)}>
        <torusGeometry args={[0.64, 0.2, 24, 64]} />
        <MemoryDissolveMaterial
          color="#67e8ed"
          edgeColorA="#67e8ed"
          edgeColorB="#ff9e44"
          restored={restored}
          reducedMotion={reducedMotion}
          metalness={0.35}
          roughness={0.12}
        />
      </mesh>

      {/* Swirling Helical Magnetic Plasma Filament Inside Core */}
      <mesh ref={plasmaRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusKnotGeometry args={[0.64, 0.045, 96, 10, 2, 5]} />
        <meshStandardMaterial
          color="#ffb86c"
          emissive="#ff7b29"
          emissiveIntensity={restored ? 2.2 : 0.7}
          transparent
          opacity={0.85}
          roughness={0.15}
        />
      </mesh>

      {/* 18 Authentic D-Shaped Toroidal Field Coils (1 Draw Call) */}
      <instancedMesh ref={coilsRef} args={[undefined, undefined, 18]} geometry={dCoilGeo} castShadow>
        <meshStandardMaterial color="#dfb86c" metalness={0.93} roughness={0.2} />
      </instancedMesh>

      {/* 4 Horizontal Poloidal Field (PF) Outer Rings */}
      {[
        [0.44, 0.92],
        [0.18, 1.06],
        [-0.18, 1.06],
        [-0.44, 0.92],
      ].map(([y, r], i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.026, 10, 64]} />
          <meshStandardMaterial color="#8fa8c8" metalness={0.86} roughness={0.25} />
        </mesh>
      ))}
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
          targetSize={3.6}
          onSelect={onSelect}
          fallback={<JWSTProcedural onSelect={onSelect} />}
        />
      );
    case 'dnaHelix':
      return (
        <AssetLoader
          modelPath={ex.asset.modelPath}
          targetSize={1.95}
          onSelect={onSelect}
          fallback={<CrisprProcedural onSelect={onSelect} />}
        />
      );
    case 'oceanVortex':
      return (
        <AssetLoader
          modelPath={ex.asset.modelPath}
          targetSize={1.85}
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
        const elevation = ex.id === 'jwst-telescope' ? y + 1.2 : y + 2.48;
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
