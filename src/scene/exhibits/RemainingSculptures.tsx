import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EXHIBITS, Exhibit } from '../../data/exhibits';
import { useMuseumStore } from '../../store/useMuseumStore';
import { MemoryDissolveMaterial } from '../shaders/MemoryDissolveMaterial';
import { AssetLoader } from './AssetLoader';

const REMAINING_EXHIBITS = EXHIBITS.filter((e) => !e.isHeroCore);

/* ======================== #2 OPEN FOOD FACTS (OPTICAL PRISM + NUTRI-SCORE CRYSTALS + CITIZEN ORBIT) ======================== */
function OpenFoodFactsSculpture({ onSelect }: { onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const orbitRef = useRef<THREE.Group>(null);
  const nodesRef = useRef<THREE.InstancedMesh>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  const nutriColors = ['#038141', '#85bb2f', '#fecb02', '#ee8100', '#e63e11'];

  useEffect(() => {
    if (!nodesRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const r = 0.86 + (i % 3) * 0.14;
      const y = ((i % 5) - 2) * 0.22;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.scale.setScalar(0.7 + (i % 3) * 0.22);
      dummy.updateMatrix();
      nodesRef.current.setMatrixAt(i, dummy.matrix);
    }
    nodesRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    if (groupRef.current) groupRef.current.rotation.y += dt * (reducedMotion ? 0.04 : 0.28);
    if (orbitRef.current) orbitRef.current.rotation.y -= dt * (reducedMotion ? 0.03 : 0.45);
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Sculpted Hexagonal Optical Glass Prism Core */}
      <mesh castShadow onUpdate={(s) => s.layers.set(1)}>
        <cylinderGeometry args={[0.42, 0.42, 1.42, 6]} />
        <meshStandardMaterial
          color="#dff2ff"
          emissive="#2b4e78"
          emissiveIntensity={0.32}
          roughness={0.08}
          metalness={0.25}
          transparent
          opacity={0.76}
        />
      </mesh>
      {/* Top & Bottom Gilded Brass Optical Caps */}
      {[0.74, -0.74].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 0.06, 6]} />
          <meshStandardMaterial color="#e0bc75" metalness={0.94} roughness={0.18} />
        </mesh>
      ))}

      {/* Glowing 3D Barcode Light-Bars Inside Prism */}
      {[-0.24, -0.14, -0.06, 0.04, 0.14, 0.24].map((x, i) => (
        <mesh key={i} position={[x, 0, 0.44]}>
          <boxGeometry args={[i % 2 === 0 ? 0.036 : 0.018, 1.08, 0.025]} />
          <meshStandardMaterial color="#ffffff" emissive="#d8ecff" emissiveIntensity={1.1} />
        </mesh>
      ))}

      {/* 5 Illuminated Nutri-Score A-E Crystal Columns */}
      {nutriColors.map((hex, i) => {
        const a = ((i - 2) / 5) * Math.PI * 0.9;
        return (
          <mesh key={hex} position={[Math.sin(a) * 0.62, -0.08, -Math.cos(a) * 0.52]}>
            <cylinderGeometry args={[0.055, 0.055, 0.95 - Math.abs(i - 2) * 0.12, 8]} />
            <meshStandardMaterial color={hex} emissive={hex} emissiveIntensity={0.85} roughness={0.18} />
          </mesh>
        );
      })}

      {/* Rotating Citizen Open-Data Orbital Rings & 32 Contributor Satellites */}
      <group ref={orbitRef}>
        <mesh rotation={[Math.PI / 2.2, 0.25, 0]}>
          <torusGeometry args={[0.96, 0.014, 8, 64]} />
          <meshStandardMaterial color="#b48bff" emissive="#7e56d6" emissiveIntensity={1.1} />
        </mesh>
        <instancedMesh ref={nodesRef} args={[undefined, undefined, 32]}>
          <octahedronGeometry args={[0.052, 0]} />
          <meshStandardMaterial color="#c9a8ff" emissive="#7b52db" emissiveIntensity={0.9} roughness={0.16} />
        </instancedMesh>
      </group>
    </group>
  );
}

