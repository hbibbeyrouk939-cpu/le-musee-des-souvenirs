import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useTexture } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { NavigationHUD } from '../components/NavigationHUD';
import {
  EXHIBITS,
  Exhibit,
  FallbackSculptureType,
  TOTAL_FUTURE_MEMORIES,
  WINGS,
  WingId,
} from '../data/exhibits';
import { useMuseumStore } from '../store/useMuseumStore';
import { SpatialAudioRig } from './SpatialAudioRig';

/* ======================== CAMERA PRESETS (MOBILE PORTRAIT-FRIENDLY) ======================== */
const MOBILE_WING_VIEWS: Record<
  WingId | 'rotunda',
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  rotunda: { pos: [0, 4.6, 17.5], target: [0, 3.2, 0] },
  'vie-sante': { pos: [0, 3.7, -4.4], target: [0, 2.2, -15.5] },
  'terre-climat': { pos: [4.4, 3.7, 0], target: [15.5, 2.2, 0] },
  'espace-energie': { pos: [0, 3.9, 4.8], target: [0, 2.3, 16.5] },
  'communs-ia': { pos: [-4.4, 3.7, 0], target: [-15.5, 2.2, 0] },
};

function computePortalTransform(ex: Exhibit): {
  position: [number, number, number];
  rotationY: number;
} {
  const [x, , z] = ex.spatial.position;
  const [ox, , oz] = ex.spatial.cameraOffset;
  const dir = new THREE.Vector2(ox, oz).normalize();
  const bx = x - dir.x * 2.1;
  const bz = z - dir.y * 2.1;
  const rotationY = Math.atan2(dir.x, dir.y);
  return { position: [bx, 2.95, bz], rotationY };
}

