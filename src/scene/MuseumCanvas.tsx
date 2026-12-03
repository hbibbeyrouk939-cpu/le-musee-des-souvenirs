import { Component, ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { NavigationHUD } from '../components/NavigationHUD';
import { TOTAL_FUTURE_MEMORIES } from '../data/exhibits';
import { useMuseumStore } from '../store/useMuseumStore';
import { ChronoscopeHub } from './architecture/ChronoscopeHub';
import { OpenRotunda } from './architecture/OpenRotunda';
import { CameraRig } from './CameraRig';
import { HeroSculptures } from './exhibits/HeroSculptures';
import { GalleryMonoliths } from './exhibits/GalleryMonoliths';
import { RemainingSculptures } from './exhibits/RemainingSculptures';
import { GuidedTourCurve } from './GuidedTourCurve';
import { PerformanceGuard } from './PerformanceGuard';
import { SpatialAudioRig } from './SpatialAudioRig';

interface EnvErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface EnvErrorBoundaryState {
  hasError: boolean;
}

class EnvErrorBoundary extends Component<EnvErrorBoundaryProps, EnvErrorBoundaryState> {
  state: EnvErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): EnvErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/* ======================== LIVING COSMIC AURORA SKY DOME & STARFIELD ======================== */
const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = /* glsl */ `
  precision mediump float;
  uniform float uTime;
  uniform float uRestored;
  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);

    // Night observatory palette -> Radiant Dawn when 2046 memories are restored
    vec3 zenithDark = vec3(0.035, 0.055, 0.135);
    vec3 midDark = vec3(0.075, 0.125, 0.245);
    vec3 horizonDark = vec3(0.145, 0.195, 0.305);

    vec3 zenithDawn = vec3(0.14, 0.29, 0.54);
    vec3 midDawn = vec3(0.36, 0.58, 0.78);
    vec3 horizonDawn = vec3(0.84, 0.76, 0.64);

    vec3 zenith = mix(zenithDark, zenithDawn, uRestored);
    vec3 mid = mix(midDark, midDawn, uRestored);
    vec3 horizon = mix(horizonDark, horizonDawn, uRestored);

    vec3 col = mix(horizon, mid, smoothstep(0.45, 0.72, h));
    col = mix(col, zenith, smoothstep(0.68, 0.98, h));

    // Ethereal drifting aurora / celestial silk bands in upper sky
    float angle = atan(dir.z, dir.x);
    float wave1 = sin(angle * 3.0 + uTime * 0.16 + dir.y * 5.0) * 0.5 + 0.5;
    float wave2 = sin(angle * 5.0 - uTime * 0.11 + dir.y * 8.0) * 0.5 + 0.5;
    float auroraBand = smoothstep(0.56, 0.84, h) * (1.0 - smoothstep(0.84, 0.98, h));
    vec3 auroraCol = mix(vec3(0.18, 0.68, 0.78), vec3(0.95, 0.78, 0.45), wave2);
    col += auroraCol * wave1 * auroraBand * mix(0.22, 0.15, uRestored);

    // Soft warm horizon glow ring
    float horizonGlow = exp(-abs(dir.y - 0.04) * 9.0);
    col += mix(vec3(0.24, 0.38, 0.58), vec3(0.98, 0.82, 0.56), uRestored) * horizonGlow * 0.28;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function CelestialSkyDome({ allRestored }: { allRestored: boolean }) {
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);
  const starsRef = useRef<THREE.Points>(null);

  const skyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRestored: { value: allRestored ? 1 : 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const starGeo = useMemo(() => {
    const count = 900;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#fff5dc'),
      new THREE.Color('#bce9ff'),
      new THREE.Color('#ffe2a8'),
      new THREE.Color('#d2c2ff'),
    ];
    for (let i = 0; i < count; i++) {
      const r = 74 + Math.random() * 24;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.08 + Math.random() * 0.92); // Upper hemisphere
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      starGeo.dispose();
    };
  }, [starGeo]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    skyUniforms.uTime.value += dt * (reducedMotion ? 0.1 : 1.0);
    skyUniforms.uRestored.value = THREE.MathUtils.damp(
      skyUniforms.uRestored.value,
      allRestored ? 1.0 : 0.0,
      1.2,
      dt
    );
    if (starsRef.current && !reducedMotion) {
      starsRef.current.rotation.y += dt * 0.006;
    }
  });

  return (
    <group name="celestial-sky-dome">
      <mesh raycast={() => null}>
        <sphereGeometry args={[112, 40, 28]} />
        <shaderMaterial
          vertexShader={SKY_VERT}
          fragmentShader={SKY_FRAG}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>
      <points ref={starsRef} geometry={starGeo} raycast={() => null}>
        <pointsMaterial
          vertexColors
          size={0.42}
          sizeAttenuation
          transparent
          opacity={allRestored ? 0.45 : 0.88}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

function ProceduralSkyFallback({ allRestored }: { allRestored: boolean }) {
  return (
    <Environment resolution={256} frames={1}>
      <Lightformer
        form="ring"
        intensity={allRestored ? 3.8 : 2.6}
        color={allRestored ? '#fff8e8' : '#ffe6bf'}
        position={[0, 18, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={22}
      />
      <Lightformer
        form="rect"
        intensity={allRestored ? 2.1 : 1.5}
        color={allRestored ? '#a3e4ff' : '#73c6f2'}
        position={[0, 8, -22]}
        scale={[28, 10, 1]}
      />
      <Lightformer
        form="rect"
        intensity={1.4}
        color="#f5d2a4"
        position={[18, 6, 14]}
        rotation={[0, -Math.PI / 3, 0]}
        scale={[18, 8, 1]}
      />
      <Lightformer
        form="rect"
        intensity={1.2}
        color="#c6a9ff"
        position={[-18, 6, 12]}
        rotation={[0, Math.PI / 3, 0]}
        scale={[18, 8, 1]}
      />
    </Environment>
  );
}

function SkyEnvironment({ allRestored }: { allRestored: boolean }) {
  const hdrFile = allRestored
    ? '/hdri/kloofendal_43d_clear_1k.hdr'
    : '/hdri/kloppenheim_06_1k.hdr';

  return (
    <EnvErrorBoundary fallback={<ProceduralSkyFallback allRestored={allRestored} />}>
      <Suspense fallback={<ProceduralSkyFallback allRestored={allRestored} />}>
        <Environment files={hdrFile} background={false} environmentIntensity={allRestored ? 1.25 : 0.95} />
      </Suspense>
    </EnvErrorBoundary>
  );
}

export default function MuseumCanvas() {
  const restoredCount = useMuseumStore((s) => s.restoredIds.length);
  const qualityTier = useMuseumStore((s) => s.qualityTier);
  const allRestored = restoredCount >= TOTAL_FUTURE_MEMORIES;

  const [isCoarsePointer, setIsCoarsePointer] = useState(false);
  const [adaptiveDpr, setAdaptiveDpr] = useState<number>(1.5);

  useEffect(() => {
    try {
      const mq = window.matchMedia('(pointer: coarse)');
      setIsCoarsePointer(mq.matches);
      setAdaptiveDpr(mq.matches ? 1.25 : Math.min(window.devicePixelRatio || 1, 2));
      const onChange = (e: MediaQueryListEvent) => setIsCoarsePointer(e.matches);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    } catch {
      return undefined;
    }
  }, []);

  const isBalanced = qualityTier === 'balanced';
  const useLightweightMaterials = isCoarsePointer || isBalanced;
  const effectiveDpr = isBalanced ? 1 : isCoarsePointer ? Math.min(adaptiveDpr, 1.5) : adaptiveDpr;
  const shadowMapSize = useLightweightMaterials ? 1024 : 2048;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      style={{ position: 'relative', width: '100%', height: 'calc(100vh - 66px)', overflow: 'hidden' }}
    >
      <Canvas
        shadows={!isBalanced}
        dpr={effectiveDpr}
        camera={{ fov: 58, near: 0.15, far: 240, position: [0, 4.4, 15.8] }}
        gl={{
          antialias: !useLightweightMaterials,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: allRestored ? 1.22 : 1.12,
        }}
      >
        <color attach="background" args={[allRestored ? '#4d7cb0' : '#0b1326']} />
        <fog attach="fog" args={[allRestored ? '#7faed4' : '#0f1b33', 36, 108]} />

        <CelestialSkyDome allRestored={allRestored} />

        {/* Expansive Museum Gallery Lighting Rig */}
        <hemisphereLight
          args={[allRestored ? '#f0f8ff' : '#c6e0ff', '#574838', allRestored ? 1.25 : 0.92]}
        />
        <directionalLight
          position={[14, 30, 12]}
          intensity={allRestored ? 2.6 : 2.1}
          color={allRestored ? '#fff9ee' : '#ffe6c4'}
          castShadow={!isBalanced}
          shadow-mapSize-width={shadowMapSize}
          shadow-mapSize-height={shadowMapSize}
          shadow-camera-near={2}
          shadow-camera-far={85}
          shadow-camera-left={-32}
          shadow-camera-right={32}
          shadow-camera-top={32}
          shadow-camera-bottom={-32}
          shadow-bias={-0.0004}
        />
        {/* Subtle cool counter-fill from opposite horizon */}
        <directionalLight
          position={[-16, 14, -14]}
          intensity={0.68}
          color="#89c9ff"
        />

        <PerformanceGuard onDprChange={setAdaptiveDpr} />
        <SkyEnvironment allRestored={allRestored} />
        <OpenRotunda isCoarsePointer={useLightweightMaterials} />
        <ChronoscopeHub />
        <HeroSculptures />
        <RemainingSculptures />
        <GalleryMonoliths />
        <GuidedTourCurve />
        <SpatialAudioRig />
        <CameraRig />
      </Canvas>

      <NavigationHUD />
    </main>
  );
}
