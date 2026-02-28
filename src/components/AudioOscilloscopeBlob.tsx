import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

type Props = {
  audioLevelRef: React.MutableRefObject<number>;
  timeDataRef: React.MutableRefObject<Uint8Array>;
};

export default function AudioOscilloscopeBlob({ audioLevelRef, timeDataRef }: Props) {
  const groupRef = useRef<THREE.Group>(null);

  const coreMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        audioLevel: { value: 0 },
        chunkLevel: { value: 0 }
      },
      vertexShader: `
        uniform float time;
        uniform float audioLevel;
        uniform float chunkLevel;

        varying vec3 vNormal;

        void main() {
          float pulse = sin(time * 2.0) * 0.2 + audioLevel * 0.4 + chunkLevel * 0.2;
          vec3 pos = position;

          float noise =
            sin(pos.x * 3.0 + time * 2.0) *
            sin(pos.y * 3.0 + time * 2.0) *
            sin(pos.z * 3.0 + time * 2.0);

          pos += normal * noise * (0.3 + audioLevel * 0.7);
          pos *= 1.0 + pulse;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          vNormal = normal;
        }
      `,
      fragmentShader: `
        uniform float audioLevel;
        varying vec3 vNormal;

        void main() {
          float intensity = pow(0.7 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
          vec3 baseColor = mix(vec3(0.26, 0.85, 1.0), vec3(1.0, 0.42, 0.7), audioLevel);
          vec3 glow = baseColor * intensity * (0.85 + audioLevel * 2.5);
          gl_FragColor = vec4(glow, 1.0);
        }
      `,
      wireframe: true,
      transparent: true
    });
  }, []);

  const auraMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        audioLevel: { value: 0 }
      },
      vertexShader: `
        varying vec3 vNormal;

        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float audioLevel;
        varying vec3 vNormal;

        void main() {
          float intensity = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.8);
          vec3 color = mix(vec3(0.11, 0.46, 1.0), vec3(1.0, 0.35, 0.74), audioLevel);
          gl_FragColor = vec4(color * intensity, 0.42 + audioLevel * 0.33);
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

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    const targetAudioLevel = audioLevelRef.current;

    const chunks = timeDataRef.current;
    let chunkLevel = 0;

    if (chunks.length > 0) {
      const sampleCount = Math.min(72, chunks.length);

      for (let i = 0; i < sampleCount; i += 1) {
        const index = (i * 9) % chunks.length;
        chunkLevel += Math.abs(chunks[index] - 128) / 128;
      }

      chunkLevel /= sampleCount;
    }

    const uniforms = coreMaterial.uniforms;
    uniforms.time.value = elapsed;
    uniforms.audioLevel.value = THREE.MathUtils.lerp(uniforms.audioLevel.value, targetAudioLevel, 0.12);
    uniforms.chunkLevel.value = THREE.MathUtils.lerp(uniforms.chunkLevel.value, chunkLevel, 0.12);

    auraMaterial.uniforms.audioLevel.value = THREE.MathUtils.lerp(
      auraMaterial.uniforms.audioLevel.value,
      targetAudioLevel,
      0.1
    );

    if (groupRef.current) {
      groupRef.current.rotation.y = elapsed * (0.18 + targetAudioLevel * 0.5);
      groupRef.current.rotation.x = Math.sin(elapsed * 0.7) * 0.2;

      const scale = 1 + targetAudioLevel * 0.15 + chunkLevel * 0.08;
      groupRef.current.scale.setScalar(scale);
    }
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <icosahedronGeometry args={[1.85, 28]} />
        <primitive object={coreMaterial} attach="material" />
      </mesh>

      <mesh scale={1.2}>
        <icosahedronGeometry args={[1.85, 22]} />
        <primitive object={auraMaterial} attach="material" />
      </mesh>
    </group>
  );
}