/* ======================== LIGHTWEIGHT ROTUNDA DOME (SAME AESTHETIC, LOW DRAW CALLS) ======================== */
function MobileRotundaLite({ allRestored }: { allRestored: boolean }) {
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);
  const ringRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  const pillars = useMemo(() => {
    const items: Array<{ x: number; z: number; angle: number }> = [];
    const count = 12;
    const radius = 21.8;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.PI / count;
      items.push({
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
        angle,
      });
    }
    return items;
  }, []);

  const domeRibs = useMemo(() => {
    const angles: number[] = [];
    const count = 8;
    for (let i = 0; i < count; i++) {
      angles.push((i / count) * Math.PI * 2);
    }
    return angles;
  }, []);

  const ribGeometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const segs = 14;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const theta = t * (Math.PI * 0.44);
      const r = 21.8 * Math.cos(theta);
      const y = 7.4 + 14.5 * Math.sin(theta);
      points.push(new THREE.Vector3(r, y, 0));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 16, 0.22, 6, false);
  }, []);

  const starGeometry = useMemo(() => {
    const count = 160;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 68 + Math.random() * 18;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.12 + Math.random() * 0.88);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      ribGeometry.dispose();
      starGeometry.dispose();
    };
  }, [ribGeometry, starGeometry]);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.08);
    if (ringRef.current) {
      ringRef.current.rotation.z += dt * 0.28;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += dt * 0.42;
      coreRef.current.rotation.x += dt * 0.18;
    }
  });

  const brassColor = '#e0bc75';
  const accentCyan = allRestored ? '#ffd98e' : '#67e8ed';

  return (
    <group name="mobile-rotunda-lite">
      {/* Lightweight Starfield */}
      <points geometry={starGeometry} raycast={() => null}>
        <pointsMaterial
          color="#fff3d6"
          size={0.48}
          sizeAttenuation
          transparent
          opacity={allRestored ? 0.4 : 0.82}
          depthWrite={false}
        />
      </points>

      {/* Main Circular Marble-Tone Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} raycast={() => null}>
        <circleGeometry args={[28, 36]} />
        <meshLambertMaterial color={allRestored ? '#24314a' : '#141d31'} />
      </mesh>

      {/* Concentric Brass Floor Inlays */}
      {[5.2, 12.2, 20.6].map((radius) => (
        <mesh
          key={radius}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.02, 0]}
          raycast={() => null}
        >
          <ringGeometry args={[radius - 0.12, radius + 0.12, 40]} />
          <meshBasicMaterial color={brassColor} transparent opacity={0.55} />
        </mesh>
      ))}

      {/* 4 Wing Floor Pathways */}
      {WINGS.map((w) => (
        <mesh
          key={w.id}
          rotation={[-Math.PI / 2, 0, -w.angleRad]}
          position={[Math.sin(w.angleRad) * 12.5, 0.015, -Math.cos(w.angleRad) * 12.5]}
          raycast={() => null}
        >
          <planeGeometry args={[3.2, 16]} />
          <meshBasicMaterial color={w.accentHex} transparent opacity={0.14} />
        </mesh>
      ))}

      {/* Outer Colonnade Pillars (12 limestone + brass capital/base) */}
      {pillars.map((p, idx) => (
        <group key={idx} position={[p.x, 0, p.z]}>
          <mesh position={[0, 3.7, 0]} raycast={() => null}>
            <cylinderGeometry args={[0.38, 0.44, 7.4, 10]} />
            <meshLambertMaterial color="#ddd4c6" />
          </mesh>
          <mesh position={[0, 7.45, 0]} raycast={() => null}>
            <cylinderGeometry args={[0.56, 0.42, 0.36, 10]} />
            <meshLambertMaterial color={brassColor} />
          </mesh>
          <mesh position={[0, 0.2, 0]} raycast={() => null}>
            <cylinderGeometry args={[0.54, 0.6, 0.4, 10]} />
            <meshLambertMaterial color="#1f2c44" />
          </mesh>
        </group>
      ))}

      {/* Upper Cornice Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 7.6, 0]} raycast={() => null}>
        <torusGeometry args={[21.8, 0.34, 8, 36]} />
        <meshLambertMaterial color={brassColor} />
      </mesh>

      {/* Arched Dome Ribs */}
      {domeRibs.map((angle, idx) => (
        <mesh
          key={idx}
          geometry={ribGeometry}
          rotation={[0, angle, 0]}
          raycast={() => null}
        >
          <meshLambertMaterial color={brassColor} />
        </mesh>
      ))}

      {/* Glowing Brass Oculus Crown */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 21.6, 0]} raycast={() => null}>
        <torusGeometry args={[4.1, 0.28, 8, 28]} />
        <meshBasicMaterial color={allRestored ? '#fff2cc' : '#e0bc75'} />
      </mesh>

      {/* Central Lightweight Chronoscope Hub */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.42, 0]} raycast={() => null}>
          <cylinderGeometry args={[2.1, 2.5, 0.84, 18]} />
          <meshLambertMaterial color="#18233a" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.86, 0]} raycast={() => null}>
          <torusGeometry args={[2.12, 0.08, 6, 28]} />
          <meshBasicMaterial color={brassColor} />
        </mesh>
        <mesh ref={ringRef} position={[0, 2.7, 0]} rotation={[0.45, 0.2, 0]} raycast={() => null}>
          <torusGeometry args={[1.45, 0.055, 6, 28]} />
          <meshBasicMaterial color={accentCyan} transparent opacity={0.85} />
        </mesh>
        <mesh ref={coreRef} position={[0, 2.7, 0]} raycast={() => null}>
          <octahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial
            color={accentCyan}
            emissive={accentCyan}
            emissiveIntensity={0.45}
            roughness={0.25}
            metalness={0.65}
          />
        </mesh>
      </group>
    </group>
  );
}

