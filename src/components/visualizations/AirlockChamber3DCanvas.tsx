import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '../../contexts/ThemeContext';
import {
  createFresnelGlassMaterial,
  createSoftGlowTexture,
  createStudioDomeTexture,
} from './aegisThreeMaterials';
import { AegisWebGLErrorBoundary } from './AegisWebGLErrorBoundary';

const _scaleVec = new THREE.Vector3();

const IrisBladeRing: React.FC<{
  approved: boolean;
  motionScale: number;
  wireframe: boolean;
}> = ({ approved, motionScale, wireframe }) => {
  const bladesRef = useRef<(THREE.Mesh | null)[]>([]);
  const currentOpenRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const alpha = 1 - Math.exp(-4.5 * dt);
    const target = approved ? 1 : 0;
    currentOpenRef.current = THREE.MathUtils.lerp(currentOpenRef.current, target, alpha);
    const open = currentOpenRef.current;

    bladesRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      const baseAngle = (i / 10) * Math.PI * 2;
      const radius = THREE.MathUtils.lerp(0.68, 1.06, open);
      mesh.position.set(
        Math.cos(baseAngle) * radius,
        Math.sin(baseAngle) * radius,
        (i % 2 === 0 ? 0.02 : -0.02)
      );
      mesh.rotation.z = baseAngle + THREE.MathUtils.lerp(0.55, 1.25, open);
    });
  });

  return (
    <group>
      {Array.from({ length: 10 }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            bladesRef.current[i] = el;
          }}
          rotation={[0, 0, (i / 10) * Math.PI * 2]}
        >
          <boxGeometry args={[0.72, 0.24, 0.06]} />
          <meshPhysicalMaterial
            color={approved ? '#60A5FA' : '#34D399'}
            metalness={0.86}
            roughness={0.14}
            clearcoat={1}
            clearcoatRoughness={0.05}
            emissive={approved ? '#2563EB' : '#059669'}
            emissiveIntensity={0.28 * motionScale + 0.12}
            wireframe={wireframe}
          />
        </mesh>
      ))}
    </group>
  );
};