/* ======================== #3 PETASE & CARBIOS (DUAL RIBBON ENZYME + DEPOLYMERIZING PET CHAIN) ======================== */
function PetaseProcedural({ onSelect }: { onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const beadsRef = useRef<THREE.InstancedMesh>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  // Sculpted intertwined protein alpha-helix ribbon
  const { ribbonA, ribbonB } = useMemo(() => {
    const makeRibbon = (phase: number, scaleR: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const t = (i / 48) * Math.PI * 2;
        const x = (Math.cos(t * 2 + phase) * 0.46 + Math.cos(t * 3) * 0.16) * scaleR;
        const y = Math.sin(t * 3 + phase) * 0.52;
        const z = (Math.sin(t * 2 + phase) * 0.46 + Math.sin(t * 3) * 0.16) * scaleR;
        pts.push(new THREE.Vector3(x, y, z));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, 0.068, 12, true);
    };
    return { ribbonA: makeRibbon(0, 1.0), ribbonB: makeRibbon(Math.PI, 0.82) };
  }, []);

  useEffect(() => {
    return () => {
      ribbonA.dispose();
      ribbonB.dispose();
    };
  }, [ribbonA, ribbonB]);

  useEffect(() => {
    if (!beadsRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2;
      const r = 0.82 + Math.sin(t * 3) * 0.18;
      dummy.position.set(Math.cos(t) * r, Math.cos(t * 2) * 0.52, Math.sin(t) * r);
      dummy.scale.setScalar(0.75 + (i % 3) * 0.22);
      dummy.updateMatrix();
      beadsRef.current.setMatrixAt(i, dummy.matrix);
    }
    beadsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += Math.min(delta, 0.1) * (reducedMotion ? 0.05 : 0.34);
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* Dual Intertwined Protein Enzyme Ribbons */}
      <mesh geometry={ribbonA} castShadow onUpdate={(s) => s.layers.set(1)}>
        <meshStandardMaterial color="#ed9d47" emissive="#8a4b0c" emissiveIntensity={0.35} metalness={0.72} roughness={0.2} />
      </mesh>
      <mesh geometry={ribbonB} castShadow onUpdate={(s) => s.layers.set(1)}>
        <meshStandardMaterial color="#f5cf7a" metalness={0.8} roughness={0.22} />
      </mesh>

      {/* Catalytic Active-Site Glowing Core */}
      <mesh>
        <icosahedronGeometry args={[0.24, 1]} />
        <meshStandardMaterial color="#67e8ed" emissive="#22b8cc" emissiveIntensity={1.6} roughness={0.12} />
      </mesh>

      {/* Pure Depolymerized Monomer Spheres Released Outward */}
      <instancedMesh ref={beadsRef} args={[undefined, undefined, 24]}>
        <sphereGeometry args={[0.068, 12, 12]} />
        <meshStandardMaterial
          color="#a8ecff"
          emissive="#4db8e8"
          emissiveIntensity={0.85}
          transparent
          opacity={0.88}
          roughness={0.08}
        />
      </instancedMesh>
    </group>
  );
}