/* ======================== LIGHTWEIGHT 3D SCULPTURE PER EXHIBIT ======================== */
function LiteSculpture({
  type,
  accent,
  fading,
}: {
  type: FallbackSculptureType;
  accent: string;
  fading: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  useFrame((state, delta) => {
    if (reducedMotion || !groupRef.current) return;
    const dt = Math.min(delta, 0.08);
    groupRef.current.rotation.y += dt * 0.45;
    groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.4) * 0.08;
  });

  const opacity = fading ? 0.62 : 1;
  const matProps = {
    color: accent,
    emissive: accent,
    emissiveIntensity: fading ? 0.2 : 0.36,
    roughness: 0.3,
    metalness: 0.55,
    transparent: fading,
    opacity,
  };

  return (
    <group ref={groupRef}>
      {type === 'dnaHelix' && (
        <>
          <mesh rotation={[0.3, 0, 0.35]}>
            <torusGeometry args={[0.68, 0.075, 8, 22]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh rotation={[-0.3, 0.9, -0.35]}>
            <torusGeometry args={[0.68, 0.075, 8, 22]} />
            <meshStandardMaterial color="#f5d58e" emissive="#c4943a" emissiveIntensity={0.25} roughness={0.3} metalness={0.7} transparent={fading} opacity={opacity} />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.26, 0]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
          </mesh>
        </>
      )}

      {type === 'jwstMirror' && (
        <>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.92, 0.92, 0.14, 6]} />
            <meshStandardMaterial color="#f0c35b" emissive="#a8791c" emissiveIntensity={0.35} roughness={0.18} metalness={0.9} />
          </mesh>
          <mesh position={[0, 0, 0.22]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.1, 6]} />
            <meshStandardMaterial color="#18233a" roughness={0.35} metalness={0.6} />
          </mesh>
        </>
      )}

      {type === 'iterTokamak' && (
        <>
          <mesh rotation={[Math.PI / 2.6, 0, 0]}>
            <torusGeometry args={[0.72, 0.22, 10, 24]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh rotation={[Math.PI / 2.6, 0, 0]}>
            <torusGeometry args={[0.72, 0.07, 6, 24]} />
            <meshBasicMaterial color="#fff1c4" />
          </mesh>
        </>
      )}

      {type === 'lisaTriangle' && (
        <>
          <mesh rotation={[0.4, 0, 0]}>
            <torusGeometry args={[0.82, 0.055, 6, 3]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh>
            <icosahedronGeometry args={[0.22, 0]} />
            <meshBasicMaterial color="#e6f7ff" />
          </mesh>
        </>
      )}

      {type === 'barcodePrism' && (
        <>
          {[-0.36, -0.12, 0.12, 0.36].map((x, i) => (
            <mesh key={i} position={[x, 0, 0]}>
              <boxGeometry args={[i % 2 === 0 ? 0.1 : 0.16, 0.95 + (i % 2) * 0.24, 0.24]} />
              <meshStandardMaterial {...matProps} />
            </mesh>
          ))}
        </>
      )}

      {type === 'petaseEnzyme' && (
        <>
          <mesh>
            <torusKnotGeometry args={[0.48, 0.12, 32, 6]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
        </>
      )}

      {type === 'arthaVisor' && (
        <>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.26, 0.72, 6, 12]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.78, 0.04, 6, 20]} />
            <meshBasicMaterial color="#f5d58e" />
          </mesh>
        </>
      )}

      {type === 'oceanVortex' && (
        <>
          <mesh position={[0, 0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.72, 0.07, 6, 22]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.48, 0.065, 6, 20]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[0, -0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.24, 0.055, 6, 16]} />
            <meshBasicMaterial color="#b8f5ff" />
          </mesh>
        </>
      )}

      {type === 'mrnaCapsule' && (
        <>
          <mesh>
            <icosahedronGeometry args={[0.58, 1]} />
            <meshStandardMaterial {...matProps} wireframe />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.32, 12, 10]} />
            <meshStandardMaterial color="#ffe0a6" emissive={accent} emissiveIntensity={0.4} roughness={0.25} metalness={0.4} transparent={fading} opacity={opacity} />
          </mesh>
        </>
      )}

      {type === 'mofLattice' && (
        <>
          <mesh>
            <octahedronGeometry args={[0.68, 0]} />
            <meshStandardMaterial {...matProps} wireframe />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.34, 0]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
        </>
      )}

      {type === 'neuromorphicChip' && (
        <>
          <mesh rotation={[0.35, 0.4, 0]}>
            <boxGeometry args={[0.92, 0.16, 0.92]} />
            <meshStandardMaterial color="#1b2944" roughness={0.3} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.16, 0]} rotation={[0.35, 0.4, 0]}>
            <boxGeometry args={[0.48, 0.14, 0.48]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
        </>
      )}

      {type === 'basaltMineral' && (
        <>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.24, 0.28, 1.1, 6]} />
            <meshStandardMaterial {...matProps} />
          </mesh>
          <mesh position={[0.34, -0.1, 0.18]}>
            <cylinderGeometry args={[0.18, 0.22, 0.72, 6]} />
            <meshStandardMaterial color="#27364f" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[-0.32, -0.16, -0.14]}>
            <cylinderGeometry args={[0.16, 0.2, 0.62, 6]} />
            <meshStandardMaterial color="#27364f" roughness={0.4} metalness={0.5} />
          </mesh>
        </>
      )}
    </group>
  );
}

