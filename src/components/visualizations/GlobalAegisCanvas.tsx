import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Float, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '../../contexts/ThemeContext';
import { useAegis } from '../../contexts/AegisContext';
import {
  createConduitTubeGeometry,
  createFresnelGlassMaterial,
  createRoundedBoxGeometry,
  createSculptedShieldShape,
  createShieldRimTubeGeometry,
  createSilkWaveMaterial,
  createSoftGlowTexture,
  createStudioDomeTexture,
} from './aegisThreeMaterials';

const _tmpScale = new THREE.Vector3();

function dampAlpha(speed: number, delta: number): number {
  return 1 - Math.exp(-speed * Math.min(delta, 0.05));
}

export type ActiveSceneMode =
  | 'landing'
  | 'dashboard'
  | 'guard'
  | 'airlock'
  | 'capsules'
  | 'relay'
  | 'ledger'
  | 'settings';

function createSculptedShieldGeometry(scale = 1, depth = 0.16): THREE.ExtrudeGeometry {
  const shape = createSculptedShieldShape(scale);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: depth * scale,
    bevelEnabled: true,
    bevelSegments: 10,
    steps: 2,
    bevelSize: 0.07 * scale,
    bevelThickness: 0.085 * scale,
  });
  geom.center();
  return geom;
}

/**
 * Projects a DOM anchor element's viewport center into Three.js world space at z=0.
 */
function projectAnchorToWorld(
  anchorId: string,
  camera: THREE.PerspectiveCamera
): { visible: boolean; x: number; y: number } {
  if (typeof document === 'undefined') return { visible: false, x: 0, y: 0 };
  const el = document.getElementById(anchorId);
  if (!el) return { visible: false, x: 0, y: 0 };

  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return { visible: false, x: 0, y: 0 };
  if (rect.bottom < -720 || rect.top > window.innerHeight + 720) {
    return { visible: false, x: 0, y: 0 };
  }

  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const ndcX = (cx / window.innerWidth) * 2 - 1;
  const ndcY = -((cy / window.innerHeight) * 2 - 1);

  const dist = camera.position.z;
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const halfH = Math.tan(vFov * 0.5) * dist;
  const halfW = halfH * camera.aspect;

  return {
    visible: true,
    x: ndcX * halfW,
    y: ndcY * halfH,
  };
}

/**
 * Undulating iridescent GLSL aurora silk ribbons sweeping across the background horizon.
 */
const FlowingSilkWaves: React.FC<{
  primaryHex: string;
  secondaryHex: string;
  warmHex: string;
  motionScale: number;
  isDark: boolean;
}> = ({ primaryHex, secondaryHex, warmHex, motionScale, isDark }) => {
  const geom1 = useMemo(() => new THREE.PlaneGeometry(26, 4.2, 96, 22), []);
  const geom2 = useMemo(() => new THREE.PlaneGeometry(26, 3.6, 96, 22), []);
  const mat1 = useMemo(
    () => createSilkWaveMaterial(primaryHex, secondaryHex, '#E0F2FE', isDark ? 0.34 : 0.42),
    [primaryHex, secondaryHex, isDark]
  );
  const mat2 = useMemo(
    () => createSilkWaveMaterial(secondaryHex, warmHex, '#DDD6FE', isDark ? 0.26 : 0.32),
    [secondaryHex, warmHex, isDark]
  );

  useEffect(() => {
    return () => {
      geom1.dispose();
      geom2.dispose();
      mat1.dispose();
      mat2.dispose();
    };
  }, [geom1, geom2, mat1, mat2]);

  useFrame((state) => {
    const t = state.clock.elapsedTime * (motionScale > 0 ? 0.62 : 0);
    mat1.uniforms.uTime.value = t;
    mat2.uniforms.uTime.value = t;

    const animatePlane = (geom: THREE.PlaneGeometry, phase: number, amp: number) => {
      const pos = geom.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z =
          Math.sin(x * 0.38 + t + phase) * amp +
          Math.cos(y * 1.05 + x * 0.22 - t * 0.7) * (amp * 0.42);
        pos.setZ(i, z);
      }
      pos.needsUpdate = true;
    };

    animatePlane(geom1, 0, 0.58);
    animatePlane(geom2, 1.9, 0.5);
  });

  return (
    <group position={[0, -2.35, -3.1]}>
      <mesh geometry={geom1} material={mat1} rotation={[-0.78, 0.08, -0.06]} />
      <mesh
        geometry={geom2}
        material={mat2}
        position={[0.6, -0.35, -0.5]}
        rotation={[-0.68, -0.06, 0.08]}
      />
    </group>
  );
};

/**
 * Optical starlight & bokeh particle motes using a soft radial Gaussian texture (no square pixels!).
 */
