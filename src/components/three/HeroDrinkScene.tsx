"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createGlassGeometry, createLiquidGeometry } from "./glassGeometry";
import { createRindBumpTexture } from "./proceduralTextures";

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function easeOutBounceSoft(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  if (x < 0.72) {
    const u = x / 0.72;
    return u * u;
  }
  const b = (x - 0.72) / 0.28;
  return 1 - Math.sin(b * Math.PI) * 0.09;
}

function PeeledLemon({
  groupRef,
}: {
  groupRef: React.RefObject<THREE.Group | null>;
}) {
  const { scene } = useGLTF("/models/lemon/lemon.gltf");
  const rindBump = useMemo(() => createRindBumpTexture(), []);

  const { clone, scale, offset } = useMemo(() => {
    const cloned = scene.clone(true);
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const s = 0.84 / maxDim;
    return {
      clone: cloned,
      scale: s,
      offset: [-center.x * s, -center.y * s, -center.z * s] as [
        number,
        number,
        number,
      ],
    };
  }, [scene]);

  // Sculptural curling lemon peel ribbon
  const peelGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const angle = t * Math.PI * 2.15 - 0.45;
      const radius = 0.33 + t * 0.14;
      const y = -0.14 + t * 0.42;
      pts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.026, 12, false);
  }, []);

  useEffect(() => {
    return () => {
      peelGeo.dispose();
      rindBump.dispose();
    };
  }, [peelGeo, rindBump]);

  return (
    <group ref={groupRef} position={[2.6, 1.8, 0.5]} scale={0}>
      <primitive object={clone} scale={scale} position={offset} />
      <mesh
        geometry={peelGeo}
        position={[0.04, -0.02, 0.02]}
        rotation={[0.32, 0.4, 0.18]}
        castShadow
      >
        <meshStandardMaterial
          color="#d8ac1d"
          bumpMap={rindBump}
          bumpScale={0.02}
          roughness={0.54}
          metalness={0.02}
        />
      </mesh>
    </group>
  );
}

