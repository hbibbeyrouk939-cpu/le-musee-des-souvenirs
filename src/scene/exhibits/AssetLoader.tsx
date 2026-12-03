import { Component, ReactNode, Suspense, useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

interface ModelErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ModelErrorBoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<ModelErrorBoundaryProps, ModelErrorBoundaryState> {
  state: ModelErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ModelErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

let sharedKtx2Loader: KTX2Loader | null = null;

function getKtx2Loader(gl: THREE.WebGLRenderer): KTX2Loader {
  if (!sharedKtx2Loader) {
    sharedKtx2Loader = new KTX2Loader();
    sharedKtx2Loader.setTranscoderPath('/basis/');
    sharedKtx2Loader.setWorkerLimit(4);
    sharedKtx2Loader.detectSupport(gl);
  }
  return sharedKtx2Loader;
}

interface GLBModelProps {
  modelPath: string;
  targetSize: number;
  onSelect?: () => void;
}

function GLBModel({ modelPath, targetSize, onSelect }: GLBModelProps) {
  const { gl } = useThree();

  const gltf = useGLTF(modelPath, '/draco/', true, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.setKTX2Loader(getKtx2Loader(gl) as unknown as Parameters<typeof loader.setKTX2Loader>[0]);
  });

  const normalizedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = targetSize / maxDim;
    clone.scale.setScalar(scale);
    clone.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.layers.set(1);
      }
    });
    return clone;
  }, [gltf.scene, targetSize]);

  useEffect(() => {
    return () => {
      normalizedScene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry?.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material?.dispose();
          }
        }
      });
    };
  }, [normalizedScene]);

  return (
    <primitive
      object={normalizedScene}
      onClick={(e: { stopPropagation: () => void }) => {
        e.stopPropagation();
        onSelect?.();
      }}
    />
  );
}

export interface AssetLoaderProps {
  modelPath?: string;
  targetSize?: number;
  fallback: ReactNode;
  onSelect?: () => void;
}

/**
 * Hybrid 3D asset loader: loads Draco/Meshopt/KTX2-compressed GLB from public/models/
 * when present, and falls back instantaneously to the high-craft procedural sculpture
 * without blocking or crashing if the external file has not been downloaded yet.
 */
export function AssetLoader({
  modelPath,
  targetSize = 1.7,
  fallback,
  onSelect,
}: AssetLoaderProps) {
  if (!modelPath) {
    return <>{fallback}</>;
  }

  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GLBModel modelPath={modelPath} targetSize={targetSize} onSelect={onSelect} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