/* ======================== #5 ARTHA FRANCE LÉPINE 2024 (SMART VISOR + 12-POD HAPTIC BELT + LIDAR WAVES) ======================== */
function ArthaVisorSculpture({ onSelect }: { onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const waveGroupRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  const waveGeo = useMemo(() => {
    const count = 240;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const ring = Math.floor(i / 40);
      const angle = ((i % 40) / 40) * Math.PI * 1.15 - Math.PI * 0.575;
      const dist = 0.42 + ring * 0.14;
      positions[i * 3] = Math.sin(angle) * dist;
      positions[i * 3 + 1] = Math.sin(angle * 4 + ring) * 0.16;
      positions[i * 3 + 2] = Math.cos(angle) * dist + 0.14;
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
    if (waveGroupRef.current && !reducedMotion) {
      const s = 1 + Math.sin(clock.getElapsedTime() * 2.4) * 0.09;
      waveGroupRef.current.scale.setScalar(s);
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
      {/* Sleek Ergonomic Artha Smart-Glasses Visor Frame */}
      <group position={[0, 0.34, 0]}>
        <mesh rotation={[0, Math.PI, 0]} castShadow onUpdate={(s) => s.layers.set(1)}>
          <torusGeometry args={[0.52, 0.055, 16, 48, Math.PI]} />
          <meshStandardMaterial color="#182233" metalness={0.88} roughness={0.18} />
        </mesh>
        {/* Glasses Temples */}
        {[-0.51, 0.51].map((x) => (
          <mesh key={x} position={[x, 0, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.024, 0.02, 0.64, 10]} />
            <meshStandardMaterial color="#2a364d" metalness={0.85} roughness={0.22} />
          </mesh>
        ))}
        {/* Precision Mini-Camera Optical Sensor Housing */}
        <mesh position={[0, 0.02, 0.54]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.075, 0.085, 0.08, 20]} />
          <meshStandardMaterial color="#e0bc75" metalness={0.95} roughness={0.15} />
        </mesh>
        <mesh position={[0, 0.02, 0.59]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.048, 0.048, 0.02, 20]} />
          <meshStandardMaterial color="#67e8ed" emissive="#32c9d4" emissiveIntensity={1.8} />
        </mesh>
      </group>

      {/* Segmented Haptic Tactile Lumbar Belt with 12 Pulsing Amber Actuator Pods */}
      <group position={[0, -0.36, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} onUpdate={(s) => s.layers.set(1)}>
          <torusGeometry args={[0.62, 0.068, 16, 48]} />
          <meshStandardMaterial color="#263145" metalness={0.72} roughness={0.32} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.68, 0, Math.sin(a) * 0.68]}>
              <sphereGeometry args={[0.055, 12, 12]} />
              <meshStandardMaterial
                color="#f5b358"
                emissive="#e0841b"
                emissiveIntensity={1.25}
                metalness={0.65}
                roughness={0.2}
              />
            </mesh>
          );
        })}
      </group>

      {/* 3D LiDAR Point-Cloud Relief Wave Field */}
      <group ref={waveGroupRef} position={[0, 0.28, 0]}>
        <points geometry={waveGeo}>
          <pointsMaterial color="#67e8ed" size={0.058} transparent opacity={0.92} />
        </points>
        {[0.58, 0.82, 1.06].map((r, i) => (
          <mesh key={i} rotation={[0, -Math.PI / 2, 0]}>
            <torusGeometry args={[r, 0.01, 8, 32, Math.PI * 0.65]} />
            <meshStandardMaterial
              color="#67e8ed"
              emissive="#4adce8"
              emissiveIntensity={1.1 - i * 0.25}
              transparent
              opacity={0.7 - i * 0.18}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ======================== #9 NEUROMORPHIC FRUGAL AI (3D SILICON-PHOTONIC WAFER + SPIKING NEURAL PILLARS) ======================== */
function NeuromorphicSculpture({ restored, onSelect }: { restored: boolean; onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Group>(null);
  const pillarsRef = useRef<THREE.InstancedMesh>(null);
  const [hovered, setHovered] = useState(false);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  useEffect(() => {
    if (!pillarsRef.current) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let x = -2; x <= 2; x++) {
      for (let z = -2; z <= 2; z++) {
        const h = 0.2 + ((Math.abs(x * 3 + z * 5) % 4) + 1) * 0.11;
        dummy.position.set(x * 0.21, 0.08 + h * 0.5, z * 0.21);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        pillarsRef.current.setMatrixAt(idx++, dummy.matrix);
      }
    }
    pillarsRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    if (groupRef.current) groupRef.current.rotation.y += dt * (reducedMotion ? 0.04 : 0.25);
    if (pulseRef.current) {
      const targetScale = hovered ? 1.14 + Math.sin(clock.getElapsedTime() * 8) * 0.08 : 1.0;
      pulseRef.current.scale.setScalar(THREE.MathUtils.damp(pulseRef.current.scale.x, targetScale, 8, dt));
      pulseRef.current.rotation.y -= dt * (hovered ? 1.2 : 0.35);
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
      {/* Multi-Layered Obsidian & Gold Silicon Substrate Die */}
      <mesh position={[0, -0.08, 0]} castShadow onUpdate={(s) => s.layers.set(1)}>
        <boxGeometry args={[1.28, 0.14, 1.28]} />
        <MemoryDissolveMaterial color="#2b2747" restored={restored} reducedMotion={reducedMotion} />
      </mesh>
      <mesh position={[0, 0.02, 0]} castShadow onUpdate={(s) => s.layers.set(1)}>
        <boxGeometry args={[1.08, 0.08, 1.08]} />
        <MemoryDissolveMaterial color="#b48bff" restored={restored} reducedMotion={reducedMotion} />
      </mesh>

      {/* Gold Perimeter Bond-Pad Pins */}
      {[-0.66, 0.66].map((edge) =>
        [-0.45, -0.22, 0, 0.22, 0.45].map((off, i) => (
          <mesh key={`${edge}-${i}`} position={[edge, -0.08, off]}>
            <boxGeometry args={[0.08, 0.04, 0.06]} />
            <meshStandardMaterial color="#e0bc75" metalness={0.94} roughness={0.18} />
          </mesh>
        ))
      )}

      {/* 25 Vertical Synaptic Photonic Pillars */}
      <instancedMesh ref={pillarsRef} args={[undefined, undefined, 25]} castShadow>
        <cylinderGeometry args={[0.032, 0.038, 1.0, 8]} />
        <meshStandardMaterial
          color="#a88cff"
          emissive="#67e8ed"
          emissiveIntensity={hovered ? 1.9 : restored ? 0.9 : 0.3}
          metalness={0.75}
          roughness={0.18}
        />
      </instancedMesh>

      {/* Sparse Event-Driven Neural Halo Rings */}
      <group ref={pulseRef} position={[0, 0.46, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.56, 0.026, 12, 48]} />
          <meshStandardMaterial
            color="#67e8ed"
            emissive="#67e8ed"
            emissiveIntensity={hovered ? 2.5 : 0.85}
            roughness={0.15}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2.6, 0.4, 0]}>
          <torusGeometry args={[0.42, 0.016, 10, 40]} />
          <meshStandardMaterial color="#e0bc75" emissive="#c48a2d" emissiveIntensity={0.85} />
        </mesh>
      </group>
    </group>
  );
}

/* ======================== #10 ESA LISA (3 DETAILED SPACECRAFT + 6 LASERS + SPACETIME GRAVITATIONAL WAVES) ======================== */
const SPACETIME_VERT = /* glsl */ `
  precision mediump float;
  uniform float uTime;
  varying float vWave;
  varying float vDist;
  void main() {
    vec3 p = position;
    float dist = length(p.xz);
    float angle = atan(p.z, p.x);
    // Authentic quadrupole spiral gravitational wave ripple
    float wave = sin(dist * 6.0 - uTime * 2.6 + angle * 2.0) * 0.085 * exp(-dist * 0.48);
    p.y += wave;
    vWave = wave;
    vDist = dist;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const SPACETIME_FRAG = /* glsl */ `
  precision mediump float;
  uniform float uRestored;
  varying float vWave;
  varying float vDist;
  void main() {
    vec3 base = mix(vec3(0.22, 0.44, 0.72), vec3(0.38, 0.88, 0.96), uRestored);
    vec3 glow = base + vec3(0.45, 0.65, 0.85) * abs(vWave) * 9.5;
    float edgeFade = 1.0 - smoothstep(0.75, 1.05, vDist);
    gl_FragColor = vec4(glow, mix(0.35, 0.82, uRestored) * edgeFade);
  }
`;

function LisaSculpture({ restored, onSelect }: { restored: boolean; onSelect: () => void }) {
  const groupRef = useRef<THREE.Group>(null);
  const binaryRef = useRef<THREE.Group>(null);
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
    [0, 0.34, -0.82],
    [-0.71, 0.34, 0.41],
    [0.71, 0.34, 0.41],
  ];

  // 6 precision laser beams (3 pairs connecting all 3 LISA spacecraft)
  const laserBeams = useMemo(() => {
    const pairs: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 0],
    ];
    return pairs.map(([a, b]) => {
      const pA = new THREE.Vector3(...vertices[a]);
      const pB = new THREE.Vector3(...vertices[b]);
      return new THREE.TubeGeometry(new THREE.LineCurve3(pA, pB), 2, 0.015, 8, false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      laserBeams.forEach((g) => g.dispose());
    };
  }, [laserBeams]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    gridUniforms.uTime.value += dt * (reducedMotion ? 0.15 : 1.0);
    gridUniforms.uRestored.value = THREE.MathUtils.damp(
      gridUniforms.uRestored.value,
      restored ? 1.0 : 0.22,
      3,
      dt
    );
    if (groupRef.current) groupRef.current.rotation.y += dt * (reducedMotion ? 0.04 : 0.22);
    if (binaryRef.current) binaryRef.current.rotation.y += dt * (reducedMotion ? 0.2 : 2.6);
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* 3 Detailed Hexagonal LISA Spacecraft with Solar Disc & Optical Cylinders */}
      {vertices.map((pos, i) => (
        <group key={i} position={pos}>
          <mesh castShadow onUpdate={(s) => s.layers.set(1)}>
            <cylinderGeometry args={[0.19, 0.19, 0.11, 6]} />
            <MemoryDissolveMaterial color="#63b8ff" restored={restored} reducedMotion={reducedMotion} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.02, 16]} />
            <meshStandardMaterial color="#e0bc75" metalness={0.94} roughness={0.18} />
          </mesh>
        </group>
      ))}

      {/* Crisp Crimson Interferometer Laser Triangle */}
      {laserBeams.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshStandardMaterial
            color="#ff6b78"
            emissive="#ff3b4f"
            emissiveIntensity={restored ? 2.4 : 0.8}
          />
        </mesh>
      ))}

      {/* Binary Black Hole Inspiral Core at Center of Spacetime Fabric */}
      <group ref={binaryRef} position={[0, -0.32, 0]}>
        {[-0.14, 0.14].map((x, i) => (
          <mesh key={i} position={[x, 0, 0]}>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial color="#090d16" emissive="#63b8ff" emissiveIntensity={0.45} roughness={0.1} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.12, 0.24, 32]} />
          <meshStandardMaterial
            color="#ffba52"
            emissive="#ff931e"
            emissiveIntensity={1.6}
            transparent
            opacity={0.75}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* High-Resolution Rippling Quadrupole Spacetime Grid */}
      <mesh position={[0, -0.36, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.1, 2.1, 36, 36]} />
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

/* ======================== #12 CARBFIX DAC+S (19-COLUMN BASALT FORMATION + CALCITE CRYSTAL BLOOM) ======================== */
function BasaltMineralSculpture({ restored, onSelect }: { restored: boolean; onSelect: () => void }) {
  const colsRef = useRef<THREE.InstancedMesh>(null);
  const crystalsRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    // 19-column Giant's Causeway hexagonal cluster (1 center + 6 inner + 12 outer)
    const r = 0.26;
    const layout: [number, number, number][] = [[0, 0, 1.48]];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      layout.push([Math.cos(a) * r, Math.sin(a) * r, 1.02 + (i % 3) * 0.16]);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
      const dist = r * 1.88;
      layout.push([Math.cos(a) * dist, Math.sin(a) * dist, 0.56 + (i % 4) * 0.14]);
    }

    if (colsRef.current) {
      layout.forEach(([x, z, h], idx) => {
        dummy.position.set(x, h * 0.5 - 0.65, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        colsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      colsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (crystalsRef.current) {
      layout.slice(0, 12).forEach(([x, z, h], idx) => {
        dummy.position.set(x, h - 0.62, z);
        dummy.rotation.set((idx % 3) * 0.25, idx * 0.7, (idx % 2) * 0.2);
        dummy.scale.setScalar(0.85 + (idx % 3) * 0.25);
        dummy.updateMatrix();
        crystalsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      crystalsRef.current.instanceMatrix.needsUpdate = true;
    }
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
      {/* 19 Hexagonal Volcanic Basalt Columns */}
      <instancedMesh
        ref={colsRef}
        args={[undefined, undefined, 19]}
        castShadow
        onUpdate={(s) => s.layers.set(1)}
      >
        <cylinderGeometry args={[0.135, 0.145, 1.0, 6]} />
        <MemoryDissolveMaterial
          color={restored ? '#46566b' : '#263242'}
          edgeColorA="#63b8ff"
          edgeColorB="#ffffff"
          restored={restored}
          reducedMotion={reducedMotion}
          metalness={0.32}
          roughness={0.58}
        />
      </instancedMesh>

      {/* Sparkling White-Azure Calcite Mineralization Crystals Blooming on Column Tops */}
      <instancedMesh ref={crystalsRef} args={[undefined, undefined, 12]}>
        <octahedronGeometry args={[0.1, 0]} />
        <meshStandardMaterial
          color="#f2fbff"
          emissive="#63c8ff"
          emissiveIntensity={restored ? 1.45 : 0.35}
          roughness={0.1}
          metalness={0.25}
        />
      </instancedMesh>

      {/* Glowing CO2 Mineralization Base Ring */}
      <mesh position={[0, -0.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.68, 0.022, 10, 48]} />
        <meshStandardMaterial
          color="#63b8ff"
          emissive="#32a8ff"
          emissiveIntensity={restored ? 1.4 : 0.5}
        />
      </mesh>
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
          targetSize={1.85}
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
          <group key={ex.id} position={[x, y + 2.45, z]}>
            {renderRemainingArtifact(ex, isRestored, () => requestFocusExhibit(ex.id))}
          </group>
        );
      })}
    </group>
  );
}
