import { useEffect, useRef } from 'react';
import { CameraControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EXHIBITS, WingId } from '../data/exhibits';
import { useMuseumStore } from '../store/useMuseumStore';

const WING_VIEWS: Record<
  WingId | 'rotunda',
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  rotunda: { pos: [0, 3.8, 12.5], target: [0, 2.8, 0] },
  'vie-sante': { pos: [0, 3.2, -5.5], target: [0, 2.0, -14.5] },
  'terre-climat': { pos: [5.5, 3.2, 0], target: [15.0, 2.0, 0] },
  'espace-energie': { pos: [0, 3.4, 6.2], target: [0, 2.2, 16.5] },
  'communs-ia': { pos: [-5.5, 3.2, 0], target: [-15.0, 2.0, 0] },
};

/**
 * Computes an adaptive framing multiplier from camera FOV and viewport aspect
 * so tall or wide artifacts never clip on narrow portrait mobile screens.
 */
function computeAspectDistanceScale(camera: THREE.Camera, aspect: number): number {
  const fovRad =
    camera instanceof THREE.PerspectiveCamera
      ? THREE.MathUtils.degToRad(camera.fov)
      : THREE.MathUtils.degToRad(50);
  const vFovScale = Math.tan(Math.PI / 6) / Math.tan(fovRad / 2);
  const portraitBoost = aspect < 1 ? Math.min(1.65, 1 / Math.max(aspect, 0.52)) : 1.0;
  return vFovScale * portraitBoost;
}

export function CameraRig() {
  const controlsRef = useRef<CameraControls>(null);
  const pendingOpenExhibitRef = useRef<string | null>(null);

  const { camera, raycaster, size } = useThree();
  const activeWing = useMuseumStore((s) => s.activeWing);
  const wingFocusSeq = useMuseumStore((s) => s.wingFocusSeq);
  const pendingFocusExhibitId = useMuseumStore((s) => s.pendingFocusExhibitId);
  const pendingTeleport = useMuseumStore((s) => s.pendingTeleport);
  const pendingStep = useMuseumStore((s) => s.pendingStep);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);
  const tourActive = useMuseumStore((s) => s.tourActive);
  const setActiveExhibit = useMuseumStore((s) => s.setActiveExhibit);
  const clearPendingFocusExhibit = useMuseumStore((s) => s.clearPendingFocusExhibit);

  // Restrict Raycaster strictly to Layer 1 (floor & pedestals) while camera renders all layers
  useEffect(() => {
    camera.layers.enableAll();
    raycaster.layers.set(1);
  }, [camera, raycaster]);

  // Open exhibit card cleanly on CameraControls `rest` event (immediate after smooth settle)
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const handleRest = () => {
      if (pendingOpenExhibitRef.current) {
        const id = pendingOpenExhibitRef.current;
        pendingOpenExhibitRef.current = null;
        setActiveExhibit(id);
        clearPendingFocusExhibit();
      }
    };

    controls.addEventListener('rest', handleRest);
    return () => {
      controls.removeEventListener('rest', handleRest);
    };
  }, [setActiveExhibit, clearPendingFocusExhibit]);

  // Initial Rotunda entrance view
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const view = WING_VIEWS.rotunda;
    controls.setLookAt(
      view.pos[0],
      view.pos[1],
      view.pos[2],
      view.target[0],
      view.target[1],
      view.target[2],
      !reducedMotion
    );
  }, [reducedMotion]);

  // Wing Room Picker camera transition
  useEffect(() => {
    if (wingFocusSeq === 0) return;
    const controls = controlsRef.current;
    if (!controls) return;
    pendingOpenExhibitRef.current = null;
    const view = WING_VIEWS[activeWing];
    controls.setLookAt(
      view.pos[0],
      view.pos[1],
      view.pos[2],
      view.target[0],
      view.target[1],
      view.target[2],
      !reducedMotion
    );
  }, [activeWing, wingFocusSeq, reducedMotion]);

  // Seamless Zoom-to-Artifact with adaptive FOV/aspect distance calculation
  useEffect(() => {
    if (!pendingFocusExhibitId) return;
    const controls = controlsRef.current;
    const exhibit = EXHIBITS.find((e) => e.id === pendingFocusExhibitId);
    if (!controls || !exhibit) return;

    const aspect = size.width / Math.max(size.height, 1);
    const scale = computeAspectDistanceScale(camera, aspect);
    const [ex, ey, ez] = exhibit.spatial.position;
    const [ox, oy, oz] = exhibit.spatial.cameraOffset;
    const targetY = exhibit.id === 'jwst-telescope' ? ey : ey + 2.05;

    const px = ex + ox * scale;
    const py = Math.max(1.8, ey + oy);
    const pz = ez + oz * scale;

    if (reducedMotion) {
      pendingOpenExhibitRef.current = null;
      controls.setLookAt(px, py, pz, ex, targetY, ez, false);
      setActiveExhibit(exhibit.id);
      clearPendingFocusExhibit();
    } else {
      pendingOpenExhibitRef.current = exhibit.id;
      controls.setLookAt(px, py, pz, ex, targetY, ez, true);
    }
  }, [
    pendingFocusExhibitId,
    camera,
    size.width,
    size.height,
    reducedMotion,
    setActiveExhibit,
    clearPendingFocusExhibit,
  ]);

  // Raycast Floor Teleportation
  useEffect(() => {
    if (!pendingTeleport) return;
    const controls = controlsRef.current;
    if (!controls) return;
    pendingOpenExhibitRef.current = null;

    const [tx, , tz] = pendingTeleport.target;
    const currentTarget = new THREE.Vector3();
    const currentPos = new THREE.Vector3();
    controls.getTarget(currentTarget);
    controls.getPosition(currentPos);

    const lookDir = currentTarget.sub(currentPos);
    lookDir.y = 0;
    if (lookDir.lengthSq() < 0.01) lookDir.set(0, 0, -1);
    lookDir.normalize().multiplyScalar(5.0);

    controls.setLookAt(
      tx,
      2.35,
      tz,
      tx + lookDir.x,
      2.15,
      tz + lookDir.z,
      !reducedMotion
    );
  }, [pendingTeleport, reducedMotion]);

  // WCAG 2.2 SC 2.5.7 Discrete Step Buttons (0.8 units forward / 22.5 deg turn)
  useEffect(() => {
    if (!pendingStep) return;
    const controls = controlsRef.current;
    if (!controls) return;
    const animate = !reducedMotion;

    if (pendingStep.direction === 'forward') {
      controls.forward(0.8, animate);
    } else if (pendingStep.direction === 'turnLeft') {
      controls.rotate(Math.PI / 8, 0, animate);
    } else if (pendingStep.direction === 'turnRight') {
      controls.rotate(-Math.PI / 8, 0, animate);
    }
  }, [pendingStep, reducedMotion]);

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      enabled={!tourActive}
      smoothTime={0.65}
      draggingSmoothTime={0.2}
      maxPolarAngle={Math.PI * 0.49}
      minPolarAngle={0.28}
      minDistance={2.2}
      maxDistance={26}
      dollySpeed={0.6}
      truckSpeed={0.8}
    />
  );
}