const AmbientParticleField: React.FC<{
  primaryHex: string;
  secondaryHex: string;
  warmHex: string;
  motionScale: number;
  glowTex: THREE.CanvasTexture;
}> = ({ primaryHex, secondaryHex, warmHex, motionScale, glowTex }) => {
  const count = 180;
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c1 = new THREE.Color(primaryHex);
    const c2 = new THREE.Color(secondaryHex);
    const c3 = new THREE.Color(warmHex);

    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 4.2 + (i % 7) * 0.46;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.72;
      pos[i * 3 + 2] = r * Math.cos(phi) - 1.4;

      const c = i % 5 === 0 ? c3 : i % 2 === 0 ? c1 : c2;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, [count, primaryHex, secondaryHex, warmHex]);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  }, [positions, colors]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    if (pointsRef.current && motionScale > 0) {
      pointsRef.current.rotation.y += Math.min(delta, 0.05) * 0.038 * motionScale;
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={0.14}
        map={glowTex}
        vertexColors
        transparent
        opacity={0.75}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

/**
 * Hero Centerpiece: Stepped mirror-chrome pedestal, additive optical floor glow, sculpted beveled
 * crystal shield with Fresnel glass shader + champagne gold bezel contour, royal sapphire inner shield,
 * 24K glossy golden padlock medallion, and dual orbiting halo rings with star-flare beads.
 */
const HeroPedestalShield: React.FC<{
  shieldPulseTimestamp: number;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  motionScale: number;
  wireframe: boolean;
  glowTex: THREE.CanvasTexture;
  standalonePosition?: [number, number, number];
  anchorId?: string;
}> = ({
  shieldPulseTimestamp,
  mouseRef,
  motionScale,
  wireframe,
  glowTex,
  standalonePosition,
  anchorId,
}) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Group>(null);
  const ring2Ref = useRef<THREE.Group>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const pulseAgeRef = useRef<number>(99);

  const outerShieldGeom = useMemo(() => createSculptedShieldGeometry(1.22, 0.14), []);
  const rimTubeGeom = useMemo(() => createShieldRimTubeGeometry(1.24, 0.036, 16), []);
  const innerShieldGeom = useMemo(() => createSculptedShieldGeometry(0.79, 0.2), []);
  const innerRimGeom = useMemo(() => createShieldRimTubeGeometry(0.81, 0.022, 12), []);
  const fresnelMat = useMemo(
    () =>
      createFresnelGlassMaterial({
        rimColor: '#93C5FD',
        coreColor: '#3B82F6',
        opacity: 0.72,
        power: 2.0,
      }),
    []
  );

  useEffect(() => {
    return () => {
      outerShieldGeom.dispose();
      rimTubeGeom.dispose();
      innerShieldGeom.dispose();
      innerRimGeom.dispose();
      fresnelMat.dispose();
    };
  }, [outerShieldGeom, rimTubeGeom, innerShieldGeom, innerRimGeom, fresnelMat]);

  useEffect(() => {
    if (shieldPulseTimestamp > 0) pulseAgeRef.current = 0;
  }, [shieldPulseTimestamp]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const alpha = dampAlpha(3.2, delta);
    pulseAgeRef.current += dt;
    fresnelMat.uniforms.uTime.value = t;

    if (!groupRef.current) return;

    if (anchorId) {
      const proj = projectAnchorToWorld(anchorId, camera as THREE.PerspectiveCamera);
      groupRef.current.visible = proj.visible;
      if (!proj.visible) return;
      groupRef.current.position.x = proj.x + mouseRef.current.x * 0.16;
      groupRef.current.position.y = proj.y + 0.12 + mouseRef.current.y * 0.12;
    } else if (standalonePosition) {
      groupRef.current.visible = true;
      groupRef.current.position.set(
        standalonePosition[0] + mouseRef.current.x * 0.16,
        standalonePosition[1] + mouseRef.current.y * 0.12,
        standalonePosition[2]
      );
    }

    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      Math.sin(t * 0.45) * 0.2 * motionScale + mouseRef.current.x * 0.3,
      alpha
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      mouseRef.current.y * -0.15,
      alpha
    );

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += dt * 0.36 * motionScale;
      ring1Ref.current.rotation.x = 0.72 + Math.sin(t * 0.4) * 0.12;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= dt * 0.44 * motionScale;
      ring2Ref.current.rotation.y = -0.68 + Math.cos(t * 0.35) * 0.12;
    }

    if (pulseRingRef.current) {
      const p = pulseAgeRef.current;
      if (p < 1.5) {
        const s = 1 + p * 2.6;
        pulseRingRef.current.scale.set(s, s, s);
        const mat = pulseRingRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, (1 - p / 1.5) * 0.85);
      } else {
        pulseRingRef.current.scale.set(0.01, 0.01, 0.01);
        (pulseRingRef.current.material as THREE.MeshBasicMaterial).opacity = 0;
      }
    }
  });

  return (
    <group ref={groupRef} scale={0.94}>
      {/* Soft optical bloom aura behind hero shield */}
      <sprite scale={[5.0, 5.0, 1]} position={[0, 0.1, -0.9]}>
        <spriteMaterial
          map={glowTex}
          color="#60A5FA"
          transparent
          opacity={0.44}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      <Float
        speed={motionScale > 0 ? 1.4 : 0}
        rotationIntensity={0.07 * motionScale}
        floatIntensity={0.18 * motionScale}
      >
        {/* Outer Crystal Glass Shield */}
        <mesh geometry={outerShieldGeom}>
          <meshPhysicalMaterial
            color="#EFF6FF"
            transparent
            opacity={wireframe ? 0.72 : 0.34}
            roughness={0.04}
            metalness={0.15}
            clearcoat={1}
            clearcoatRoughness={0.02}
            iridescence={1}
            iridescenceIOR={1.38}
            emissive="#60A5FA"
            emissiveIntensity={0.22}
            wireframe={wireframe}
          />
        </mesh>

        {/* Custom Fresnel Rim Glass Glow Shell */}
        {!wireframe && <mesh geometry={outerShieldGeom} scale={1.008} material={fresnelMat} />}

        {/* Delicate Geometric Hologram Lattice inside Crystal */}
        <mesh geometry={outerShieldGeom} scale={0.985}>
          <meshBasicMaterial color="#E0F2FE" wireframe transparent opacity={0.16} />
        </mesh>

        {/* Sculpted 24K Champagne Gold Outer Rim Bezel */}
        <mesh geometry={rimTubeGeom} position={[0, 0, 0.04]}>
          <meshStandardMaterial
            color="#FDE68A"
            metalness={0.96}
            roughness={0.1}
            emissive="#F59E0B"
            emissiveIntensity={0.22}
          />
        </mesh>

        {/* Inner Deep Royal Sapphire Cobalt Shield */}
        <mesh geometry={innerShieldGeom} position={[0, 0.03, 0.16]}>
          <meshPhysicalMaterial
            color="#1E3A8A"
            metalness={0.72}
            roughness={0.14}
            clearcoat={1}
            clearcoatRoughness={0.04}
            emissive="#1D4ED8"
            emissiveIntensity={0.24}
            wireframe={wireframe}
          />
        </mesh>
        <mesh geometry={innerRimGeom} position={[0, 0.03, 0.24]}>
          <meshStandardMaterial
            color="#93C5FD"
            metalness={0.92}
            roughness={0.1}
            emissive="#38BDF8"
            emissiveIntensity={0.55}
          />
        </mesh>

        {/* Mirror-Finish Golden Coin Medallion + Dark Padlock */}
        <group position={[0, 0.06, 0.36]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.37, 0.39, 0.085, 56]} />
            <meshStandardMaterial
              color="#F59E0B"
              metalness={0.96}
              roughness={0.08}
              emissive="#B45309"
              emissiveIntensity={0.18}
              wireframe={wireframe}
            />
          </mesh>
          <mesh rotation={[0, 0, 0]} position={[0, 0, 0.042]}>
            <torusGeometry args={[0.35, 0.018, 12, 48]} />
            <meshStandardMaterial color="#FEF3C7" metalness={0.98} roughness={0.06} />
          </mesh>
          <mesh position={[0, 0.06, 0.058]}>
            <torusGeometry args={[0.072, 0.022, 12, 24, Math.PI]} />
            <meshStandardMaterial color="#1E1B4B" metalness={0.75} roughness={0.22} />
          </mesh>
          <mesh position={[0, -0.042, 0.058]}>
            <boxGeometry args={[0.175, 0.145, 0.05]} />
            <meshStandardMaterial color="#1E1B4B" metalness={0.75} roughness={0.22} />
          </mesh>
        </group>
      </Float>

      {/* Stepped Mirror-Chrome Pedestal + Volumetric Uplight Glow */}
      <group position={[0, -1.78, 0]}>
        <mesh>
          <cylinderGeometry args={[1.08, 1.24, 0.15, 64]} />
          <meshStandardMaterial
            color="#F1F5F9"
            metalness={0.95}
            roughness={0.09}
            emissive="#93C5FD"
            emissiveIntensity={0.14}
            wireframe={wireframe}
          />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.84, 0.94, 0.1, 64]} />
          <meshStandardMaterial
            color="#DBEAFE"
            metalness={0.92}
            roughness={0.1}
            emissive="#38BDF8"
            emissiveIntensity={0.55}
            wireframe={wireframe}
          />
        </mesh>
        {/* Floor Optical Halo Disc */}
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.0, 4.0]} />
          <meshBasicMaterial
            map={glowTex}
            color="#38BDF8"
            transparent
            opacity={0.55}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {[1.4, 1.78].map((rad, idx) => (
          <mesh key={rad} position={[0, -0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[rad - 0.032, rad, 72]} />
            <meshBasicMaterial
              color={idx === 0 ? '#38BDF8' : '#A78BFA'}
              transparent
              opacity={0.72 - idx * 0.22}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      {/* Tilted Orbiting Gold & Cyan Halo Rings with Optical Star-Flare Beads */}
      <group ref={ring1Ref}>
        <mesh>
          <torusGeometry args={[1.92, 0.022, 16, 96]} />
          <meshStandardMaterial
            color="#FDE047"
            emissive="#F59E0B"
            emissiveIntensity={0.72}
            metalness={0.9}
            roughness={0.1}
          />
        </mesh>
        <group position={[1.92, 0, 0]}>
          <mesh>
            <sphereGeometry args={[0.068, 16, 16]} />
            <meshBasicMaterial color="#FEF08A" />
          </mesh>
          <sprite scale={[0.55, 0.55, 1]}>
            <spriteMaterial
              map={glowTex}
              color="#FBBF24"
              transparent
              opacity={0.85}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        </group>
      </group>

      <group ref={ring2Ref}>
        <mesh>
          <torusGeometry args={[1.74, 0.025, 16, 90, Math.PI * 1.52]} />
          <meshStandardMaterial
            color="#7DD3FC"
            emissive="#2563EB"
            emissiveIntensity={0.95}
            metalness={0.85}
            roughness={0.12}
          />
        </mesh>
        <group position={[-1.74, 0, 0]}>
          <mesh>
            <sphereGeometry args={[0.068, 16, 16]} />
            <meshBasicMaterial color="#BAE6FD" />
          </mesh>
          <sprite scale={[0.55, 0.55, 1]}>
            <spriteMaterial
              map={glowTex}
              color="#38BDF8"
              transparent
              opacity={0.9}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        </group>
      </group>

      <mesh ref={pulseRingRef}>
        <ringGeometry args={[0.92, 1.05, 56]} />
        <meshBasicMaterial color="#60A5FA" side={THREE.DoubleSide} transparent opacity={0} />
      </mesh>
    </group>
  );
};

/**
 * Section 02 Digital Threat Rings: Sized cleanly so all 3 mirror-gloss Cobalt, 24K Gold & Violet rings
 * float majestically above the cards without colliding with the top navbar.
 */
const ThreatIntertwinedRings: React.FC<{
  anchorId: string;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  motionScale: number;
  wireframe: boolean;
  glowTex: THREE.CanvasTexture;
}> = ({ anchorId, mouseRef, motionScale, wireframe, glowTex }) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    if (!groupRef.current) return;
    const proj = projectAnchorToWorld(anchorId, camera as THREE.PerspectiveCamera);
    groupRef.current.visible = proj.visible;
    if (!proj.visible) return;

    groupRef.current.position.x = proj.x + mouseRef.current.x * 0.14;
    groupRef.current.position.y = proj.y - 0.04 + mouseRef.current.y * 0.1;

    if (spinRef.current && motionScale > 0) {
      spinRef.current.rotation.y += dt * 0.28 * motionScale;
      spinRef.current.rotation.z = Math.sin(t * 0.35) * 0.16;
    }
  });

  return (
    <group ref={groupRef} scale={0.78}>
      <sprite scale={[3.8, 3.8, 1]} position={[0, 0, -0.8]}>
        <spriteMaterial
          map={glowTex}
          color="#818CF8"
          transparent
          opacity={0.38}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <group ref={spinRef}>
        <mesh rotation={[0.52, 0.36, 0]}>
          <torusGeometry args={[1.38, 0.135, 36, 110]} />
          <meshPhysicalMaterial
            color="#2563EB"
            metalness={0.9}
            roughness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.04}
            emissive="#1D4ED8"
            emissiveIntensity={0.28}
            wireframe={wireframe}
          />
        </mesh>
        <mesh rotation={[-0.68, 0.52, 0.45]}>
          <torusGeometry args={[1.3, 0.125, 36, 110]} />
          <meshPhysicalMaterial
            color="#FBBF24"
            metalness={0.95}
            roughness={0.09}
            clearcoat={1}
            clearcoatRoughness={0.04}
            emissive="#D97706"
            emissiveIntensity={0.24}
            wireframe={wireframe}
          />
        </mesh>
        <mesh rotation={[0.2, -0.78, -0.35]}>
          <torusGeometry args={[1.22, 0.115, 36, 110]} />
          <meshPhysicalMaterial
            color="#A855F7"
            metalness={0.85}
            roughness={0.09}
            clearcoat={1}
            clearcoatRoughness={0.04}
            emissive="#7C3AED"
            emissiveIntensity={0.32}
            wireframe={wireframe}
          />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Section 03 Connected Architecture: Central Unified Hyper-Shield + Guard / Airlock / Relay
 * 3D Polyhedra linked by glowing 3D energy conduit tubes and photon flares. Reacts live to focusedSystem!
 */