const AirlockScene: React.FC<{
  approved: boolean;
  tokenCount: number;
  mouseRef: React.MutableRefObject<{ x: number; y: number; down: boolean }>;
  motionScale: number;
  wireframe: boolean;
  isDark: boolean;
}> = ({ approved, tokenCount, mouseRef, motionScale, wireframe, isDark }) => {
  const rootRef = useRef<THREE.Group>(null);
  const collarRef = useRef<THREE.Group>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const cageRef = useRef<THREE.Mesh>(null);
  const laserRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const packetRefs = useRef<(THREE.Mesh | null)[]>([]);
  const orbitRef = useRef<THREE.Group>(null);

  const glowTex = useMemo(() => createSoftGlowTexture(128), []);
  const domeTex = useMemo(() => createStudioDomeTexture(isDark), [isDark]);
  const crystalShellMat = useMemo(
    () =>
      createFresnelGlassMaterial({
        rimColor: approved ? '#60A5FA' : '#34D399',
        coreColor: approved ? '#1D4ED8' : '#047857',
        opacity: 0.72,
        power: 2.1,
      }),
    [approved]
  );

  useEffect(() => {
    return () => {
      glowTex.dispose();
      domeTex.dispose();
      crystalShellMat.dispose();
    };
  }, [glowTex, domeTex, crystalShellMat]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const damp4 = 1 - Math.exp(-4 * dt);
    crystalShellMat.uniforms.uTime.value = t;

    if (rootRef.current) {
      const targetRotY =
        Math.sin(t * 0.4) * 0.16 * motionScale + mouseRef.current.x * 0.45;
      const targetRotX = mouseRef.current.y * -0.28 + 0.08;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        targetRotY,
        damp4
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        targetRotX,
        damp4
      );
    }

    if (collarRef.current && motionScale > 0) {
      collarRef.current.rotation.z += dt * (approved ? 0.35 : 0.12) * motionScale;
    }

    if (innerRingRef.current && motionScale > 0) {
      innerRingRef.current.rotation.z -= dt * (approved ? 0.85 : 0.32) * motionScale;
    }

    if (coreRef.current && motionScale > 0) {
      coreRef.current.rotation.y += dt * 0.72 * motionScale;
      coreRef.current.rotation.x += dt * 0.38 * motionScale;
    }

    if (cageRef.current) {
      cageRef.current.rotation.y += dt * 0.55 * motionScale;
      const targetS = approved ? 1.55 : 0.96;
      cageRef.current.scale.lerp(_scaleVec.set(targetS, targetS, targetS), damp4);
      const mat = cageRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, approved ? 0.06 : 0.72, damp4);
    }

    if (laserRef.current) {
      laserRef.current.position.y = Math.sin(t * 2.4) * 0.38;
      (laserRef.current.material as THREE.MeshBasicMaterial).opacity = approved ? 0 : 0.78;
    }

    if (beamRef.current) {
      const mat = beamRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, approved ? 0.28 : 0, damp4);
    }

    if (orbitRef.current && motionScale > 0) {
      orbitRef.current.rotation.z += dt * 0.32 * motionScale;
    }

    packetRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      if (approved) {
        mesh.visible = true;
        const p = (t * 0.75 + idx * 0.33) % 1;
        mesh.position.set(0, Math.sin(p * Math.PI * 2) * 0.08, THREE.MathUtils.lerp(-0.4, 2.2, p));
        mesh.scale.setScalar(Math.sin(p * Math.PI) * 1.1 + 0.2);
      } else {
        mesh.visible = false;
      }
    });
  });

  const orbitChips = useMemo(() => {
    const count = Math.max(3, Math.min(tokenCount || 3, 6));
    const palette = ['#38BDF8', '#FBBF24', '#A78BFA', '#34D399', '#F472B6', '#60A5FA'];
    return Array.from({ length: count }).map((_, i) => ({
      angle: (i / count) * Math.PI * 2,
      color: palette[i % palette.length],
    }));
  }, [tokenCount]);

  return (
    <>
      <Environment resolution={256} frames={1}>
        <mesh scale={60}>
          <sphereGeometry args={[1, 32, 32]} />
          <meshBasicMaterial map={domeTex} side={THREE.BackSide} />
        </mesh>
        <Lightformer
          form="rect"
          intensity={3.8}
          color="#FFFFFF"
          position={[0, 4, 4]}
          scale={[8, 3, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={3.0}
          color="#FDE68A"
          position={[5, 0, 3]}
          scale={[4, 6, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.8}
          color="#60A5FA"
          position={[-5, 1, 3]}
          scale={[4, 6, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      <ambientLight intensity={isDark ? 0.75 : 1.0} />
      <directionalLight position={[4, 5, 5]} intensity={2.2} color="#FFFFFF" />
      <pointLight
        position={[0, 0, 3]}
        intensity={2.4}
        color={approved ? '#38BDF8' : '#10B981'}
      />

      {/* Soft optical core aura behind iris */}
      <sprite scale={[3.4, 3.4, 1]} position={[0, 0, -0.6]}>
        <spriteMaterial
          map={glowTex}
          color={approved ? '#60A5FA' : '#34D399'}
          transparent
          opacity={0.44}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      <group ref={rootRef} scale={0.92}>
        {/* Heavy Machined Titanium Collar + 12 Studs */}
        <group ref={collarRef}>
          <mesh>
            <torusGeometry args={[1.38, 0.14, 24, 64]} />
            <meshStandardMaterial
              color="#E2E8F0"
              metalness={0.94}
              roughness={0.12}
              wireframe={wireframe}
            />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <torusGeometry args={[1.24, 0.032, 16, 64]} />
            <meshStandardMaterial
              color={approved ? '#38BDF8' : '#10B981'}
              emissive={approved ? '#0284C7' : '#059669'}
              emissiveIntensity={1.15}
            />
          </mesh>
          {Array.from({ length: 12 }).map((_, i) => {
            const ang = (i / 12) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(ang) * 1.38, Math.sin(ang) * 1.38, 0.13]}
              >
                <cylinderGeometry args={[0.048, 0.048, 0.05, 16]} />
                <meshStandardMaterial color="#F8FAFC" metalness={0.98} roughness={0.08} />
              </mesh>
            );
          })}
        </group>

        {/* Articulated 10-Blade Mechanical Aperture */}
        <IrisBladeRing approved={approved} motionScale={motionScale} wireframe={wireframe} />

        {/* Secondary Violet Gyro Ring */}
        <mesh ref={innerRingRef} rotation={[0.3, 0.25, 0]}>
          <torusGeometry args={[1.05, 0.04, 16, 56, Math.PI * 1.45]} />
          <meshStandardMaterial
            color="#C084FC"
            emissive="#8B5CF6"
            emissiveIntensity={0.85}
            metalness={0.82}
            roughness={0.14}
          />
        </mesh>

        {/* Center Faceted Crystal Token Core with Fresnel Shell */}
        <Float speed={motionScale > 0 ? 2 : 0} floatIntensity={0.16}>
          <group>
            <mesh ref={coreRef}>
              <octahedronGeometry args={[0.42, 0]} />
              <meshPhysicalMaterial
                color={approved ? '#93C5FD' : '#6EE7B7'}
                emissive={approved ? '#2563EB' : '#059669'}
                emissiveIntensity={0.75}
                metalness={0.28}
                roughness={0.06}
                clearcoat={1}
                iridescence={0.95}
                wireframe={wireframe}
              />
            </mesh>
            <mesh scale={1.16} material={crystalShellMat}>
              <icosahedronGeometry args={[0.44, 1]} />
            </mesh>
          </group>
        </Float>

        {/* Local Mode Emerald Containment Shell + Laser Scan Ring */}
        <mesh ref={cageRef}>
          <icosahedronGeometry args={[0.64, 0]} />
          <meshBasicMaterial color="#34D399" wireframe transparent opacity={0.72} />
        </mesh>
        <mesh ref={laserRef} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.52, 0.59, 48]} />
          <meshBasicMaterial color="#10B981" side={THREE.DoubleSide} transparent opacity={0.78} />
        </mesh>

        {/* Approved Mode Cloud Warp Conduit */}
        <mesh ref={beamRef} position={[0, 0, 0.9]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.35, 0.88, 1.9, 36, 1, true]} />
          <meshBasicMaterial
            color="#60A5FA"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              packetRefs.current[i] = el;
            }}
          >
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshBasicMaterial color="#FDE047" />
          </mesh>
        ))}

        {/* Orbiting Token Chips with Luminous Halo Flares */}
        <group ref={orbitRef}>
          {orbitChips.map((chip, idx) => (
            <group
              key={idx}
              position={[Math.cos(chip.angle) * 1.66, Math.sin(chip.angle) * 1.66, 0.14]}
            >
              <mesh>
                <boxGeometry args={[0.26, 0.12, 0.04]} />
                <meshStandardMaterial
                  color="#0F172A"
                  emissive={chip.color}
                  emissiveIntensity={0.85}
                  metalness={0.75}
                  roughness={0.18}
                />
              </mesh>
              <sprite scale={[0.45, 0.45, 1]}>
                <spriteMaterial
                  map={glowTex}
                  color={chip.color}
                  transparent
                  opacity={0.75}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </sprite>
            </group>
          ))}
        </group>
      </group>
    </>
  );
};

