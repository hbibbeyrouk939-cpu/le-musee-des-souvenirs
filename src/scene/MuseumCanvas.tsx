import { Component, ReactNode, Suspense, useEffect, useState } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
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

function ProceduralSkyFallback({ allRestored }: { allRestored: boolean }) {
  return (
    <Environment resolution={256} frames={1}>
      <Lightformer
        form="ring"
        intensity={allRestored ? 3.2 : 2.1}
        color={allRestored ? '#fff9ea' : '#ffe3bd'}
        position={[0, 12, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={16}
      />
      <Lightformer
        form="rect"
        intensity={allRestored ? 1.8 : 1.2}
        color={allRestored ? '#9be2ff' : '#79b8e6'}
        position={[0, 6, -16]}
        scale={[22, 8, 1]}
      />
      <Lightformer
        form="rect"
        intensity={1.1}
        color="#f0cba0"
        position={[14, 4, 10]}
        rotation={[0, -Math.PI / 3, 0]}
        scale={[14, 6, 1]}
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
        <Environment files={hdrFile} background={false} environmentIntensity={allRestored ? 1.15 : 0.85} />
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
  const shadowMapSize = useLightweightMaterials ? 512 : 1024;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      style={{ position: 'relative', width: '100%', height: 'calc(100vh - 66px)', overflow: 'hidden' }}
    >
      <Canvas
        shadows={!isBalanced}
        dpr={effectiveDpr}
        camera={{ fov: 50, near: 0.1, far: 140, position: [0, 3.8, 12.5] }}
        gl={{
          antialias: !useLightweightMaterials,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: allRestored ? 1.18 : 1.04,
        }}
      >
        <color attach="background" args={[allRestored ? '#9dc7e8' : '#1b263b']} />
        <fog attach="fog" args={[allRestored ? '#c2dff5' : '#1b263b', 22, 62]} />

        <hemisphereLight
          args={[allRestored ? '#e8f5ff' : '#bfd8f2', '#4a4035', allRestored ? 1.15 : 0.78]}
        />
        <directionalLight
          position={[12, 24, 10]}
          intensity={allRestored ? 2.4 : 1.75}
          color={allRestored ? '#fff9ee' : '#ffe4be'}
          castShadow={!isBalanced}
          shadow-mapSize-width={shadowMapSize}
          shadow-mapSize-height={shadowMapSize}
          shadow-camera-near={2}
          shadow-camera-far={65}
          shadow-camera-left={-26}
          shadow-camera-right={26}
          shadow-camera-top={26}
          shadow-camera-bottom={-26}
          shadow-bias={-0.0004}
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