const SystemsTriadAssembly: React.FC<{
  anchorId: string;
  focusedSystem: 'guard' | 'airlock' | 'relay' | null;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  motionScale: number;
  wireframe: boolean;
  glowTex: THREE.CanvasTexture;
}> = ({ anchorId, focusedSystem, mouseRef, motionScale, wireframe, glowTex }) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const guardSpinRef = useRef<THREE.Group>(null);
  const airlockSpinRef = useRef<THREE.Group>(null);
  const relaySpinRef = useRef<THREE.Group>(null);
  const centerRing1Ref = useRef<THREE.Group>(null);
  const centerRing2Ref = useRef<THREE.Group>(null);
  const packetRefs = useRef<(THREE.Group | null)[]>([]);

  const centerShieldGeom = useMemo(() => createSculptedShieldGeometry(0.68, 0.14), []);
  const centerRimGeom = useMemo(() => createShieldRimTubeGeometry(0.7, 0.026, 14), []);
  const innerCobaltGeom = useMemo(() => createSculptedShieldGeometry(0.45, 0.16), []);
  const fresnelMat = useMemo(
    () =>
      createFresnelGlassMaterial({
        rimColor: '#7DD3FC',
        coreColor: '#2563EB',
        opacity: 0.72,
        power: 2.1,
      }),
    []
  );

  const tubeGuardGeom = useMemo(
    () =>
      createConduitTubeGeometry(
        [
          [-2.35, -0.05, 0],
          [-1.2, 0.25, 0.18],
          [0, 0, 0],
        ],
        0.022
      ),
    []
  );
  const tubeRelayGeom = useMemo(
    () =>
      createConduitTubeGeometry(
        [
          [2.35, -0.05, 0],
          [1.2, 0.25, 0.18],
          [0, 0, 0],
        ],
        0.022
      ),
    []
  );
  const tubeAirlockGeom = useMemo(
    () =>
      createConduitTubeGeometry(
        [
          [0, 1.08, -0.18],
          [0, 0.56, 0.08],
          [0, 0, 0],
        ],
        0.022
      ),
    []
  );
  const tubeArchGeom = useMemo(
    () =>
      createConduitTubeGeometry(
        [
          [-2.35, -0.05, 0],
          [-1.3, 0.85, -0.1],
          [0, 1.08, -0.18],
          [1.3, 0.85, -0.1],
          [2.35, -0.05, 0],
        ],
        0.015
      ),
    []
  );

  useEffect(() => {
    return () => {
      centerShieldGeom.dispose();
      centerRimGeom.dispose();
      innerCobaltGeom.dispose();
      fresnelMat.dispose();
      tubeGuardGeom.dispose();
      tubeRelayGeom.dispose();
      tubeAirlockGeom.dispose();
      tubeArchGeom.dispose();
    };
  }, [
    centerShieldGeom,
    centerRimGeom,
    innerCobaltGeom,
    fresnelMat,
    tubeGuardGeom,
    tubeRelayGeom,
    tubeAirlockGeom,
    tubeArchGeom,
  ]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const alpha3 = dampAlpha(3, delta);
    const alpha5 = dampAlpha(5, delta);
    fresnelMat.uniforms.uTime.value = t;
    if (!groupRef.current) return;

    const proj = projectAnchorToWorld(anchorId, camera as THREE.PerspectiveCamera);
    groupRef.current.visible = proj.visible;
    if (!proj.visible) return;

    groupRef.current.position.x = proj.x + mouseRef.current.x * 0.12;
    groupRef.current.position.y = proj.y - 0.06 + mouseRef.current.y * 0.07;

    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      Math.sin(t * 0.35) * 0.12 * motionScale + mouseRef.current.x * 0.22,
      alpha3
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      mouseRef.current.y * -0.12,
      alpha3
    );

    if (guardSpinRef.current) {
      const targetScale = focusedSystem === 'guard' ? 1.24 : 1.0;
      guardSpinRef.current.scale.lerp(_tmpScale.set(targetScale, targetScale, targetScale), alpha5);
      if (motionScale > 0) guardSpinRef.current.rotation.y += dt * 0.55 * motionScale;
    }
    if (airlockSpinRef.current) {
      const targetScale = focusedSystem === 'airlock' ? 1.24 : 1.0;
      airlockSpinRef.current.scale.lerp(_tmpScale.set(targetScale, targetScale, targetScale), alpha5);
      if (motionScale > 0) airlockSpinRef.current.rotation.y -= dt * 0.48 * motionScale;
    }
    if (relaySpinRef.current) {
      const targetScale = focusedSystem === 'relay' ? 1.24 : 1.0;
      relaySpinRef.current.scale.lerp(_tmpScale.set(targetScale, targetScale, targetScale), alpha5);
      if (motionScale > 0) relaySpinRef.current.rotation.y += dt * 0.45 * motionScale;
    }

    if (centerRing1Ref.current && motionScale > 0) {
      centerRing1Ref.current.rotation.z += dt * 0.48 * motionScale;
    }
    if (centerRing2Ref.current && motionScale > 0) {
      centerRing2Ref.current.rotation.z -= dt * 0.56 * motionScale;
    }

    const p0 = (t * 0.52) % 1;
    const p1 = (t * 0.48) % 1;
    const p2 = (t * 0.42) % 1;
    const p3 = (t * 0.3) % 1;

    if (packetRefs.current[0]) {
      packetRefs.current[0].position.set(
        THREE.MathUtils.lerp(-2.35, 0, p0),
        Math.sin(p0 * Math.PI) * 0.26,
        0.15
      );
    }
    if (packetRefs.current[1]) {
      packetRefs.current[1].position.set(
        THREE.MathUtils.lerp(2.35, 0, p1),
        Math.sin(p1 * Math.PI) * 0.26,
        0.15
      );
    }
    if (packetRefs.current[2]) {
      packetRefs.current[2].position.set(0, THREE.MathUtils.lerp(1.08, 0, p2), Math.sin(p2 * Math.PI) * 0.15);
    }
    if (packetRefs.current[3]) {
      packetRefs.current[3].position.set(
        THREE.MathUtils.lerp(-2.35, 2.35, p3),
        Math.sin(p3 * Math.PI) * 1.12 - 0.03,
        -0.12
      );
    }
  });

  return (
    <group ref={groupRef} scale={0.62}>
      {/* Central Unified Aegis Hyper-Shield */}
      <Float speed={motionScale > 0 ? 1.4 : 0} floatIntensity={0.14} rotationIntensity={0.05}>
        <group position={[0, -0.08, 0]}>
          <mesh geometry={centerShieldGeom}>
            <meshPhysicalMaterial
              color="#EFF6FF"
              transparent
              opacity={wireframe ? 0.72 : 0.36}
              roughness={0.05}
              clearcoat={1}
              iridescence={0.95}
              emissive="#60A5FA"
              emissiveIntensity={0.24}
              wireframe={wireframe}
            />
          </mesh>
          {!wireframe && <mesh geometry={centerShieldGeom} scale={1.01} material={fresnelMat} />}
          <mesh geometry={centerRimGeom} position={[0, 0, 0.03]}>
            <meshStandardMaterial color="#FDE68A" metalness={0.96} roughness={0.1} />
          </mesh>
          <mesh geometry={innerCobaltGeom} position={[0, 0.02, 0.12]}>
            <meshStandardMaterial
              color="#1D4ED8"
              metalness={0.68}
              roughness={0.12}
              emissive="#2563EB"
              emissiveIntensity={0.48}
              wireframe={wireframe}
            />
          </mesh>
          <mesh position={[0, 0.04, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.21, 0.06, 40]} />
            <meshStandardMaterial color="#FBBF24" metalness={0.96} roughness={0.1} />
          </mesh>
          <group position={[0, -0.96, 0]}>
            <mesh>
              <cylinderGeometry args={[0.68, 0.8, 0.08, 48]} />
              <meshStandardMaterial color="#F1F5F9" metalness={0.95} roughness={0.1} />
            </mesh>
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[2.3, 2.3]} />
              <meshBasicMaterial
                map={glowTex}
                color="#38BDF8"
                transparent
                opacity={0.55}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </group>
          <group ref={centerRing1Ref}>
            <mesh rotation={[1.1, 0.25, 0]}>
              <torusGeometry args={[1.14, 0.018, 14, 72]} />
              <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.9} />
            </mesh>
          </group>
          <group ref={centerRing2Ref}>
            <mesh rotation={[-1.05, -0.3, 0]}>
              <torusGeometry args={[1.26, 0.015, 14, 72]} />
              <meshStandardMaterial color="#C084FC" emissive="#9333EA" emissiveIntensity={0.9} />
            </mesh>
          </group>
        </group>
      </Float>

      {/* Guard Node (Left) */}
      <Float speed={motionScale > 0 ? 1.6 : 0} floatIntensity={0.18}>
        <group ref={guardSpinRef} position={[-2.35, -0.05, 0]}>
          <mesh>
            <octahedronGeometry args={[0.42, 0]} />
            <meshPhysicalMaterial
              color="#3B82F6"
              emissive="#2563EB"
              emissiveIntensity={focusedSystem === 'guard' ? 0.95 : 0.55}
              roughness={0.08}
              metalness={0.55}
              clearcoat={1}
              wireframe={wireframe}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2.3, 0.2, 0]}>
            <torusGeometry args={[0.64, 0.025, 14, 52]} />
            <meshStandardMaterial color="#60A5FA" emissive="#38BDF8" emissiveIntensity={0.85} />
          </mesh>
          <mesh position={[0, -0.66, 0]}>
            <cylinderGeometry args={[0.4, 0.46, 0.06, 32]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.94} roughness={0.12} />
          </mesh>
        </group>
      </Float>

      {/* Airlock Vault Node (Top Center) */}
      <Float speed={motionScale > 0 ? 1.3 : 0} floatIntensity={0.16}>
        <group ref={airlockSpinRef} position={[0, 1.08, -0.18]}>
          <mesh>
            <icosahedronGeometry args={[0.45, 0]} />
            <meshPhysicalMaterial
              color="#A78BFA"
              emissive="#7C3AED"
              emissiveIntensity={focusedSystem === 'airlock' ? 0.95 : 0.52}
              transparent
              opacity={0.86}
              roughness={0.08}
              clearcoat={1}
              wireframe={wireframe}
            />
          </mesh>
          <mesh rotation={[0.85, 0.45, 0]}>
            <torusGeometry args={[0.68, 0.024, 14, 56]} />
            <meshStandardMaterial
              color="#FDE047"
              emissive="#F59E0B"
              emissiveIntensity={0.7}
              metalness={0.92}
              roughness={0.1}
            />
          </mesh>
          <mesh>
            <boxGeometry args={[0.16, 0.16, 0.16]} />
            <meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={0.95} />
          </mesh>
        </group>
      </Float>

      {/* Relay Continuity Node (Right) */}
      <Float speed={motionScale > 0 ? 1.5 : 0} floatIntensity={0.18}>
        <group ref={relaySpinRef} position={[2.35, -0.05, 0]}>
          <mesh>
            <dodecahedronGeometry args={[0.41, 0]} />
            <meshPhysicalMaterial
              color="#10B981"
              emissive="#059669"
              emissiveIntensity={focusedSystem === 'relay' ? 0.95 : 0.52}
              roughness={0.08}
              metalness={0.45}
              clearcoat={1}
              wireframe={wireframe}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2.4, -0.25, 0]}>
            <torusGeometry args={[0.62, 0.025, 14, 52]} />
            <meshStandardMaterial color="#34D399" emissive="#10B981" emissiveIntensity={0.85} />
          </mesh>
          <mesh position={[0, -0.66, 0]}>
            <cylinderGeometry args={[0.4, 0.46, 0.06, 32]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.94} roughness={0.12} />
          </mesh>
        </group>
      </Float>

      {/* Real 3D Glowing Energy Conduit Tubes */}
      <mesh geometry={tubeGuardGeom}>
        <meshStandardMaterial
          color="#60A5FA"
          emissive="#3B82F6"
          emissiveIntensity={0.85}
          transparent
          opacity={0.78}
        />
      </mesh>
      <mesh geometry={tubeRelayGeom}>
        <meshStandardMaterial
          color="#34D399"
          emissive="#10B981"
          emissiveIntensity={0.85}
          transparent
          opacity={0.78}
        />
      </mesh>
      <mesh geometry={tubeAirlockGeom}>
        <meshStandardMaterial
          color="#C084FC"
          emissive="#8B5CF6"
          emissiveIntensity={0.85}
          transparent
          opacity={0.78}
        />
      </mesh>
      <mesh geometry={tubeArchGeom}>
        <meshStandardMaterial
          color="#93C5FD"
          emissive="#60A5FA"
          emissiveIntensity={0.6}
          transparent
          opacity={0.45}
        />
      </mesh>

      {/* Traveling Photon Packets with Optical Halos */}
      {[
        { color: '#38BDF8', halo: '#60A5FA' },
        { color: '#34D399', halo: '#6EE7B7' },
        { color: '#C084FC', halo: '#A78BFA' },
        { color: '#FDE047', halo: '#FBBF24' },
      ].map((p, idx) => (
        <group
          key={idx}
          ref={(el) => {
            packetRefs.current[idx] = el;
          }}
        >
          <mesh>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshBasicMaterial color={p.color} />
          </mesh>
          <sprite scale={[0.46, 0.46, 1]}>
            <spriteMaterial
              map={glowTex}
              color={p.halo}
              transparent
              opacity={0.85}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        </group>
      ))}
    </group>
  );
};