export const AirlockChamber3DCanvas: React.FC<{
  approved: boolean;
  tokenCount: number;
}> = ({ approved, tokenCount }) => {
  const { tokens, reducedMotion } = useTheme();
  const [dragging, setDragging] = useState(false);
  const mouseRef = useRef({ x: 0, y: 0, down: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  };

  if (reducedMotion) {
    return (
      <div
        className="w-full h-56 rounded-2xl flex items-center justify-center relative overflow-hidden"
        style={{
          background: tokens.isDark
            ? 'radial-gradient(circle at center, rgba(16,185,129,0.22), rgba(15,23,42,0.85))'
            : 'radial-gradient(circle at center, rgba(59,130,246,0.16), rgba(226,232,255,0.75))',
          border: '1px solid var(--border-strong)',
        }}
      >
        <div className="text-xs font-mono font-semibold" style={{ color: 'var(--accent-primary)' }}>
          {approved ? '3D Iris Open · Sanitized Tokens Ready' : '3D Iris Sealed · Strict Local Containment'}
        </div>
      </div>
    );
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerDown={() => {
        mouseRef.current.down = true;
        setDragging(true);
      }}
      onPointerUp={() => {
        mouseRef.current.down = false;
        setDragging(false);
      }}
      onPointerLeave={() => {
        mouseRef.current.down = false;
        setDragging(false);
        mouseRef.current.x = 0;
        mouseRef.current.y = 0;
      }}
      className={`relative w-full h-56 rounded-2xl overflow-hidden select-none ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{
        background: tokens.isDark
          ? 'radial-gradient(circle at 50% 45%, rgba(30, 58, 138, 0.35) 0%, rgba(10, 14, 28, 0.88) 100%)'
          : 'radial-gradient(circle at 50% 45%, rgba(219, 234, 254, 0.72) 0%, rgba(199, 210, 254, 0.45) 55%, rgba(165, 180, 252, 0.35) 100%)',
        border: `1px solid ${approved ? 'rgba(59, 130, 246, 0.45)' : 'rgba(16, 185, 129, 0.45)'}`,
        boxShadow: approved
          ? 'inset 0 0 32px rgba(59, 130, 246, 0.16)'
          : 'inset 0 0 32px rgba(16, 185, 129, 0.14)',
      }}
    >
      <AegisWebGLErrorBoundary fallback={null}>
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, 4.6], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <AirlockScene
            approved={approved}
            tokenCount={tokenCount}
            mouseRef={mouseRef}
            motionScale={tokens.animationMultiplier}
            wireframe={tokens.threeWireframe}
            isDark={tokens.isDark}
          />
        </Canvas>
      </AegisWebGLErrorBoundary>

      <div className="absolute top-2.5 right-2.5 z-10 pointer-events-none">
        <span
          className="font-ui text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-md"
          style={{
            backgroundColor: approved
              ? 'rgba(59, 130, 246, 0.18)'
              : 'rgba(16, 185, 129, 0.18)',
            color: approved ? '#2563EB' : '#059669',
            border: `1px solid ${
              approved ? 'rgba(59, 130, 246, 0.42)' : 'rgba(16, 185, 129, 0.42)'
            }`,
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ backgroundColor: approved ? '#3B82F6' : '#10B981' }}
          />
          {approved ? 'Iris Open · Cloud Sync' : 'Iris Sealed · Local Only'}
        </span>
      </div>

      <div
        className="absolute bottom-2 left-3 z-10 pointer-events-none font-mono text-[10px] opacity-75"
        style={{ color: 'var(--text-muted)' }}
      >
        Interactive 3D Gate · Hover to tilt
      </div>
    </div>
  );
};
