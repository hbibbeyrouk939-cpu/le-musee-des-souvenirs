import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import CustomShaderMaterial from 'three-custom-shader-material';
import type CustomShaderMaterialVanilla from 'three-custom-shader-material/vanilla';

export interface MemoryDissolveMaterialProps {
  color: string;
  restored: boolean;
  reducedMotion?: boolean;
  metalness?: number;
  roughness?: number;
  edgeColorA?: string;
  edgeColorB?: string;
}

const VERTEX_SHADER = /* glsl */ `
  precision mediump float;

  uniform float uDissolve;
  uniform float uTime;

  varying vec3 vLocalPos;

  // Compact 3D Simplex Noise (Ashima Arts, MIT)
  vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 1.0 / 7.0;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  void main() {
    vLocalPos = position;
    float erosion = 1.0 - smoothstep(0.35, 0.98, uDissolve);
    float n = snoise(position * 2.1 + vec3(0.0, uTime * 0.45, 0.0));
    vec3 displaced = position + normal * (n * 0.085 * erosion) + vec3(0.0, erosion * 0.06 * sin(uTime + position.x * 3.0), 0.0);
    csm_Position = displaced;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;

  uniform float uDissolve;
  uniform float uTime;
  uniform vec3 uEdgeColorA;
  uniform vec3 uEdgeColorB;
  uniform vec3 uGhostTint;

  varying vec3 vLocalPos;

  vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 1.0 / 7.0;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  void main() {
    if (uDissolve < 0.995) {
      float n = snoise(vLocalPos * 2.8 + vec3(0.0, uTime * 0.28, 0.0)) * 0.5 + 0.5;
      // Bottom-to-top restoration wave blended with 3D Simplex noise
      float heightFactor = clamp((vLocalPos.y + 1.1) * 0.45, 0.0, 1.0);
      float field = mix(n, heightFactor, 0.48);
      float threshold = uDissolve;

      if (field > threshold) {
        discard;
      }

      // Glowing cyan-gold welding edge during 0.38 -> 1.0 restoration
      float edgeBand = smoothstep(threshold - 0.14, threshold, field);
      float ghostMix = 1.0 - smoothstep(0.38, 0.92, uDissolve);
      vec3 edgeGlow = mix(uEdgeColorA, uEdgeColorB, edgeBand);

      csm_DiffuseColor.rgb = mix(csm_DiffuseColor.rgb, uGhostTint, ghostMix * 0.65);
      csm_Emissive = edgeGlow * (edgeBand * 2.4 + ghostMix * 0.35);
    }
  }
`;

export function MemoryDissolveMaterial({
  color,
  restored,
  reducedMotion = false,
  metalness = 0.72,
  roughness = 0.24,
  edgeColorA = '#5ce1e6',
  edgeColorB = '#f4c95d',
}: MemoryDissolveMaterialProps) {
  const matRef = useRef<CustomShaderMaterialVanilla<typeof THREE.MeshStandardMaterial>>(null);

  const uniforms = useMemo(
    () => ({
      uDissolve: { value: restored ? 1.0 : 0.38 },
      uTime: { value: 0 },
      uEdgeColorA: { value: new THREE.Color(edgeColorA) },
      uEdgeColorB: { value: new THREE.Color(edgeColorB) },
      uGhostTint: { value: new THREE.Color('#6a879e') },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Sync edge colors if props change
  useEffect(() => {
    uniforms.uEdgeColorA.value.set(edgeColorA);
    uniforms.uEdgeColorB.value.set(edgeColorB);
  }, [edgeColorA, edgeColorB, uniforms]);

  // Dispose custom shader material cleanly on unmount
  useEffect(() => {
    const mat = matRef.current;
    return () => {
      mat?.dispose();
    };
  }, []);

  // Pure GPU uniform update — zero React setState inside useFrame
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    uniforms.uTime.value += dt * (reducedMotion ? 0.15 : 1.0);
    const target = restored ? 1.0 : 0.38;
    if (reducedMotion) {
      uniforms.uDissolve.value = target;
    } else {
      uniforms.uDissolve.value = THREE.MathUtils.damp(uniforms.uDissolve.value, target, 2.2, dt);
    }
  });

  return (
    <CustomShaderMaterial
      ref={matRef}
      baseMaterial={THREE.MeshStandardMaterial}
      vertexShader={VERTEX_SHADER}
      fragmentShader={FRAGMENT_SHADER}
      uniforms={uniforms}
      color={color}
      metalness={metalness}
      roughness={roughness}
      side={THREE.DoubleSide}
    />
  );
}