/**
 * Section 04 Decision Capsule: 8 glowing neon crystal discs inside a Fresnel glass cylinder
 * with brushed chrome/cobalt endcaps and interactive reaction to selected layer & expand toggle.
 */
const CapsuleCylinderAssembly: React.FC<{
  anchorId?: string;
  standalonePosition?: [number, number, number];
  activeLayerIdx: number;
  exploded: boolean;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  motionScale: number;
  wireframe: boolean;
  glowTex: THREE.CanvasTexture;
}> = ({
  anchorId,
  standalonePosition,
  activeLayerIdx,
  exploded,
  mouseRef,
  motionScale,
  wireframe,
  glowTex,
}) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const discRefs = useRef<(THREE.Group | null)[]>([]);
  const miniShieldGeom = useMemo(() => createSculptedShieldGeometry(0.42, 0.14), []);
  const miniRimGeom = useMemo(() => createShieldRimTubeGeometry(0.43, 0.018, 12), []);
  const fresnelMat = useMemo(
    () =>
      createFresnelGlassMaterial({
        rimColor: '#93C5FD',
        coreColor: '#6366F1',
        opacity: 0.65,
        power: 2.1,
      }),
    []
  );

  useEffect(() => {
    return () => {
      miniShieldGeom.dispose();
      miniRimGeom.dispose();
      fresnelMat.dispose();
    };
  }, [miniShieldGeom, miniRimGeom, fresnelMat]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const alpha28 = dampAlpha(2.8, delta);
    const alpha5 = dampAlpha(5, delta);
    const alpha6 = dampAlpha(6, delta);
    fresnelMat.uniforms.uTime.value = t;
    if (!groupRef.current) return;

    if (anchorId) {
      const proj = projectAnchorToWorld(anchorId, camera as THREE.PerspectiveCamera);
      groupRef.current.visible = proj.visible;
      if (!proj.visible) return;
      groupRef.current.position.x = proj.x + mouseRef.current.x * 0.12;
      groupRef.current.position.y = proj.y + mouseRef.current.y * 0.1;
    } else if (standalonePosition) {
      groupRef.current.visible = true;
      groupRef.current.position.set(
        standalonePosition[0] + mouseRef.current.x * 0.12,
        standalonePosition[1] + mouseRef.current.y * 0.1,
        standalonePosition[2]
      );
    }

    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      Math.sin(t * 0.38) * 0.25 * motionScale + mouseRef.current.x * 0.28,
      alpha28
    );

    const spacing = exploded ? 0.25 : 0.14;
    discRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const targetY = (3.5 - idx) * spacing;
      mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, targetY, alpha5);
      const isSelected = idx === activeLayerIdx;
      const targetScale = isSelected ? 1.07 : 0.96;
      mesh.scale.lerp(_tmpScale.set(targetScale, 1, targetScale), alpha6);
    });
  });

  const layerColors = [
    '#EC4899',
    '#F59E0B',
    '#3B82F6',
    '#8B5CF6',
    '#D946EF',
    '#10B981',
    '#0EA5E9',
    '#6366F1',
  ];

  return (
    <group ref={groupRef} scale={0.76}>
      <sprite scale={[3.8, 4.4, 1]} position={[0, 0, -0.9]}>
        <spriteMaterial
          map={glowTex}
          color="#60A5FA"
          transparent
          opacity={0.42}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <Float
        speed={motionScale > 0 ? 1.2 : 0}
        rotationIntensity={0.05 * motionScale}
        floatIntensity={0.14 * motionScale}
      >
        {/* Outer Crystal Cylinder + Fresnel Shader */}
        <mesh>
          <cylinderGeometry args={[1.08, 1.08, 2.45, 56, 1, true]} />
          <meshPhysicalMaterial
            color="#DBEAFE"
            transparent
            opacity={wireframe ? 0.6 : 0.28}
            roughness={0.05}
            metalness={0.15}
            clearcoat={1}
            iridescence={0.95}
            side={THREE.DoubleSide}
            wireframe={wireframe}
          />
        </mesh>
        {!wireframe && (
          <mesh material={fresnelMat}>
            <cylinderGeometry args={[1.09, 1.09, 2.45, 56, 1, true]} />
          </mesh>
        )}

        {/* Machined Sapphire & Chrome Top/Bottom Endcaps */}
        {[1.26, -1.26].map((y, idx) => (
          <group key={idx} position={[0, y, 0]}>
            <mesh>
              <cylinderGeometry args={[1.14, 1.14, 0.16, 56]} />
              <meshPhysicalMaterial
                color="#1E40AF"
                metalness={0.86}
                roughness={0.12}
                clearcoat={1}
                emissive="#2563EB"
                emissiveIntensity={0.32}
                wireframe={wireframe}
              />
            </mesh>
            <mesh position={[0, idx === 0 ? 0.08 : -0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1.13, 0.028, 14, 56]} />
              <meshStandardMaterial color="#E2E8F0" metalness={0.96} roughness={0.08} />
            </mesh>
          </group>
        ))}

        {/* 8 Interactive Glowing Layer Discs + Luminous Rim Rings */}
        {layerColors.map((col, idx) => {
          const isSelected = idx === activeLayerIdx;
          return (
            <group
              key={col}
              ref={(el) => {
                discRefs.current[idx] = el;
              }}
              position={[0, (3.5 - idx) * 0.25, 0]}
            >
              <mesh>
                <cylinderGeometry args={[0.92, 0.92, isSelected ? 0.095 : 0.07, 48]} />
                <meshStandardMaterial
                  color={col}
                  emissive={col}
                  emissiveIntensity={isSelected ? 1.5 : 0.88}
                  transparent
                  opacity={isSelected ? 0.94 : 0.78}
                  wireframe={wireframe}
                />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.94, isSelected ? 0.032 : 0.02, 12, 48]} />
                <meshStandardMaterial
                  color="#FFFFFF"
                  emissive={col}
                  emissiveIntensity={isSelected ? 1.8 : 1.05}
                />
              </mesh>
            </group>
          );
        })}

        {/* Front Cobalt Shield Emblem */}
        <group position={[0, 0.04, 1.15]}>
          <mesh geometry={miniShieldGeom}>
            <meshPhysicalMaterial
              color="#2563EB"
              metalness={0.72}
              roughness={0.12}
              clearcoat={1}
              emissive="#3B82F6"
              emissiveIntensity={0.55}
              wireframe={wireframe}
            />
          </mesh>
          <mesh geometry={miniRimGeom} position={[0, 0, 0.03]}>
            <meshStandardMaterial color="#FDE68A" metalness={0.96} roughness={0.1} />
          </mesh>
        </group>
      </Float>

      {/* Orbital Rings around Capsule */}
      <mesh rotation={[1.25, 0.2, 0]}>
        <torusGeometry args={[1.64, 0.022, 16, 84]} />
        <meshStandardMaterial color="#93C5FD" emissive="#38BDF8" emissiveIntensity={0.75} />
      </mesh>
      <mesh rotation={[-1.18, -0.24, 0]}>
        <torusGeometry args={[1.78, 0.018, 16, 84]} />
        <meshStandardMaterial color="#C084FC" emissive="#9333EA" emissiveIntensity={0.75} />
      </mesh>
    </group>
  );
};

