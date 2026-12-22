"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
} from "@react-three/drei";
import type { ComputedMix } from "@/engine/types";
import { BarBottle } from "./BarBottle";
import { DrinkGlass } from "./DrinkGlass";

interface MixtureStageProps {
  mix: ComputedMix;
  pourVersion: number;
  pourKind?: "reset" | "top";
  selectedInspect?: "bottle" | "glass" | null;
  onSelectBottle?: () => void;
  onSelectGlass?: () => void;
}

export function MixtureStage({
  mix,
  pourVersion,
  pourKind = "reset",
  selectedInspect = null,
  onSelectBottle,
  onSelectGlass,
}: MixtureStageProps) {
  // Real-world proportions: a 700 ml bottle towers gracefully beside a rocks/highball glass
  const glassY = -1.35;
  const glassScale =
    mix.glassType === "highball"
      ? 0.62
      : mix.glassType === "wine"
      ? 0.72
      : 0.68;
  const baseFillFraction = mix.mixer.isNeat
    ? 1
    : mix.baseMl / Math.max(1, mix.baseMl + mix.mixerMl);

  return (
    <div className="relative h-full w-full min-h-[380px] overflow-hidden bg-[#120c07]">
      {/* Photorealistic moody bar backdrop */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-85"
        style={{ backgroundImage: "url('/images/bar-bg.jpg')" }}
      />
      {/* Subtle warm vignette to frame the crystal glass crisply */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(18,12,7,0.12)_0%,rgba(10,8,6,0.72)_78%,rgba(6,5,4,0.92)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#090705]/85 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#090705]/90 to-transparent" />

      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [-0.08, 0.92, 6.3], fov: 32 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        className="relative z-10"
      >
        <Suspense fallback={null}>
          {/* Warm speakeasy studio lighting */}
          <ambientLight intensity={0.48} color="#ffe8c8" />
          <directionalLight
            position={[4, 6, 5]}
            intensity={2.8}
            color="#fff0d4"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <directionalLight
            position={[-4.5, 2.5, -2]}
            intensity={1.55}
            color="#f5a642"
          />
          <pointLight
            position={[0.2, 2.8, 2.2]}
            intensity={18}
            color="#ffdfa8"
            distance={10}
            decay={2}
          />
          <pointLight
            position={[-1.5, 0.4, -2.2]}
            intensity={24}
            color="#e88a2a"
            distance={8}
            decay={2}
          />

          <Environment resolution={256} frames={1}>
            <Lightformer
              form="rect"
              intensity={3.8}
              color="#fff5e0"
              position={[5, 4, 4]}
              rotation={[0, -Math.PI / 4, 0]}
              scale={[5, 9, 1]}
            />
            <Lightformer
              form="rect"
              intensity={2.6}
              color="#f59e0b"
              position={[-5, 2, -1]}
              rotation={[0, Math.PI / 2, 0]}
              scale={[4, 8, 1]}
            />
            <Lightformer
              form="ring"
              intensity={1.6}
              color="#fde68a"
              position={[0, 6, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={7}
            />
            <Lightformer
              form="rect"
              intensity={1.2}
              color="#472811"
              position={[0, -3, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[10, 10, 1]}
            />
          </Environment>

          {/* Selected bottle standing quietly beside the glass at realistic scale */}
          <group position={[-0.86, glassY, -0.1]} rotation={[0, 0.34, 0]} scale={1.72}>
            <BarBottle
              base={mix.base}
              position={[0, 0, 0]}
              selected={selectedInspect === "bottle"}
              onSelect={() => onSelectBottle?.()}
            />
          </group>

          {/* Grounded live interactive drink glass */}
          <DrinkGlass
            glassType={mix.glassType}
            liquidColor={mix.blendedColor}
            fillLevel={mix.fillLevel}
            bubbleIntensity={mix.bubbleIntensity}
            withIce={mix.withIce}
            iceStyle={mix.iceStyle}
            garnish={mix.garnish}
            pourColor={mix.mixer.isNeat ? mix.base.color : mix.mixer.color}
            pourTrigger={pourVersion}
            pourKind={pourKind}
            baseFillFraction={baseFillFraction}
            scale={glassScale}
            position={[0.42, glassY, 0.14]}
            grounded
            onClick={onSelectGlass}
          />

          {/* Subtle dark walnut bar coaster plane scaled cleanly to the glass */}
          <mesh
            position={[0.42, glassY - 0.008, 0.14]}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
          >
            <circleGeometry args={[0.78, 56]} />
            <meshPhysicalMaterial
              color="#22150c"
              roughness={0.34}
              metalness={0.1}
              clearcoat={0.45}
              clearcoatRoughness={0.3}
              transparent
              opacity={0.78}
            />
          </mesh>

          <ContactShadows
            position={[-0.18, glassY + 0.002, 0]}
            opacity={0.68}
            scale={6.0}
            blur={2.1}
            far={3.5}
            color="#000000"
          />

          <OrbitControls
            enablePan={false}
            enableZoom={true}
            minDistance={4.0}
            maxDistance={8.5}
            minPolarAngle={Math.PI * 0.22}
            maxPolarAngle={Math.PI * 0.5}
            autoRotate
            autoRotateSpeed={0.3}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