function DeconstructedDrink({
  scrollProgressRef,
}: {
  scrollProgressRef: React.MutableRefObject<number>;
}) {
  const stageRef = useRef<THREE.Group>(null);
  const ice1Ref = useRef<THREE.Mesh>(null);
  const ice2Ref = useRef<THREE.Mesh>(null);
  const liquidGroupRef = useRef<THREE.Group>(null);
  const pourStreamRef = useRef<THREE.Mesh>(null);
  const lemonRef = useRef<THREE.Group>(null);
  const smoothProgressRef = useRef(0);

  const glassGeo = useMemo(() => createGlassGeometry("rum"), []);
  const liquidGeo = useMemo(() => createLiquidGeometry("rum", 0.68), []);
  const iceGeo = useMemo(() => new RoundedBoxGeometry(1, 0.9, 0.96, 5, 0.2), []);

  useEffect(() => {
    return () => {
      glassGeo.dispose();
      liquidGeo.dispose();
      iceGeo.dispose();
    };
  }, [glassGeo, liquidGeo, iceGeo]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    // Silky damped scroll interpolation
    smoothProgressRef.current = THREE.MathUtils.lerp(
      smoothProgressRef.current,
      scrollProgressRef.current,
      delta * 5.0
    );
    const p = smoothProgressRef.current;

    // Slow continuous rotation of the whole glass assembly across the scroll
    if (stageRef.current) {
      stageRef.current.rotation.y = p * Math.PI * 1.9 + 0.18;
      stageRef.current.rotation.x = Math.sin(p * Math.PI) * 0.09;
      stageRef.current.position.y = -0.05 + smoothstep(0.0, 0.2, p) * 0.04;
    }

    // STEP 1 (0.18 -> 0.44): Ice drops in and settles
    const ice1T = easeOutBounceSoft(smoothstep(0.16, 0.36, p));
    const ice2T = easeOutBounceSoft(smoothstep(0.24, 0.44, p));

    // Once liquid rises, ice floats gently upward slightly
    const floatLift = smoothstep(0.46, 0.78, p) * 0.36;

    if (ice1Ref.current) {
      ice1Ref.current.visible = p > 0.14;
      ice1Ref.current.position.y = THREE.MathUtils.lerp(3.2, 0.56 + floatLift, ice1T);
      ice1Ref.current.rotation.x = THREE.MathUtils.lerp(0.9, 0.22, ice1T);
      ice1Ref.current.rotation.z = THREE.MathUtils.lerp(-0.5, 0.18, ice1T);
      ice1Ref.current.scale.setScalar(0.44 * smoothstep(0.14, 0.2, p));
    }

    if (ice2Ref.current) {
      ice2Ref.current.visible = p > 0.22;
      ice2Ref.current.position.y = THREE.MathUtils.lerp(3.4, 0.58 + floatLift * 0.92, ice2T);
      ice2Ref.current.rotation.x = THREE.MathUtils.lerp(-0.8, -0.22, ice2T);
      ice2Ref.current.rotation.z = THREE.MathUtils.lerp(0.6, -0.28, ice2T);
      ice2Ref.current.scale.setScalar(0.39 * smoothstep(0.22, 0.28, p));
    }

    // STEP 2 (0.45 -> 0.76): Amber rum pours in & rises smoothly
    const fillT = smoothstep(0.46, 0.76, p);
    if (liquidGroupRef.current) {
      liquidGroupRef.current.visible = fillT > 0.01;
      // Scale Y from the bottom floor of the glass (y=0.30)
      const sy = Math.max(0.01, fillT);
      liquidGroupRef.current.scale.set(1, sy, 1);
      liquidGroupRef.current.position.y = 0.3 * (1 - sy);
    }

    // Thin graceful pour stream visible only while rum is actively filling
    if (pourStreamRef.current) {
      const streamActive = smoothstep(0.44, 0.5, p) * (1 - smoothstep(0.7, 0.77, p));
      pourStreamRef.current.visible = streamActive > 0.02;
      pourStreamRef.current.scale.set(streamActive, 1, streamActive);
    }

    // STEP 3 (0.76 -> 1.0): Peeled lemon rotates in and lands beside the glass
    const lemonT = smoothstep(0.74, 0.98, p);
    if (lemonRef.current) {
      lemonRef.current.visible = lemonT > 0.01;
      const eased = 1 - Math.pow(1 - lemonT, 3);
      lemonRef.current.position.x = THREE.MathUtils.lerp(2.7, 1.08, eased);
      lemonRef.current.position.y = THREE.MathUtils.lerp(1.9, -0.76, eased);
      lemonRef.current.position.z = THREE.MathUtils.lerp(-0.4, 0.42, eased);
      lemonRef.current.rotation.y = THREE.MathUtils.lerp(-Math.PI * 2.2, -0.42, eased);
      lemonRef.current.rotation.x = THREE.MathUtils.lerp(1.1, 0.16, eased);
      lemonRef.current.rotation.z = THREE.MathUtils.lerp(-0.6, 0.08, eased);
      lemonRef.current.scale.setScalar(0.96 * smoothstep(0.74, 0.84, p));
    }
  });

  return (
    <>
      <color attach="background" args={["#0a0908"]} />
      <ambientLight intensity={0.34} color="#fff7ec" />
      <directionalLight
        position={[5, 6, 4]}
        intensity={2.6}
        color="#fff3df"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-5, 2, -3]} intensity={1.15} color="#f3c98b" />
      <pointLight position={[0, 3, -2]} intensity={12} color="#ffffff" distance={10} decay={2} />

      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={3.5}
          color="#ffffff"
          position={[5, 4, 4]}
          rotation={[0, -Math.PI / 4, 0]}
          scale={[5, 9, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.9}
          color="#f4d7a4"
          position={[-5, 2, -1]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[4, 8, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.25}
          color="#fff4e0"
          position={[0, 6, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={7}
        />
      </Environment>

      {/* Glass assembly (stays centered and rotates smoothly) */}
      <group ref={stageRef} position={[0, -0.05, 0]} scale={1.18}>
        <group position={[0, -0.92, 0]}>
          {/* Amber rum liquid rising from the base */}
          <group ref={liquidGroupRef} visible={false}>
            <mesh geometry={liquidGeo} renderOrder={1}>
              <meshPhysicalMaterial
                color="#8c3910"
                roughness={0.05}
                metalness={0.02}
                transmission={0.62}
                thickness={1.65}
                ior={1.35}
                attenuationColor="#5c1f05"
                attenuationDistance={0.78}
                transparent
                opacity={0.96}
              />
            </mesh>
          </group>

          {/* Graceful thin pour stream during Step 2 */}
          <mesh ref={pourStreamRef} position={[0.04, 2.2, 0]} visible={false} renderOrder={2}>
            <cylinderGeometry args={[0.028, 0.048, 3.1, 16]} />
            <meshPhysicalMaterial
              color="#a84814"
              roughness={0.06}
              transmission={0.55}
              transparent
              opacity={0.85}
            />
          </mesh>

          {/* Two rounded hand-cut clear ice cubes dropping in Step 1 */}
          <mesh
            ref={ice1Ref}
            geometry={iceGeo}
            position={[-0.14, 3.2, -0.04]}
            castShadow
            visible={false}
            renderOrder={2}
          >
            <meshPhysicalMaterial
              color="#f2f7fa"
              roughness={0.1}
              transmission={0.9}
              thickness={0.8}
              ior={1.31}
              transparent
              opacity={0.74}
            />
          </mesh>
          <mesh
            ref={ice2Ref}
            geometry={iceGeo}
            position={[0.19, 3.4, 0.12]}
            castShadow
            visible={false}
            renderOrder={2}
          >
            <meshPhysicalMaterial
              color="#f2f7fa"
              roughness={0.12}
              transmission={0.9}
              thickness={0.7}
              ior={1.31}
              transparent
              opacity={0.72}
            />
          </mesh>

          {/* Heavy sculpted crystal rum glass */}
          <mesh geometry={glassGeo} castShadow receiveShadow renderOrder={3}>
            <meshPhysicalMaterial
              color="#ffffff"
              roughness={0.03}
              metalness={0.02}
              transmission={0.95}
              thickness={0.36}
              ior={1.52}
              reflectivity={0.96}
              clearcoat={1}
              clearcoatRoughness={0.03}
              envMapIntensity={1.5}
              transparent
              opacity={0.42}
              depthWrite={false}
            />
          </mesh>
        </group>
      </group>

      {/* Scanned CC0 peeled lemon entering in Step 3 */}
      <PeeledLemon groupRef={lemonRef} />

      <ContactShadows
        position={[0, -1.2, 0]}
        opacity={0.5}
        scale={7}
        blur={2.5}
        far={3.5}
        color="#000000"
      />
    </>
  );
}

useGLTF.preload("/models/lemon/lemon.gltf");

export function HeroDrinkScene({
  scrollProgressRef,
}: {
  scrollProgressRef: React.MutableRefObject<number>;
}) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 h-screen w-screen">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.08, 0.42, 5.1], fov: 32 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <DeconstructedDrink scrollProgressRef={scrollProgressRef} />
        </Suspense>
      </Canvas>
    </div>
  );
}