/**
 * Section 07 Workflow Padlock: Monumental chamfered rounded crystal padlock with Fresnel glass,
 * gleaming gold/titanium shackle, and dual glowing orbital rings.
 */
const WorkflowPadlockAssembly: React.FC<{
  anchorId?: string;
  standalonePosition?: [number, number, number];
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  motionScale: number;
  wireframe: boolean;
  glowTex: THREE.CanvasTexture;
}> = ({ anchorId, standalonePosition, mouseRef, motionScale, wireframe, glowTex }) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const orbitRef = useRef<THREE.Group>(null);
  const bodyGeom = useMemo(() => createRoundedBoxGeometry(1.52, 1.24, 0.52, 0.24, 0.09), []);
  const miniShieldGeom = useMemo(() => createSculptedShieldGeometry(0.42, 0.14), []);
  const miniRimGeom = useMemo(() => createShieldRimTubeGeometry(0.43, 0.018, 12), []);
  const fresnelMat = useMemo(
    () =>
      createFresnelGlassMaterial({
        rimColor: '#93C5FD',
        coreColor: '#818CF8',
        opacity: 0.72,
        power: 2.1,
      }),
    []
  );

  useEffect(() => {
    return () => {
      bodyGeom.dispose();
      miniShieldGeom.dispose();
      miniRimGeom.dispose();
      fresnelMat.dispose();
    };
  }, [bodyGeom, miniShieldGeom, miniRimGeom, fresnelMat]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const alpha28 = dampAlpha(2.8, delta);
    fresnelMat.uniforms.uTime.value = t;
    if (!groupRef.current) return;

    if (anchorId) {
      const proj = projectAnchorToWorld(anchorId, camera as THREE.PerspectiveCamera);
      groupRef.current.visible = proj.visible;
      if (!proj.visible) return;
      groupRef.current.position.x = proj.x + mouseRef.current.x * 0.14;
      groupRef.current.position.y = proj.y - 0.05 + mouseRef.current.y * 0.1;
    } else if (standalonePosition) {
      groupRef.current.visible = true;
      groupRef.current.position.set(
        standalonePosition[0] + mouseRef.current.x * 0.14,
        standalonePosition[1] + mouseRef.current.y * 0.1,
        standalonePosition[2]
      );
    }

    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      Math.sin(t * 0.38) * 0.18 * motionScale + mouseRef.current.x * 0.25,
      alpha28
    );

    if (orbitRef.current && motionScale > 0) {
      orbitRef.current.rotation.z += dt * 0.3 * motionScale;
    }
  });

  return (
    <group ref={groupRef} scale={0.78}>
      <sprite scale={[4.2, 4.2, 1]} position={[0, 0, -0.8]}>
        <spriteMaterial
          map={glowTex}
          color="#818CF8"
          transparent
          opacity={0.44}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      <Float
        speed={motionScale > 0 ? 1.2 : 0}
        rotationIntensity={0.06 * motionScale}
        floatIntensity={0.16 * motionScale}
      >
        {/* Gleaming Champagne-Titanium Shackle */}
        <mesh position={[0, 0.52, 0]}>
          <torusGeometry args={[0.62, 0.145, 28, 64, Math.PI]} />
          <meshPhysicalMaterial
            color="#FDE68A"
            metalness={0.95}
            roughness={0.1}
            clearcoat={1}
            emissive="#F59E0B"
            emissiveIntensity={0.16}
            wireframe={wireframe}
          />
        </mesh>

        {/* Rounded Beveled Crystal Padlock Body + Fresnel Rim */}
        <mesh geometry={bodyGeom} position={[0, -0.32, 0]}>
          <meshPhysicalMaterial
            color="#EFF6FF"
            transparent
            opacity={wireframe ? 0.65 : 0.38}
            roughness={0.05}
            metalness={0.15}
            clearcoat={1}
            iridescence={0.95}
            emissive="#60A5FA"
            emissiveIntensity={0.18}
            wireframe={wireframe}
          />
        </mesh>
        {!wireframe && <mesh geometry={bodyGeom} position={[0, -0.32, 0]} scale={1.012} material={fresnelMat} />}

        {/* Front Cobalt/Indigo Shield Badge */}
        <group position={[0, -0.3, 0.38]}>
          <mesh geometry={miniShieldGeom}>
            <meshPhysicalMaterial
              color="#4F46E5"
              metalness={0.72}
              roughness={0.12}
              clearcoat={1}
              emissive="#6366F1"
              emissiveIntensity={0.55}
              wireframe={wireframe}
            />
          </mesh>
          <mesh geometry={miniRimGeom} position={[0, 0, 0.03]}>
            <meshStandardMaterial color="#E2E8F0" metalness={0.96} roughness={0.08} />
          </mesh>
        </group>
      </Float>

      <group ref={orbitRef}>
        <mesh rotation={[1.1, 0.25, 0]}>
          <torusGeometry args={[1.82, 0.022, 16, 84]} />
          <meshStandardMaterial color="#C084FC" emissive="#9333EA" emissiveIntensity={0.85} />
        </mesh>
        <mesh rotation={[-1.05, -0.3, 0]}>
          <torusGeometry args={[1.98, 0.018, 16, 84]} />
          <meshStandardMaterial color="#60A5FA" emissive="#38BDF8" emissiveIntensity={0.85} />
        </mesh>
        <group position={[-1.82, 0.22, 0]}>
          <mesh>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshBasicMaterial color="#FEF08A" />
          </mesh>
          <sprite scale={[0.5, 0.5, 1]}>
            <spriteMaterial
              map={glowTex}
              color="#FBBF24"
              transparent
              opacity={0.85}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        </group>
      </group>
    </group>
  );
};

