import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EXHIBITS, Exhibit } from '../../data/exhibits';
import { useMuseumStore } from '../../store/useMuseumStore';

const MONOLITH_EXHIBITS = EXHIBITS.filter((e) => e.id !== 'jwst-telescope');

function computePortalTransform(ex: Exhibit): {
  position: [number, number, number];
  rotationY: number;
} {
  const [x, , z] = ex.spatial.position;
  const [ox, , oz] = ex.spatial.cameraOffset;
  // Float the curved cinematic memory portal gracefully behind the pedestal facing the viewer
  const dir = new THREE.Vector2(ox, oz).normalize();
  const bx = x - dir.x * 2.15;
  const bz = z - dir.y * 2.15;
  const rotationY = Math.atan2(dir.x, dir.y);
  return { position: [bx, 3.05, bz], rotationY };
}

/* ======================== MAGICAL CINEMATIC PORTAL ARTWORK SHADER ======================== */
const PORTAL_VERT = /* glsl */ `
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

const PORTAL_FRAG = /* glsl */ `
  precision mediump float;
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uRestored;
  uniform vec3 uAccent;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    vec3 img = tex.rgb;

    // Subtle cinematic optical sheen sweeping slowly across the glass
    float sweep = exp(-pow((vUv.x + vUv.y * 0.35 - fract(uTime * 0.085) * 2.2 + 0.5) * 4.5, 2.0));
    img += vec3(1.0, 0.96, 0.88) * sweep * 0.14;

    // Ethereal fading memory mist for un-restored 2046 memories
    float n = noise(vUv * 6.0 + vec2(uTime * 0.18, -uTime * 0.12));
    float luma = dot(img, vec3(0.299, 0.587, 0.114));
    vec3 ghostImg = mix(vec3(luma) * vec3(0.62, 0.86, 1.0), img, 0.42);
    ghostImg += uAccent * (0.14 + 0.18 * n);
    img = mix(ghostImg, img * 1.08, uRestored);

    // Soft glowing cinema edge frame + delicate vignette
    vec2 edge = min(vUv, 1.0 - vUv);
    float borderDist = min(edge.x * 1.75, edge.y);
    float borderGlow = 1.0 - smoothstep(0.0, 0.065, borderDist);
    float cornerFade = smoothstep(0.0, 0.025, edge.x) * smoothstep(0.0, 0.025, edge.y);

    vec3 finalCol = img + uAccent * borderGlow * (0.55 + 0.25 * sin(uTime * 1.8));
    float alpha = mix(0.76, 0.98, uRestored) * cornerFade;

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

/* ======================== SOFT VOLUMETRIC BACKLIGHT AURA SHADER ======================== */
const AURA_FRAG = /* glsl */ `
  precision mediump float;
  uniform float uTime;
  uniform vec3 uAccent;
  uniform float uRestored;
  varying vec2 vUv;

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float d = length(centered * vec2(0.88, 1.15));
    float glow = exp(-d * d * 2.4) * (1.0 - smoothstep(0.62, 1.0, d));
    float pulse = 0.86 + 0.14 * sin(uTime * 1.4 + centered.x * 2.0);
    vec3 col = mix(uAccent, vec3(1.0, 0.95, 0.84), 0.22);
    gl_FragColor = vec4(col, glow * pulse * mix(0.26, 0.44, uRestored));
  }
`;

const AURA_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Curved 16:9 cinema-arc mesh facing +Z (concave slightly toward viewer for enveloping cinematic presence).
 */
function createCurvedCinemaGeometry(): THREE.BufferGeometry {
  const width = 3.85;
  const height = 2.16;
  const segX = 32;
  const segY = 8;
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    // Gentle inward cinematic curve along X
    const normX = x / (width * 0.5);
    const zCurve = normX * normX * 0.34;
    pos.setZ(i, zCurve);
  }
  geo.computeVertexNormals();
  return geo;
}

function createCurvedTrimArc(yOffset: number): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const halfW = 2.0;
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const x = (t - 0.5) * 2 * halfW;
    const normX = x / halfW;
    const z = normX * normX * 0.35 + 0.02;
    pts.push(new THREE.Vector3(x, yOffset, z));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.026, 8, false);
}

