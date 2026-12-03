import { useEffect, useMemo, useRef } from 'react';
import { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { EXHIBITS, WINGS } from '../../data/exhibits';
import { useMuseumStore } from '../../store/useMuseumStore';

interface OpenRotundaProps {
  isCoarsePointer: boolean;
}

const DRAG_THRESHOLD_PX = 6;

function createTravertineTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d9d2c5';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle limestone pores & warm mineral striations
    for (let i = 0; i < 1800; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const w = 1 + Math.random() * 5;
      const h = 1 + Math.random() * 1.5;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 118, 98, 0.09)' : 'rgba(255, 252, 245, 0.14)';
      ctx.fillRect(x, y, w, h);
    }

    ctx.strokeStyle = 'rgba(176, 146, 94, 0.18)';
    for (let v = 0; v < 10; v++) {
      ctx.beginPath();
      let x = 0;
      let y = Math.random() * 512;
      ctx.moveTo(x, y);
      ctx.lineWidth = 0.8 + Math.random() * 1.4;
      for (let s = 0; s < 16; s++) {
        x += 34;
        y += (Math.random() - 0.5) * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(165, 145, 115, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, 510, 510);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

const NOOP_RAYCAST = () => null;

export function OpenRotunda({ isCoarsePointer }: OpenRotundaProps) {
  const requestTeleport = useMuseumStore((s) => s.requestTeleport);
  const requestFocusExhibit = useMuseumStore((s) => s.requestFocusExhibit);
  const restoredIds = useMuseumStore((s) => s.restoredIds);

  const columnsRef = useRef<THREE.InstancedMesh>(null);
  const ribsRef = useRef<THREE.InstancedMesh>(null);
  const pointerDownPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const floorTexture = useMemo(() => createTravertineTexture(), []);

  // Shared PBR materials (low draw calls, zero duplicate shader compilations)
  const materials = useMemo(() => {
    const marbleFloor = new THREE.MeshStandardMaterial({
      map: floorTexture,
      roughness: 0.28,
      metalness: 0.08,
    });
    const limestone = new THREE.MeshStandardMaterial({
      color: 0xe6dfd3,
      roughness: 0.62,
      metalness: 0.04,
    });
    const futureStone = new THREE.MeshStandardMaterial({
      color: 0xc9d7e8,
      roughness: 0.42,
      metalness: 0.16,
    });
    const brushedBrass = new THREE.MeshStandardMaterial({
      color: 0xd6b26e,
      roughness: 0.22,
      metalness: 0.92,
    });
    const plinthPast = new THREE.MeshStandardMaterial({
      color: 0xebe5da,
      roughness: 0.48,
      metalness: 0.06,
    });
    const plinthFuture = new THREE.MeshStandardMaterial({
      color: 0x1a2639,
      roughness: 0.3,
      metalness: 0.55,
    });
    const glassMaterial = isCoarsePointer
      ? new THREE.MeshStandardMaterial({
          color: 0xaad8f5,
          roughness: 0.12,
          metalness: 0.72,
          transparent: true,
          opacity: 0.34,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xd9f2ff,
          transmission: 1,
          thickness: 0.4,
          roughness: 0.08,
          ior: 1.5,
          transparent: false,
        });

    return {
      marbleFloor,
      limestone,
      futureStone,
      brushedBrass,
      plinthPast,
      plinthFuture,
      glassMaterial,
    };
  }, [floorTexture, isCoarsePointer]);

  // Dispose procedural GPU resources cleanly on unmount
  useEffect(() => {
    return () => {
      floorTexture.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [floorTexture, materials]);

  // Populate static InstancedMeshes once and lock matrixAutoUpdate = false
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (columnsRef.current) {
      let idx = 0;
      // 16 Rotunda perimeter columns (skipping the 4 wide cardinal wing openings)
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2 + Math.PI / 16;
        const r = 11.4;
        dummy.position.set(Math.cos(angle) * r, 4.6, Math.sin(angle) * r);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        columnsRef.current.setMatrixAt(idx++, dummy.matrix);
      }

      // 4 pairs of open wing colonnade pillars (16 columns total)
      WINGS.forEach((wing) => {
        const cos = Math.cos(wing.angleRad);
        const sin = Math.sin(wing.angleRad);
        const perpX = -sin;
        const perpZ = cos;
        [14.5, 20.5].forEach((dist) => {
          [-5.6, 5.6].forEach((offset) => {
            dummy.position.set(cos * dist + perpX * offset, 4.2, sin * dist + perpZ * offset);
            dummy.rotation.set(0, wing.angleRad, 0);
            dummy.scale.set(0.85, 0.92, 0.85);
            dummy.updateMatrix();
            columnsRef.current!.setMatrixAt(idx++, dummy.matrix);
          });
        });
      });

      columnsRef.current.instanceMatrix.needsUpdate = true;
      columnsRef.current.matrixAutoUpdate = false;
      columnsRef.current.updateMatrix();
    }

    if (ribsRef.current) {
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2 + Math.PI / 16;
        dummy.position.set(Math.cos(angle) * 8.4, 9.6, Math.sin(angle) * 8.4);
        dummy.rotation.set(0, -angle, Math.PI / 3.4);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ribsRef.current.setMatrixAt(i, dummy.matrix);
      }
      ribsRef.current.instanceMatrix.needsUpdate = true;
      ribsRef.current.matrixAutoUpdate = false;
      ribsRef.current.updateMatrix();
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
    // Keep teleportation comfortably inside the open museum footprint
    const clampedX = Math.max(-21, Math.min(21, p.x));
    const clampedZ = Math.max(-21, Math.min(21, p.z));
    requestTeleport([clampedX, 0, clampedZ]);
  };

  return (
    <group name="open-rotunda-architecture">
      {/* Main Interactive Floor Disc (Layer 1 for disciplined Raycast Teleportation) */}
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
        <circleGeometry args={[25, 64]} />
      </mesh>

      {/* Concentric Brass Timeline Rings on Rotunda Floor */}
      {[3.4, 8.2, 11.8].map((radius) => (
        <mesh
          key={radius}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.015, 0]}
          material={materials.brushedBrass}
          raycast={NOOP_RAYCAST}
        >
          <ringGeometry args={[radius - 0.05, radius + 0.05, 72]} />
        </mesh>
      ))}

      {/* Central Chronoscope is now mounted interactively by ChronoscopeHub.tsx */}

      {/* Open Sky Oculus Ring Overhead (Lets natural daylight flood the Rotunda) */}
      <mesh
        position={[0, 10.6, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.limestone}
        raycast={NOOP_RAYCAST}
      >
        <torusGeometry args={[6.2, 0.48, 16, 64]} />
      </mesh>
      <mesh
        position={[0, 10.35, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.brushedBrass}
        raycast={NOOP_RAYCAST}
      >
        <torusGeometry args={[6.2, 0.09, 12, 64]} />
      </mesh>

      {/* Outer Rotunda Cornice Ring */}
      <mesh
        position={[0, 9.2, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.limestone}
        raycast={NOOP_RAYCAST}
      >
        <torusGeometry args={[11.4, 0.55, 16, 64]} />
      </mesh>

      {/* 32 Instanced Architectural Columns (1 Draw Call) */}
      <instancedMesh
        ref={columnsRef}
        args={[undefined, undefined, 32]}
        castShadow
        receiveShadow
        material={materials.limestone}
        raycast={NOOP_RAYCAST}
      >
        <cylinderGeometry args={[0.34, 0.42, 9.2, 16]} />
      </instancedMesh>

      {/* 16 Instanced Open Vault Ribs Supporting the Oculus (1 Draw Call) */}
      <instancedMesh
        ref={ribsRef}
        args={[undefined, undefined, 16]}
        material={materials.limestone}
        raycast={NOOP_RAYCAST}
      >
        <boxGeometry args={[0.32, 6.2, 0.42]} />
      </instancedMesh>

      {/* 4 Open Radial Skylit Wings (Past inner ring → Future azure outer terrace) */}
      {WINGS.map((wing) => (
        <group key={wing.id} rotation={[0, -wing.angleRad, 0]}>
          {/* Open Skylit Wing Portal Arch */}
          <mesh
            position={[12.5, 4.6, 0]}
            rotation={[0, Math.PI / 2, 0]}
            material={materials.limestone}
            raycast={NOOP_RAYCAST}
          >
            <torusGeometry args={[5.4, 0.34, 12, 36, Math.PI]} />
          </mesh>

          {/* Outer 2046 Horizon Terrace Deck (Cool luminous stone) */}
          <mesh
            position={[18.8, 0.03, 0]}
            receiveShadow
            material={materials.futureStone}
            onPointerDown={handleFloorPointerDown}
            onPointerUp={handleFloorPointerUp}
            onUpdate={(self) => self.layers.set(1)}
          >
            <boxGeometry args={[9.2, 0.06, 11.4]} />
          </mesh>

          {/* Subtle Glass / Reflective Horizon Threshold Dividers (raycast disabled) */}
          <mesh
            position={[15.0, 2.2, -5.2]}
            material={materials.glassMaterial}
            raycast={NOOP_RAYCAST}
          >
            <boxGeometry args={[0.14, 4.2, 1.4]} />
          </mesh>
          <mesh
            position={[15.0, 2.2, 5.2]}
            material={materials.glassMaterial}
            raycast={NOOP_RAYCAST}
          >
            <boxGeometry args={[0.14, 4.2, 1.4]} />
          </mesh>
        </group>
      ))}

      {/* 12 Interactive Exhibit Pedestals (Layer 1 for Raycast selection; ready for Phase 3/4 sculptures) */}
      {EXHIBITS.map((ex) => {
        const isSuspended = ex.id === 'jwst-telescope';
        const isFuture = ex.era === 'future';
        const isRestored = restoredIds.includes(ex.id);
        const [x, y, z] = ex.spatial.position;

        if (isSuspended) return null;

        return (
          <group key={ex.id} position={[x, y, z]}>
            {/* Stepped Pedestal Base */}
            <mesh
              position={[0, 0.14, 0]}
              castShadow
              receiveShadow
              material={isFuture ? materials.plinthFuture : materials.plinthPast}
              raycast={NOOP_RAYCAST}
            >
              <cylinderGeometry args={[1.25, 1.4, 0.28, 24]} />
            </mesh>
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
              <cylinderGeometry args={[0.92, 1.02, 1.04, 24]} />
            </mesh>

            {/* Brass / Cyan Halo Trim (raycast disabled so it never swallows clicks) */}
            <mesh
              position={[0, 1.32, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              raycast={NOOP_RAYCAST}
            >
              <torusGeometry args={[0.96, 0.035, 10, 36]} />
              <meshStandardMaterial
                color={isFuture ? (isRestored ? 0x5ce1e6 : 0x4b7485) : 0xd6b26e}
                emissive={isFuture ? (isRestored ? 0x2ec4cf : 0x1a3f4f) : 0x473314}
                emissiveIntensity={isFuture && isRestored ? 1.1 : 0.45}
                roughness={0.22}
                metalness={0.85}
              />
            </mesh>


          </group>
        );
      })}
    </group>
  );
}