const CtaBackgroundShield: React.FC<{
  anchorId: string;
  motionScale: number;
  wireframe: boolean;
}> = ({ anchorId, motionScale, wireframe }) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const shieldGeom = useMemo(() => createSculptedShieldGeometry(1.02, 0.14), []);

  useEffect(() => () => shieldGeom.dispose(), [shieldGeom]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const proj = projectAnchorToWorld(anchorId, camera as THREE.PerspectiveCamera);
    groupRef.current.visible = proj.visible;
    if (!proj.visible) return;
    groupRef.current.position.set(proj.x, proj.y, -0.9);
    if (motionScale > 0) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.25;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={shieldGeom}>
        <meshPhysicalMaterial
          color="#93C5FD"
          transparent
          opacity={wireframe ? 0.5 : 0.22}
          roughness={0.08}
          clearcoat={1}
          emissive="#6366F1"
          emissiveIntensity={0.28}
          wireframe={wireframe}
        />
      </mesh>
    </group>
  );
};

const DynamicMouseLight: React.FC<{
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  color: string;
}> = ({ mouseRef, color }) => {
  const lightRef = useRef<THREE.PointLight>(null);
  useFrame((_, delta) => {
    if (!lightRef.current) return;
    const alpha6 = dampAlpha(6, delta);
    const targetX = mouseRef.current.x * 5.2;
    const targetY = mouseRef.current.y * 3.8;
    lightRef.current.position.x = THREE.MathUtils.lerp(lightRef.current.position.x, targetX, alpha6);
    lightRef.current.position.y = THREE.MathUtils.lerp(lightRef.current.position.y, targetY, alpha6);
  });
  return <pointLight ref={lightRef} position={[0, 0, 4.6]} intensity={3.2} distance={15} color={color} />;
};

