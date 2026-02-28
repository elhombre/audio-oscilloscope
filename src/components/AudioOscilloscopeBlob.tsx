import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

type Props = {
  audioLevelRef: React.MutableRefObject<number>;
  isActive: boolean;
};

const SIMPLEX_NOISE = `
vec3 mod289(vec3 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec4 mod289(vec4 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec4 permute(vec4 x) {
  return mod289(((x * 34.0) + 10.0) * x);
}

vec4 taylorInvSqrt(vec4 r) {
  return 1.79284291400159 - 0.85373472095314 * r;
}

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));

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
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

export default function AudioOscilloscopeBlob({ audioLevelRef, isActive }: Props) {
  const groupRef = useRef<THREE.Group>(null);
  const visualTimeRef = useRef(0);
  const rotationYRef = useRef(0);
  const smoothLevelRef = useRef(0);

  const coreMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        audioLevel: { value: 0 }
      },
      vertexShader: `
        uniform float time;
        uniform float audioLevel;

        varying vec3 vNormal;

        ${SIMPLEX_NOISE}

        void main() {
          float slowTime = time * 0.32;
          float n = snoise(normal * 2.2 + vec3(slowTime));
          float pulse = 0.06 + audioLevel * 0.22;

          vec3 transformed = position;
          transformed *= 1.0 + n * 0.09 + pulse;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
          vNormal = normalize(normalMatrix * normal);
        }
      `,
      fragmentShader: `
        uniform float audioLevel;
        varying vec3 vNormal;

        void main() {
          float fresnel = pow(0.75 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.15);
          vec3 baseColor = mix(vec3(0.43, 1.0, 0.72), vec3(0.75, 1.0, 0.88), audioLevel);
          vec3 color = baseColor * fresnel * (0.86 + audioLevel * 2.0);
          gl_FragColor = vec4(color, 0.5);
        }
      `,
      wireframe: true,
      transparent: true
    });
  }, []);

  const auraMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        audioLevel: { value: 0 }
      },
      vertexShader: `
        uniform float time;
        uniform float audioLevel;

        varying vec3 vNormal;

        ${SIMPLEX_NOISE}

        void main() {
          float haloTime = time * 0.24;
          float irregularA = snoise(position * 0.95 + vec3(haloTime));
          float irregularB = snoise(normal * 1.7 - vec3(haloTime * 0.7));
          float irregular = irregularA * 0.08 + irregularB * 0.05;

          vec3 transformed = position;
          transformed *= 1.1 + irregular + audioLevel * 0.19;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
          vNormal = normalize(normalMatrix * normal);
        }
      `,
      fragmentShader: `
        uniform float audioLevel;
        varying vec3 vNormal;

        void main() {
          float edge = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.45);
          vec3 color = mix(vec3(0.20, 0.95, 0.62), vec3(0.78, 1.0, 0.90), audioLevel);
          gl_FragColor = vec4(color * edge, 0.24 + audioLevel * 0.28);
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false
    });
  }, []);

  useEffect(() => {
    return () => {
      coreMaterial.dispose();
      auraMaterial.dispose();
    };
  }, [auraMaterial, coreMaterial]);

  useFrame((_, delta) => {
    const baseMotion = isActive ? 0.7 : 0.08;
    const baseRotation = isActive ? 0.13 : 0.015;
    const inputLevel = isActive ? audioLevelRef.current : 0;
    const levelLerp = isActive ? 0.1 : 0.04;

    smoothLevelRef.current = THREE.MathUtils.lerp(smoothLevelRef.current, inputLevel, levelLerp);

    visualTimeRef.current += delta * (baseMotion + smoothLevelRef.current * 0.75);
    rotationYRef.current += delta * (baseRotation + smoothLevelRef.current * 0.5);

    coreMaterial.uniforms.time.value = visualTimeRef.current;
    coreMaterial.uniforms.audioLevel.value = THREE.MathUtils.lerp(
      coreMaterial.uniforms.audioLevel.value,
      smoothLevelRef.current,
      0.1
    );

    auraMaterial.uniforms.time.value = visualTimeRef.current;
    auraMaterial.uniforms.audioLevel.value = THREE.MathUtils.lerp(
      auraMaterial.uniforms.audioLevel.value,
      smoothLevelRef.current,
      0.08
    );

    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, rotationYRef.current, 0.08);

      const idleAmplitude = isActive ? 0.08 : 0.014;
      const targetX = Math.sin(visualTimeRef.current * 0.42) * idleAmplitude * (0.4 + smoothLevelRef.current);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, 0.06);

      const targetScale = 1 + smoothLevelRef.current * 0.08;
      const nextScale = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 0.08);
      groupRef.current.scale.setScalar(nextScale);
    }
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <icosahedronGeometry args={[2.05, 3]} />
        <primitive object={coreMaterial} attach="material" />
      </mesh>

      <mesh scale={1.24}>
        <sphereGeometry args={[2.05, 72, 72]} />
        <primitive object={auraMaterial} attach="material" />
      </mesh>
    </group>
  );
}