/* ======================== FLOATING LIGHTWEIGHT ARTWORK PORTAL ======================== */
function LitePortalArtwork({
  imagePath,
  accent,
  fading,
}: {
  imagePath: string;
  accent: string;
  fading: boolean;
}) {
  const texture = useTexture(imagePath);

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 1;
    texture.needsUpdate = true;
  }, [texture]);

  return (
    <group>
      {/* Glowing Frame Backing */}
      <mesh position={[0, 0, -0.05]}>
        <planeGeometry args={[3.56, 2.08]} />
        <meshBasicMaterial color={accent} transparent opacity={fading ? 0.35 : 0.65} />
      </mesh>
      {/* Exhibit Artwork Image */}
      <mesh>
        <planeGeometry args={[3.4, 1.92]} />
        <meshBasicMaterial
          map={texture}
          transparent={fading}
          opacity={fading ? 0.58 : 0.98}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/* ======================== MOBILE EXHIBIT STATION ======================== */
function MobileExhibitStation({ exhibit }: { exhibit: Exhibit }) {
  const restoredIds = useMuseumStore((s) => s.restoredIds);
  const focusedExhibitId = useMuseumStore((s) => s.focusedExhibitId);
  const requestFocusExhibit = useMuseumStore((s) => s.requestFocusExhibit);
  const setActiveExhibit = useMuseumStore((s) => s.setActiveExhibit);

  const isFuture = exhibit.era === 'future';
  const isRestored = restoredIds.includes(exhibit.id);
  const isFading = isFuture && !isRestored;
  const isFocused = focusedExhibitId === exhibit.id;
  const isSuspended = exhibit.id === 'jwst-telescope';

  const portal = useMemo(() => computePortalTransform(exhibit), [exhibit]);
  const [ex, ey, ez] = exhibit.spatial.position;
  const sculptureY = isSuspended ? ey : ey + 2.15;

  const handleTap = () => {
    if (isFocused) {
      setActiveExhibit(exhibit.id);
    } else {
      requestFocusExhibit(exhibit.id, false);
    }
  };

  return (
    <group name={`mobile-exhibit-${exhibit.id}`}>
      {/* Pedestal (skip for suspended JWST) */}
      {!isSuspended && (
        <group
          position={[ex, 0, ez]}
          onClick={(e) => {
            e.stopPropagation();
            handleTap();
          }}
        >
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.92, 1.06, 1.24, 14]} />
            <meshLambertMaterial color={isFuture ? '#16233a' : '#e6dfd3'} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 1.26, 0]}>
            <torusGeometry args={[0.95, 0.055, 6, 22]} />
            <meshBasicMaterial color={isFocused ? '#fff2cc' : exhibit.spatial.accentHex} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <ringGeometry args={[1.18, isFocused ? 1.48 : 1.32, 24]} />
            <meshBasicMaterial
              color={exhibit.spatial.accentHex}
              transparent
              opacity={isFocused ? 0.85 : 0.35}
            />
          </mesh>
        </group>
      )}

      {/* Lightweight 3D Sculpture */}
      <group
        position={[ex, sculptureY, ez]}
        onClick={(e) => {
          e.stopPropagation();
          handleTap();
        }}
      >
        <LiteSculpture
          type={exhibit.asset.fallbackType}
          accent={exhibit.spatial.accentHex}
          fading={isFading}
        />
      </group>

      {/* Floating Artwork Portal Behind Pedestal */}
      {!isSuspended && (
        <group
          position={portal.position}
          rotation={[0, portal.rotationY, 0]}
          onClick={(e) => {
            e.stopPropagation();
            handleTap();
          }}
        >
          <Suspense
            fallback={
              <mesh>
                <planeGeometry args={[3.4, 1.92]} />
                <meshBasicMaterial color="#1a2742" transparent opacity={0.75} />
              </mesh>
            }
          >
            <LitePortalArtwork
              imagePath={exhibit.imagePath}
              accent={exhibit.spatial.accentHex}
              fading={isFading}
            />
          </Suspense>
        </group>
      )}
    </group>
  );
}