const StudioDomeEnv: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const domeTex = useMemo(() => createStudioDomeTexture(isDark), [isDark]);
  useEffect(() => () => domeTex.dispose(), [domeTex]);

  return (
    <Environment resolution={256} frames={1}>
      <mesh scale={80}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshBasicMaterial map={domeTex} side={THREE.BackSide} />
      </mesh>
      <Lightformer
        form="rect"
        intensity={4.2}
        color="#FFFFFF"
        position={[0, 5, 4]}
        scale={[12, 4, 1]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={2.8}
        color="#93C5FD"
        position={[-6, 2, 3]}
        scale={[7, 7, 1]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={3.2}
        color="#FDE68A"
        position={[6, -1, 3]}
        scale={[6, 6, 1]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="ring"
        intensity={2.2}
        color="#C4B5FD"
        position={[0, -4, 2]}
        scale={[7, 7, 1]}
        target={[0, 0, 0]}
      />
    </Environment>
  );
};

export const GlobalAegisCanvas: React.FC<{ sceneMode?: ActiveSceneMode }> = ({
  sceneMode = 'landing',
}) => {
  const { tokens, reducedMotion } = useTheme();
  const {
    shieldPulseTimestamp,
    activeCapsuleLayerIdx,
    capsuleExploded,
    focusedSystem,
  } = useAegis();
  const mouseRef = useRef({ x: 0, y: 0 });
  const glowTex = useMemo(() => createSoftGlowTexture(128), []);

  useEffect(() => () => glowTex.dispose(), [glowTex]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  const isLowMobile = typeof window !== 'undefined' && window.innerWidth < 640;

  if (reducedMotion || isLowMobile) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      >
        <div
          style={{
            background: `radial-gradient(circle at 74% 30%, ${tokens.accentPrimary}26 0%, transparent 52%), radial-gradient(circle at 22% 76%, ${tokens.threeRim}1D 0%, transparent 50%)`,
          }}
          className="w-full h-full"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
      style={{ opacity: sceneMode === 'landing' ? 1 : 0.42 }}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 6.4], fov: 44 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <StudioDomeEnv isDark={tokens.isDark} />

        <ambientLight intensity={tokens.isDark ? 0.65 : 0.62} />
        <directionalLight position={[4, 7, 5]} intensity={2.8} color="#FFFFFF" />
        <directionalLight position={[-5, -2, 3]} intensity={1.15} color="#A5B4FC" />
        <pointLight position={[4.5, 3.2, 4]} intensity={2.6} color={tokens.threePrimary} />
        <pointLight position={[-4.5, -2.5, 3]} intensity={1.9} color={tokens.threeRim} />
        <DynamicMouseLight mouseRef={mouseRef} color={tokens.threePrimary} />

        <FlowingSilkWaves
          primaryHex={tokens.threePrimary}
          secondaryHex={tokens.threeSecondary}
          warmHex={tokens.threeRim}
          motionScale={tokens.animationMultiplier}
          isDark={tokens.isDark}
        />
        <AmbientParticleField
          primaryHex={tokens.threePrimary}
          secondaryHex={tokens.threeSecondary}
          warmHex={tokens.threeRim}
          motionScale={tokens.animationMultiplier}
          glowTex={glowTex}
        />

        {sceneMode === 'landing' ? (
          <>
            <HeroPedestalShield
              anchorId="aegis-anchor-hero"
              shieldPulseTimestamp={shieldPulseTimestamp}
              mouseRef={mouseRef}
              motionScale={tokens.animationMultiplier}
              wireframe={tokens.threeWireframe}
              glowTex={glowTex}
            />
            <ThreatIntertwinedRings
              anchorId="aegis-anchor-threat"
              mouseRef={mouseRef}
              motionScale={tokens.animationMultiplier}
              wireframe={tokens.threeWireframe}
              glowTex={glowTex}
            />
            <SystemsTriadAssembly
              anchorId="aegis-anchor-systems"
              focusedSystem={focusedSystem}
              mouseRef={mouseRef}
              motionScale={tokens.animationMultiplier}
              wireframe={tokens.threeWireframe}
              glowTex={glowTex}
            />
            <CapsuleCylinderAssembly
              anchorId="aegis-anchor-capsule"
              activeLayerIdx={activeCapsuleLayerIdx}
              exploded={capsuleExploded}
              mouseRef={mouseRef}
              motionScale={tokens.animationMultiplier}
              wireframe={tokens.threeWireframe}
              glowTex={glowTex}
            />
            <WorkflowPadlockAssembly
              anchorId="aegis-anchor-workflow"
              mouseRef={mouseRef}
              motionScale={tokens.animationMultiplier}
              wireframe={tokens.threeWireframe}
              glowTex={glowTex}
            />
            <CtaBackgroundShield
              anchorId="aegis-anchor-cta"
              motionScale={tokens.animationMultiplier}
              wireframe={tokens.threeWireframe}
            />
          </>
        ) : sceneMode === 'capsules' || sceneMode === 'relay' ? (
          <CapsuleCylinderAssembly
            standalonePosition={[0, 0, 0]}
            activeLayerIdx={activeCapsuleLayerIdx}
            exploded={capsuleExploded}
            mouseRef={mouseRef}
            motionScale={tokens.animationMultiplier}
            wireframe={tokens.threeWireframe}
            glowTex={glowTex}
          />
        ) : sceneMode === 'airlock' ? (
          <WorkflowPadlockAssembly
            standalonePosition={[0, 0, 0]}
            mouseRef={mouseRef}
            motionScale={tokens.animationMultiplier}
            wireframe={tokens.threeWireframe}
            glowTex={glowTex}
          />
        ) : (
          <HeroPedestalShield
            standalonePosition={[sceneMode === 'dashboard' ? 2.1 : 0, 0, 0]}
            shieldPulseTimestamp={shieldPulseTimestamp}
            mouseRef={mouseRef}
            motionScale={tokens.animationMultiplier}
            wireframe={tokens.threeWireframe}
            glowTex={glowTex}
          />
        )}
      </Canvas>
    </div>
  );
};