function CinematicMemoryPortal({
  exhibit,
  restored,
  phase,
  cinemaGeo,
  topArcGeo,
  bottomArcGeo,
  onSelect,
}: {
  exhibit: Exhibit;
  restored: boolean;
  phase: number;
  cinemaGeo: THREE.BufferGeometry;
  topArcGeo: THREE.TubeGeometry;
  bottomArcGeo: THREE.TubeGeometry;
  onSelect: () => void;
}) {
  const texture = useTexture(exhibit.imagePath);
  const floatRef = useRef<THREE.Group>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
  }, [texture]);

  const { position, rotationY } = useMemo(() => computePortalTransform(exhibit), [exhibit]);
  const isFuture = exhibit.era === 'future';
  const accentHex = isFuture ? (restored ? '#67e8ed' : '#4a8ea8') : exhibit.spatial.accentHex;

  const portalUniforms = useMemo(
    () => ({
      uMap: { value: texture },
      uTime: { value: phase },
      uRestored: { value: restored ? 1.0 : 0.0 },
      uAccent: { value: new THREE.Color(accentHex) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [texture]
  );

  const auraUniforms = useMemo(
    () => ({
      uTime: { value: phase },
      uRestored: { value: restored ? 1.0 : 0.0 },
      uAccent: { value: new THREE.Color(accentHex) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    portalUniforms.uAccent.value.set(accentHex);
    auraUniforms.uAccent.value.set(accentHex);
  }, [accentHex, portalUniforms, auraUniforms]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const speed = reducedMotion ? 0.1 : 1.0;
    portalUniforms.uTime.value += dt * speed;
    auraUniforms.uTime.value += dt * speed;

    const target = restored ? 1.0 : 0.0;
    portalUniforms.uRestored.value = THREE.MathUtils.damp(
      portalUniforms.uRestored.value,
      target,
      2.2,
      dt
    );
    auraUniforms.uRestored.value = THREE.MathUtils.damp(
      auraUniforms.uRestored.value,
      target,
      2.2,
      dt
    );

    if (floatRef.current && !reducedMotion) {
      floatRef.current.position.y = Math.sin(clock.getElapsedTime() * 0.9 + phase) * 0.09;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Levitating Curved Cinematic Portal Group */}
      <group ref={floatRef}>
        {/* Soft Volumetric Radial Backlight Aura Behind Artwork */}
        <mesh position={[0, 0, -0.14]} raycast={() => null}>
          <planeGeometry args={[5.4, 3.3]} />
          <shaderMaterial
            vertexShader={AURA_VERT}
            fragmentShader={AURA_FRAG}
            uniforms={auraUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Curved Glass Backing Halo */}
        <mesh
          geometry={cinemaGeo}
          position={[0, 0, -0.055]}
          scale={[1.03, 1.045, 1]}
          raycast={() => null}
        >
          <meshStandardMaterial
            color="#0b1322"
            metalness={0.75}
            roughness={0.22}
            transparent
            opacity={0.78}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Curved HD Cinema Canvas with Magical Shader */}
        <mesh
          geometry={cinemaGeo}
          position={[0, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          onUpdate={(s) => s.layers.set(1)}
        >
          <shaderMaterial
            vertexShader={PORTAL_VERT}
            fragmentShader={PORTAL_FRAG}
            uniforms={portalUniforms}
            transparent
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Sculpted Floating Top & Bottom Curved Luminous Brass/Cyan Arcs */}
        <mesh geometry={topArcGeo} raycast={() => null}>
          <meshStandardMaterial
            color={accentHex}
            emissive={accentHex}
            emissiveIntensity={restored ? 1.25 : 0.5}
            metalness={0.9}
            roughness={0.18}
          />
        </mesh>
        <mesh geometry={bottomArcGeo} raycast={() => null}>
          <meshStandardMaterial
            color={accentHex}
            emissive={accentHex}
            emissiveIntensity={restored ? 1.1 : 0.45}
            metalness={0.9}
            roughness={0.18}
          />
        </mesh>

        {/* Floating Minimal Side Light Brackets */}
        {[-1.98, 1.98].map((sideX) => (
          <mesh key={sideX} position={[sideX, 0, 0.36]} raycast={() => null}>
            <cylinderGeometry args={[0.022, 0.022, 1.75, 10]} />
            <meshStandardMaterial
              color={accentHex}
              emissive={accentHex}
              emissiveIntensity={0.85}
              metalness={0.92}
              roughness={0.18}
            />
          </mesh>
        ))}
      </group>

      {/* Subtle Ground Holographic Projection Ring directly underneath */}
      <mesh position={[0, -3.02, 0.12]} rotation={[-Math.PI / 2, 0, 0]} raycast={NOOP_RAYCAST}>
        <ringGeometry args={[0.45, 0.62, 32]} />
        <meshStandardMaterial
          color={accentHex}
          emissive={accentHex}
          emissiveIntensity={0.85}
          transparent
          opacity={0.55}
        />
      </mesh>
    </group>
  );
}

const NOOP_RAYCAST = () => null;

/**
 * Multi-layered drifting golden & cyan light motes rising through the grand rotunda sunbeams.
 */
function AtmosphericLightMotes() {
  const goldRef = useRef<THREE.Points>(null);
  const cyanRef = useRef<THREE.Points>(null);
  const reducedMotion = useMuseumStore((s) => s.reducedMotion);

  const { goldGeo, cyanGeo } = useMemo(() => {
    const makeCloud = (count: number, minR: number, maxR: number, maxH: number) => {
      const arr = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const r = minR + Math.sqrt(Math.random()) * (maxR - minR);
        const theta = Math.random() * Math.PI * 2;
        arr[i * 3] = Math.cos(theta) * r;
        arr[i * 3 + 1] = 0.6 + Math.random() * maxH;
        arr[i * 3 + 2] = Math.sin(theta) * r;
      }
      const buffer = new THREE.BufferGeometry();
      buffer.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      return buffer;
    };
    return {
      goldGeo: makeCloud(480, 0.5, 15.5, 17.5),
      cyanGeo: makeCloud(420, 10.5, 29.0, 12.0),
    };
  }, []);

  useEffect(() => {
    return () => {
      goldGeo.dispose();
      cyanGeo.dispose();
    };
  }, [goldGeo, cyanGeo]);

  useFrame(({ clock }, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();
    if (goldRef.current) {
      goldRef.current.rotation.y += dt * 0.022;
      goldRef.current.position.y = Math.sin(t * 0.3) * 0.35;
    }
    if (cyanRef.current) {
      cyanRef.current.rotation.y -= dt * 0.016;
      cyanRef.current.position.y = Math.cos(t * 0.25) * 0.3;
    }
  });

  return (
    <group name="atmospheric-light-motes">
      <points ref={goldRef} geometry={goldGeo} raycast={NOOP_RAYCAST}>
        <pointsMaterial
          color="#ffe3a3"
          size={0.11}
          transparent
          opacity={0.62}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      <points ref={cyanRef} geometry={cyanGeo} raycast={NOOP_RAYCAST}>
        <pointsMaterial
          color="#67e8ed"
          size={0.1}
          transparent
          opacity={0.54}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

export function GalleryMonoliths() {
  const restoredIds = useMuseumStore((s) => s.restoredIds);
  const requestFocusExhibit = useMuseumStore((s) => s.requestFocusExhibit);

  // Share curved cinema geometries across all 11 portals for minimal GPU memory
  const { cinemaGeo, topArcGeo, bottomArcGeo } = useMemo(
    () => ({
      cinemaGeo: createCurvedCinemaGeometry(),
      topArcGeo: createCurvedTrimArc(1.16),
      bottomArcGeo: createCurvedTrimArc(-1.16),
    }),
    []
  );

  useEffect(() => {
    return () => {
      cinemaGeo.dispose();
      topArcGeo.dispose();
      bottomArcGeo.dispose();
    };
  }, [cinemaGeo, topArcGeo, bottomArcGeo]);

  return (
    <group name="gallery-cinematic-portals">
      <AtmosphericLightMotes />
      {MONOLITH_EXHIBITS.map((ex, idx) => {
        const isRestored = ex.era === 'past' || restoredIds.includes(ex.id);
        return (
          <Suspense key={ex.id} fallback={null}>
            <CinematicMemoryPortal
              exhibit={ex}
              restored={isRestored}
              phase={idx * 1.15}
              cinemaGeo={cinemaGeo}
              topArcGeo={topArcGeo}
              bottomArcGeo={bottomArcGeo}
              onSelect={() => requestFocusExhibit(ex.id)}
            />
          </Suspense>
        );
      })}
    </group>
  );
}