/* ======================== SMOOTH MOBILE CAMERA RIG (SWIPE LOOK + STATION GLIDE + TOUR) ======================== */
function MobileCameraRig() {
  const { camera, gl, size } = useThree();
  const activeWing = useMuseumStore((s) => s.activeWing);
  const wingFocusSeq = useMuseumStore((s) => s.wingFocusSeq);
  const focusedExhibitId = useMuseumStore((s) => s.focusedExhibitId);
  const pendingFocusExhibitId = useMuseumStore((s) => s.pendingFocusExhibitId);
  const pendingFocusOpenDrawer = useMuseumStore((s) => s.pendingFocusOpenDrawer);
  const tourActive = useMuseumStore((s) => s.tourActive);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);
  const clearPendingFocusExhibit = useMuseumStore((s) => s.clearPendingFocusExhibit);
  const setActiveExhibit = useMuseumStore((s) => s.setActiveExhibit);
  const setTourActive = useMuseumStore((s) => s.setTourActive);

  const desiredPos = useRef(new THREE.Vector3(0, 4.6, 17.5));
  const desiredTarget = useRef(new THREE.Vector3(0, 3.2, 0));
  const currentTarget = useRef(new THREE.Vector3(0, 3.2, 0));
  const lookYawOffset = useRef(0);
  const lookPitchOffset = useRef(0);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const tourElapsedRef = useRef(0);
  const lastTourIdxRef = useRef(-1);
  const tmpOffsetVec = useRef(new THREE.Vector3());
  const upAxis = useRef(new THREE.Vector3(0, 1, 0));

  // 1-finger gentle swipe look-around on canvas
  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      dragRef.current = { active: true, x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.x;
      const dy = e.clientY - dragRef.current.y;
      dragRef.current.x = e.clientX;
      dragRef.current.y = e.clientY;
      lookYawOffset.current = THREE.MathUtils.clamp(lookYawOffset.current - dx * 0.0042, -0.75, 0.75);
      lookPitchOffset.current = THREE.MathUtils.clamp(lookPitchOffset.current - dy * 0.0028, -0.28, 0.32);
    };

    const onPointerUp = () => {
      dragRef.current.active = false;
    };

    dom.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [gl]);

  // Wing focus transition
  useEffect(() => {
    if (wingFocusSeq === 0) return;
    const view = MOBILE_WING_VIEWS[activeWing];
    desiredPos.current.set(...view.pos);
    desiredTarget.current.set(...view.target);
    lookYawOffset.current = 0;
    lookPitchOffset.current = 0;
  }, [activeWing, wingFocusSeq]);

  // Exhibit focus transition (portrait-aware framing)
  useEffect(() => {
    const targetId = pendingFocusExhibitId ?? focusedExhibitId;
    if (!targetId) return;
    const exhibit = EXHIBITS.find((e) => e.id === targetId);
    if (!exhibit) return;

    const aspect = size.width / Math.max(size.height, 1);
    const portraitScale = aspect < 1 ? Math.min(1.52, 1.04 / Math.max(aspect, 0.56)) : 1.05;
    const [ex, ey, ez] = exhibit.spatial.position;
    const [ox, oy, oz] = exhibit.spatial.cameraOffset;
    const targetY = exhibit.id === 'jwst-telescope' ? ey : ey + 2.1;

    desiredPos.current.set(
      ex + ox * portraitScale,
      Math.max(2.15, ey + oy + 0.15),
      ez + oz * portraitScale
    );
    desiredTarget.current.set(ex, targetY, ez);
    lookYawOffset.current = 0;
    lookPitchOffset.current = 0;

    if (pendingFocusExhibitId) {
      if (pendingFocusOpenDrawer) setActiveExhibit(exhibit.id);
      clearPendingFocusExhibit();
    }
  }, [
    pendingFocusExhibitId,
    pendingFocusOpenDrawer,
    focusedExhibitId,
    size.width,
    size.height,
    setActiveExhibit,
    clearPendingFocusExhibit,
  ]);

  // Reset guided tour timer on start
  useEffect(() => {
    if (tourActive) {
      tourElapsedRef.current = 0;
      lastTourIdxRef.current = -1;
      lookYawOffset.current = 0;
      lookPitchOffset.current = 0;
    }
  }, [tourActive]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);

    // Smooth 60s guided tour across the dome on mobile
    if (tourActive) {
      const duration = 60;
      tourElapsedRef.current += dt;
      if (tourElapsedRef.current >= duration) {
        setTourActive(false);
      } else {
        const progress = tourElapsedRef.current / duration;
        const idx = Math.min(EXHIBITS.length - 1, Math.floor(progress * EXHIBITS.length));
        const ex = EXHIBITS[idx];
        if (lastTourIdxRef.current !== idx) {
          lastTourIdxRef.current = idx;
          useMuseumStore.setState({ focusedExhibitId: ex.id, activeWing: ex.wing });
        }
        const [x, y, z] = ex.spatial.position;
        const [ox, oy, oz] = ex.spatial.cameraOffset;
        desiredPos.current.set(x + ox * 1.38, Math.max(2.3, y + oy + 0.2), z + oz * 1.38);
        desiredTarget.current.set(x, ex.id === 'jwst-telescope' ? y : y + 2.1, z);
      }
    }

    const lambda = reducedMotion ? 24 : 5.2;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.current.x, lambda, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.current.y, lambda, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.current.z, lambda, dt);

    currentTarget.current.x = THREE.MathUtils.damp(currentTarget.current.x, desiredTarget.current.x, lambda, dt);
    currentTarget.current.y = THREE.MathUtils.damp(currentTarget.current.y, desiredTarget.current.y, lambda, dt);
    currentTarget.current.z = THREE.MathUtils.damp(currentTarget.current.z, desiredTarget.current.z, lambda, dt);

    // Apply gentle swipe look offset around camera-to-target vector (zero per-frame allocations)
    const offsetVec = tmpOffsetVec.current.copy(currentTarget.current).sub(camera.position);
    if (Math.abs(lookYawOffset.current) > 0.001 || Math.abs(lookPitchOffset.current) > 0.001) {
      offsetVec.applyAxisAngle(upAxis.current, lookYawOffset.current);
      offsetVec.y += lookPitchOffset.current * offsetVec.length() * 0.65;
    }

    camera.lookAt(
      camera.position.x + offsetVec.x,
      camera.position.y + offsetVec.y,
      camera.position.z + offsetVec.z
    );
  });

  return null;
}

