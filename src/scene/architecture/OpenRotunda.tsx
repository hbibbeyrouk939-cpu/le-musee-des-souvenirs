import { useEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EXHIBITS, TOTAL_FUTURE_MEMORIES, WINGS } from '../../data/exhibits';
import { useMuseumStore } from '../../store/useMuseumStore';

interface OpenRotundaProps {
  isCoarsePointer: boolean;
}

const DRAG_THRESHOLD_PX = 6;
const NOOP_RAYCAST = () => null;

const DOME_RADIUS = 14.4;
const CORNICE_Y = 10.6;
const DOME_HEIGHT = 9.2; // Reaches y = 19.8 at oculus

/* ======================== PROCEDURAL ITALIAN MARBLE & TRAVERTINE FLOOR ======================== */
function createGrandMarbleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich warm museum slate-travertine base (higher contrast with glowing brass & sculptures)
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#cfc7b8');
    grad.addColorStop(0.5, '#dcd5c7');
    grad.addColorStop(1, '#c5bcae');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle mineral grain
    for (let i = 0; i < 2200; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const w = 1 + Math.random() * 6;
      const h = 1 + Math.random() * 1.6;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(98, 86, 70, 0.08)' : 'rgba(255, 252, 245, 0.16)';
      ctx.fillRect(x, y, w, h);
    }

    // Elegant warm gold-ochre marble veins
    for (let v = 0; v < 14; v++) {
      ctx.beginPath();
      let x = 0;
      let y = Math.random() * 512;
      ctx.moveTo(x, y);
      ctx.strokeStyle = v % 3 === 0 ? 'rgba(182, 146, 86, 0.22)' : 'rgba(115, 102, 86, 0.14)';
      ctx.lineWidth = 0.7 + Math.random() * 1.6;
      for (let s = 0; s < 18; s++) {
        x += 30;
        y += (Math.random() - 0.5) * 20;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Subtle architectural stone tile joints
    ctx.strokeStyle = 'rgba(135, 118, 92, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, 510, 510);
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

/* ======================== COFFERED LATTICE DOME SHADER (PANTHEON x LOUVRE ABU DHABI) ======================== */
const COFFER_DOME_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPos;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const COFFER_DOME_FRAG = /* glsl */ `
  precision mediump float;
  uniform float uTime;
  uniform float uRestored;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPos;

  void main() {
    // Radial coffer grid: 24 meridian bays x 6 concentric tiers
    float angle = atan(vPos.z, vPos.x);
    float radial = (angle + 3.14159265) / 6.2831853 * 24.0;
    float tier = vUv.y * 7.0;

    vec2 cell = fract(vec2(radial, tier));
    vec2 distEdge = min(cell, 1.0 - cell);
    float frame = 1.0 - smoothstep(0.06, 0.12, min(distEdge.x, distEdge.y));

    // Inner recessed geometric diamond skylight pattern inside each coffer
    vec2 centered = abs(cell - 0.5);
    float diamond = abs(centered.x + centered.y - 0.32);
    float filigree = 1.0 - smoothstep(0.018, 0.045, diamond);

    // Subtle shimmering starlight passing through the lattice
    float shimmer = 0.72 + 0.28 * sin(uTime * 0.7 + radial * 1.4 + tier * 2.1);

    vec3 limestoneCol = mix(vec3(0.16, 0.20, 0.29), vec3(0.42, 0.44, 0.48), uRestored);
    vec3 brassCol = vec3(0.88, 0.73, 0.44);
    vec3 glassGlow = mix(vec3(0.24, 0.58, 0.78), vec3(0.96, 0.85, 0.62), uRestored) * shimmer;

    vec3 col = mix(glassGlow * 0.55, limestoneCol, frame);
    col = mix(col, brassCol, filigree * 0.75);

    // Alpha: solid limestone ribs, translucent luminous skylight panes
    float alpha = mix(0.26, 0.88, max(frame, filigree * 0.65));
    gl_FragColor = vec4(col, alpha);
  }
`;

/* ======================== VOLUMETRIC OCULUS SUNBEAM CONE SHADER ======================== */
const SUNBEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SUNBEAM_FRAG = /* glsl */ `
  precision mediump float;
  uniform float uTime;
  uniform float uRestored;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    // Soft edge fade using Fresnel + smooth vertical attenuation
    float fresnel = pow(abs(dot(vNormal, vViewDir)), 1.6);
    float vertFade = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.75, 1.0, vUv.y));
    float rays = 0.75 + 0.25 * sin(vUv.x * 37.699 + uTime * 0.35) * sin(vUv.x * 18.849 - uTime * 0.22);

    vec3 beamCol = mix(vec3(0.45, 0.78, 0.96), vec3(1.0, 0.89, 0.66), mix(0.48, 0.88, uRestored));
    float alpha = fresnel * vertFade * rays * mix(0.095, 0.145, uRestored);
    gl_FragColor = vec4(beamCol, alpha);
  }
`;

/**
 * Generates a single curved spherical dome meridian rib (TubeGeometry along a true dome arc).
 */
function createCurvedDomeRibGeometry(): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = 18;
  // Angle from cornice (theta=0.14 rad above equator) up to oculus rim (theta=1.18 rad)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const phi = THREE.MathUtils.lerp(0.05, 1.19, t);
    const r = Math.cos(phi) * DOME_RADIUS;
    const y = CORNICE_Y + Math.sin(phi) * DOME_HEIGHT;
    pts.push(new THREE.Vector3(r, y, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 24, 0.19, 8, false);
}

export function OpenRotunda({ isCoarsePointer }: OpenRotundaProps) {
  const requestTeleport = useMuseumStore((s) => s.requestTeleport);
  const requestFocusExhibit = useMuseumStore((s) => s.requestFocusExhibit);
  const restoredIds = useMuseumStore((s) => s.restoredIds);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);
  const allRestored = restoredIds.length >= TOTAL_FUTURE_MEMORIES;

  const columnsRef = useRef<THREE.InstancedMesh>(null);
  const basesRef = useRef<THREE.InstancedMesh>(null);
  const capitalsRef = useRef<THREE.InstancedMesh>(null);
  const pointerDownPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const floorTexture = useMemo(() => createGrandMarbleTexture(), []);
  const domeRibGeo = useMemo(() => createCurvedDomeRibGeometry(), []);

  const domeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRestored: { value: allRestored ? 1 : 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const sunbeamUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRestored: { value: allRestored ? 1 : 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Shared architectural PBR materials
  const materials = useMemo(() => {
    const marbleFloor = new THREE.MeshStandardMaterial({
      map: floorTexture,
      roughness: 0.22,
      metalness: 0.12,
    });
    const limestone = new THREE.MeshStandardMaterial({
      color: 0xe6dfd3,
      roughness: 0.52,
      metalness: 0.08,
    });
    const darkStone = new THREE.MeshStandardMaterial({
      color: 0x182133,
      roughness: 0.34,
      metalness: 0.42,
    });
    const futureStone = new THREE.MeshStandardMaterial({
      color: 0x202d44,
      roughness: 0.28,
      metalness: 0.36,
    });
    const brushedBrass = new THREE.MeshStandardMaterial({
      color: 0xe0bc75,
      emissive: 0x45310f,
      emissiveIntensity: 0.32,
      roughness: 0.2,
      metalness: 0.94,
    });
    const plinthPast = new THREE.MeshStandardMaterial({
      color: 0xebe4d8,
      roughness: 0.38,
      metalness: 0.1,
    });
    const plinthFuture = new THREE.MeshStandardMaterial({
      color: 0x141f33,
      roughness: 0.26,
      metalness: 0.58,
    });
    const glassMaterial = isCoarsePointer
      ? new THREE.MeshStandardMaterial({
          color: 0x8cd4f5,
          roughness: 0.12,
          metalness: 0.65,
          transparent: true,
          opacity: 0.3,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xc5ebff,
          transmission: 0.92,
          thickness: 0.35,
          roughness: 0.08,
          ior: 1.48,
          transparent: true,
          opacity: 0.6,
        });

    return {
      marbleFloor,
      limestone,
      darkStone,
      futureStone,
      brushedBrass,
      plinthPast,
      plinthFuture,
      glassMaterial,
    };
  }, [floorTexture, isCoarsePointer]);

  useEffect(() => {
    return () => {
      floorTexture.dispose();
      domeRibGeo.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [floorTexture, domeRibGeo, materials]);

  // Animate shader uniforms smoothly
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const speed = reducedMotion ? 0.12 : 1.0;
    domeUniforms.uTime.value += dt * speed;
    sunbeamUniforms.uTime.value += dt * speed;
    const target = allRestored ? 1.0 : 0.0;
    domeUniforms.uRestored.value = THREE.MathUtils.damp(domeUniforms.uRestored.value, target, 1.5, dt);
    sunbeamUniforms.uRestored.value = THREE.MathUtils.damp(
      sunbeamUniforms.uRestored.value,
      target,
      1.5,
      dt
    );
  });

  // Compute all column positions once: 20 Rotunda columns (skipping 4 wide wing openings) + 16 Wing colonnade columns = 36 total
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const positions: { x: number; z: number; h: number; s: number }[] = [];

    // 20 Grand Rotunda Perimeter Columns at r = 14.2 (leaving 4 wide cardinal portals clear)
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      // Skip angles right at the 4 cardinal wing portals (0, PI/2, PI, 3PI/2)
      const nearCardinal = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, Math.PI * 2].some(
        (c) => Math.abs(angle - c) < 0.18
      );
      if (nearCardinal) continue;
      positions.push({
        x: Math.cos(angle) * 14.2,
        z: Math.sin(angle) * 14.2,
        h: 10.4,
        s: 1.0,
      });
    }

    // 4 pairs of Outer Wing Horizon Colonnade Columns (16 total)
    WINGS.forEach((wing) => {
      const cos = Math.cos(wing.angleRad);
      const sin = Math.sin(wing.angleRad);
      const perpX = -sin;
      const perpZ = cos;
      [17.5, 24.5].forEach((dist) => {
        [-6.6, 6.6].forEach((offset) => {
          positions.push({
            x: cos * dist + perpX * offset,
            z: sin * dist + perpZ * offset,
            h: 9.2,
            s: 0.88,
          });
        });
      });
    });

    if (columnsRef.current && basesRef.current && capitalsRef.current) {
      positions.forEach((col, idx) => {
        // Shaft
        dummy.position.set(col.x, col.h / 2, col.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(col.s, col.h / 10.4, col.s);
        dummy.updateMatrix();
        columnsRef.current!.setMatrixAt(idx, dummy.matrix);

        // Stepped Base
        dummy.position.set(col.x, 0.25, col.z);
        dummy.scale.set(col.s, 1, col.s);
        dummy.updateMatrix();
        basesRef.current!.setMatrixAt(idx, dummy.matrix);

        // Gilded Capital Collar
        dummy.position.set(col.x, col.h - 0.18, col.z);
        dummy.scale.set(col.s, 1, col.s);
        dummy.updateMatrix();
        capitalsRef.current!.setMatrixAt(idx, dummy.matrix);
      });

      [columnsRef.current, basesRef.current, capitalsRef.current].forEach((mesh) => {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
      });
    }
  }, []);

  const handleFloorPointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleFloorPointerUp = (e: ThreeEvent<PointerEvent>) => {
    const dx = e.clientX - pointerDownPos.current.x;
    const dy = e.clientY - pointerDownPos.current.y;
    if (Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) return;
    e.stopPropagation();
    const p = e.point;
    const clampedX = Math.max(-25, Math.min(25, p.x));
    const clampedZ = Math.max(-25, Math.min(25, p.z));
    requestTeleport([clampedX, 0, clampedZ]);
  };

  // Precompute 24 curved dome rib rotation angles
  const domeRibAngles = useMemo(
    () => Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2),
    []
  );

  // Horizontal structural purlin rings hugging the exact spherical dome contour
  const domePurlins = useMemo(
    () =>
      [0.34, 0.64, 0.94].map((phi) => ({
        phi,
        radius: Math.cos(phi) * DOME_RADIUS,
        y: CORNICE_Y + Math.sin(phi) * DOME_HEIGHT,
      })),
    []
  );

  const oculusPhi = 1.19;
  const oculusRadius = Math.cos(oculusPhi) * DOME_RADIUS;
  const oculusY = CORNICE_Y + Math.sin(oculusPhi) * DOME_HEIGHT;

  return (
    <group name="open-rotunda-architecture">
      {/* Expansive Main Interactive Marble Floor Disc (r = 36, Layer 1 for Raycast Teleportation) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        material={materials.marbleFloor}
        onPointerDown={handleFloorPointerDown}
        onPointerUp={handleFloorPointerUp}
        onUpdate={(self) => {
          self.layers.set(1);
          self.matrixAutoUpdate = false;
          self.updateMatrix();
        }}
      >
        <circleGeometry args={[36, 96]} />
      </mesh>

      {/* Outer Architectural Perimeter Plinth Rim */}
      <mesh
        position={[0, 0.16, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.darkStone}
        raycast={NOOP_RAYCAST}
      >
        <torusGeometry args={[35.8, 0.35, 12, 96]} />
      </mesh>

      {/* Concentric Gilded Brass Timeline Rings on Floor */}
      {[3.8, 8.8, 14.2, 22.8].map((radius) => (
        <mesh
          key={radius}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.018, 0]}
          material={materials.brushedBrass}
          raycast={NOOP_RAYCAST}
        >
          <ringGeometry args={[radius - 0.055, radius + 0.055, 96]} />
        </mesh>
      ))}

      {/* Luminous Compass Light Channels Radiating from Chronoscope to all 4 Wings */}
      {WINGS.map((wing) => (
        <group key={`ray-${wing.id}`} rotation={[0, -wing.angleRad, 0]}>
          <mesh position={[14.0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
            <planeGeometry args={[21, 0.18]} />
            <meshStandardMaterial
              color={wing.accentHex}
              emissive={wing.accentHex}
              emissiveIntensity={0.85}
              transparent
              opacity={0.72}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}

      {/* ======================== MAGNIFICENT ARCHITECTURAL DOME ======================== */}
      {/* Grand Entablature Cornice Ring (r = 14.4, y = 10.6) */}
      <mesh
        position={[0, CORNICE_Y, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.limestone}
        raycast={NOOP_RAYCAST}
      >
        <torusGeometry args={[DOME_RADIUS, 0.52, 20, 96]} />
      </mesh>
      <mesh
        position={[0, CORNICE_Y - 0.42, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.brushedBrass}
        raycast={NOOP_RAYCAST}
      >
        <torusGeometry args={[DOME_RADIUS - 0.15, 0.11, 12, 96]} />
      </mesh>

      {/* Translucent Coffered Architectural Skylight Dome Shell */}
      <mesh
        position={[0, CORNICE_Y, 0]}
        scale={[1, DOME_HEIGHT / DOME_RADIUS, 1]}
        raycast={NOOP_RAYCAST}
      >
        <sphereGeometry
          args={[DOME_RADIUS - 0.08, 48, 24, 0, Math.PI * 2, Math.PI / 2 - oculusPhi, oculusPhi - 0.05]}
        />
        <shaderMaterial
          vertexShader={COFFER_DOME_VERT}
          fragmentShader={COFFER_DOME_FRAG}
          uniforms={domeUniforms}
          transparent
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* 24 True Curved Spherical Meridian Dome Ribs */}
      <group name="dome-curved-ribs">
        {domeRibAngles.map((angle, i) => (
          <mesh
            key={i}
            geometry={domeRibGeo}
            rotation={[0, angle, 0]}
            material={i % 2 === 0 ? materials.limestone : materials.brushedBrass}
            raycast={NOOP_RAYCAST}
          />
        ))}
      </group>

      {/* 3 Concentric Structural Purlin Rings Hugging the Spherical Dome */}
      {domePurlins.map((ring, idx) => (
        <mesh
          key={ring.phi}
          position={[0, ring.y, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={idx === 1 ? materials.brushedBrass : materials.limestone}
          raycast={NOOP_RAYCAST}
        >
          <torusGeometry args={[ring.radius, idx === 1 ? 0.12 : 0.22, 14, 80]} />
        </mesh>
      ))}

      {/* Ornate Multi-Tiered Grand Oculus Crown (y = 19.1) */}
      <mesh
        position={[0, oculusY, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.limestone}
        raycast={NOOP_RAYCAST}
      >
        <torusGeometry args={[oculusRadius, 0.44, 18, 72]} />
      </mesh>
      <mesh
        position={[0, oculusY - 0.34, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.brushedBrass}
        raycast={NOOP_RAYCAST}
      >
        <torusGeometry args={[oculusRadius - 0.15, 0.12, 12, 72]} />
      </mesh>
      {/* Glowing Oculus Sky Halo Ring */}
      <mesh position={[0, oculusY + 0.15, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
        <torusGeometry args={[oculusRadius + 0.12, 0.08, 10, 72]} />
        <meshStandardMaterial
          color="#fff4d6"
          emissive={allRestored ? '#ffdfa0' : '#7ad6ff'}
          emissiveIntensity={1.6}
          roughness={0.2}
        />
      </mesh>

      {/* Volumetric Sunbeam / God-Ray Cone Streaming from the Oculus */}
      <mesh position={[0, oculusY * 0.5, 0]} raycast={NOOP_RAYCAST}>
        <cylinderGeometry args={[oculusRadius * 0.92, 11.2, oculusY, 48, 1, true]} />
        <shaderMaterial
          vertexShader={SUNBEAM_VERT}
          fragmentShader={SUNBEAM_FRAG}
          uniforms={sunbeamUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* ======================== 36 FLUTED ARCHITECTURAL COLUMNS (3 INSTANCED DRAW CALLS) ======================== */}
      <instancedMesh
        ref={columnsRef}
        args={[undefined, undefined, 36]}
        castShadow
        receiveShadow
        material={materials.limestone}
        raycast={NOOP_RAYCAST}
      >
        <cylinderGeometry args={[0.34, 0.42, 10.4, 20]} />
      </instancedMesh>
      <instancedMesh
        ref={basesRef}
        args={[undefined, undefined, 36]}
        material={materials.darkStone}
        raycast={NOOP_RAYCAST}
      >
        <cylinderGeometry args={[0.56, 0.66, 0.5, 16]} />
      </instancedMesh>
      <instancedMesh
        ref={capitalsRef}
        args={[undefined, undefined, 36]}
        material={materials.brushedBrass}
        raycast={NOOP_RAYCAST}
      >
        <cylinderGeometry args={[0.56, 0.36, 0.38, 16]} />
      </instancedMesh>

      {/* ======================== 4 GRAND OPEN RADIAL WINGS & 2046 HORIZON PAVILIONS ======================== */}
      {WINGS.map((wing) => (
        <group key={wing.id} rotation={[0, -wing.angleRad, 0]}>
          {/* Grand Double-Framed Wing Portal Arch */}
          <mesh
            position={[14.4, 5.2, 0]}
            rotation={[0, Math.PI / 2, 0]}
            material={materials.limestone}
            raycast={NOOP_RAYCAST}
          >
            <torusGeometry args={[6.2, 0.36, 14, 48, Math.PI]} />
          </mesh>
          <mesh
            position={[14.4, 5.2, 0]}
            rotation={[0, Math.PI / 2, 0]}
            raycast={NOOP_RAYCAST}
          >
            <torusGeometry args={[5.82, 0.075, 10, 48, Math.PI]} />
            <meshStandardMaterial
              color={wing.accentHex}
              emissive={wing.accentHex}
              emissiveIntensity={1.1}
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>

          {/* Outer Horizon Arch Canopy */}
          <mesh
            position={[24.5, 4.6, 0]}
            rotation={[0, Math.PI / 2, 0]}
            material={materials.limestone}
            raycast={NOOP_RAYCAST}
          >
            <torusGeometry args={[6.6, 0.28, 12, 48, Math.PI]} />
          </mesh>

          {/* Outer 2046 Horizon Terrace Deck (Sleek dark-slate luminous stone) */}
          <mesh
            position={[20.2, 0.03, 0]}
            receiveShadow
            material={materials.futureStone}
            onPointerDown={handleFloorPointerDown}
            onPointerUp={handleFloorPointerUp}
            onUpdate={(self) => self.layers.set(1)}
          >
            <boxGeometry args={[11.6, 0.06, 13.4]} />
          </mesh>
          {/* Glowing Accent Edge Trim on Terrace */}
          <mesh position={[20.2, 0.065, -6.72]} raycast={NOOP_RAYCAST}>
            <boxGeometry args={[11.6, 0.03, 0.08]} />
            <meshStandardMaterial
              color={wing.accentHex}
              emissive={wing.accentHex}
              emissiveIntensity={0.9}
            />
          </mesh>
          <mesh position={[20.2, 0.065, 6.72]} raycast={NOOP_RAYCAST}>
            <boxGeometry args={[11.6, 0.03, 0.08]} />
            <meshStandardMaterial
              color={wing.accentHex}
              emissive={wing.accentHex}
              emissiveIntensity={0.9}
            />
          </mesh>

          {/* Subtle Glass Horizon Threshold Fin Dividers */}
          <mesh position={[16.2, 2.5, -6.2]} material={materials.glassMaterial} raycast={NOOP_RAYCAST}>
            <boxGeometry args={[0.14, 4.8, 1.5]} />
          </mesh>
          <mesh position={[16.2, 2.5, 6.2]} material={materials.glassMaterial} raycast={NOOP_RAYCAST}>
            <boxGeometry args={[0.14, 4.8, 1.5]} />
          </mesh>
        </group>
      ))}

      {/* ======================== 12 SCULPTED INTERACTIVE EXHIBIT PEDESTALS ======================== */}
      {EXHIBITS.map((ex) => {
        const isSuspended = ex.id === 'jwst-telescope';
        const isFuture = ex.era === 'future';
        const isRestored = restoredIds.includes(ex.id);
        const [x, y, z] = ex.spatial.position;

        if (isSuspended) return null;

        const accentColor = isFuture
          ? isRestored
            ? '#67e8ed'
            : '#4a7a92'
          : ex.spatial.accentHex;

        return (
          <group key={ex.id} position={[x, y, z]}>
            {/* Outer Dark Obsidian Plinth Step */}
            <mesh
              position={[0, 0.12, 0]}
              castShadow
              receiveShadow
              material={materials.darkStone}
              raycast={NOOP_RAYCAST}
            >
              <cylinderGeometry args={[1.38, 1.54, 0.24, 32]} />
            </mesh>
            {/* Glowing Floor Halo Ring */}
            <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
              <ringGeometry args={[1.56, 1.66, 48]} />
              <meshStandardMaterial
                color={accentColor}
                emissive={accentColor}
                emissiveIntensity={isFuture && isRestored ? 1.4 : 0.7}
                transparent
                opacity={0.75}
              />
            </mesh>
            {/* Main Interactive Pedestal Column (Layer 1) */}
            <mesh
              position={[0, 0.78, 0]}
              castShadow
              receiveShadow
              material={isFuture ? materials.plinthFuture : materials.plinthPast}
              onClick={(e) => {
                e.stopPropagation();
                requestFocusExhibit(ex.id);
              }}
              onUpdate={(self) => self.layers.set(1)}
            >
              <cylinderGeometry args={[0.96, 1.08, 1.08, 32]} />
            </mesh>

            {/* Illuminated Brass / Cyan Crown Halo Trim */}
            <mesh position={[0, 1.33, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
              <torusGeometry args={[1.0, 0.04, 12, 48]} />
              <meshStandardMaterial
                color={accentColor}
                emissive={accentColor}
                emissiveIntensity={isFuture && isRestored ? 1.35 : 0.65}
                roughness={0.18}
                metalness={0.88}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