/* ======================== MAIN MOBILE LITE 3D CANVAS ======================== */
export default function MobileMuseumCanvas() {
  const restoredCount = useMuseumStore((s) => s.restoredIds.length);
  const allRestored = restoredCount >= TOTAL_FUTURE_MEMORIES;

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mobile-3d-shell"
      style={{
        position: 'relative',
        width: '100%',
        height: 'calc(100dvh - 58px)',
        overflow: 'hidden',
        touchAction: 'none',
      }}
    >
      <Canvas
        shadows={false}
        dpr={[1, 1.25]}
        camera={{ fov: 60, near: 0.2, far: 150, position: [0, 4.6, 17.5] }}
        gl={{
          antialias: true,
          powerPreference: 'low-power',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: allRestored ? 1.18 : 1.08,
        }}
      >
        <color attach="background" args={[allRestored ? '#4d7cb0' : '#0b1326']} />
        <fog attach="fog" args={[allRestored ? '#7faed4' : '#0f1b33', 28, 86]} />

        {/* Ultra-cheap 3-light rig (0 shadows, 0 pointLights, 0 Environment baking) */}
        <ambientLight intensity={allRestored ? 0.72 : 0.56} color="#dce8ff" />
        <hemisphereLight
          args={[allRestored ? '#f0f8ff' : '#c6e0ff', '#4b3f33', allRestored ? 1.05 : 0.85]}
        />
        <directionalLight
          position={[12, 24, 10]}
          intensity={allRestored ? 1.85 : 1.55}
          color={allRestored ? '#fff9ee' : '#ffe6c4'}
        />

        <MobileRotundaLite allRestored={allRestored} />

        {EXHIBITS.map((exhibit) => (
          <MobileExhibitStation key={exhibit.id} exhibit={exhibit} />
        ))}

        <SpatialAudioRig />
        <MobileCameraRig />
      </Canvas>

      <NavigationHUD />
    </main>
  );
}
