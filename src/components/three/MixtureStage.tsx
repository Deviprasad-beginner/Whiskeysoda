"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import type { ComputedMix } from "@/engine/types";
import { DrinkGlass } from "./DrinkGlass";

interface MixtureStageProps {
  mix: ComputedMix;
  pourVersion: number;
}

export function MixtureStage({ mix, pourVersion }: MixtureStageProps) {
  return (
    <div className="relative h-full w-full min-h-[380px] bg-[#0a0908]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.2, 0.55, 4.9], fov: 32 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <color attach="background" args={["#0a0908"]} />
          <ambientLight intensity={0.38} color="#fff7ec" />
          <directionalLight
            position={[5, 6, 4]}
            intensity={2.6}
            color="#fff3df"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <directionalLight position={[-5, 2, -3]} intensity={1.15} color="#f3c98b" />
          <pointLight
            position={[0, 3.2, -2]}
            intensity={12}
            color="#ffffff"
            distance={10}
            decay={2}
          />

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
              intensity={1.2}
              color="#fff4e0"
              position={[0, 6, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={7}
            />
          </Environment>

          <DrinkGlass
            glassType={mix.glassType}
            liquidColor={mix.blendedColor}
            fillLevel={mix.fillLevel}
            bubbleIntensity={mix.bubbleIntensity}
            withIce={mix.withIce}
            garnish={mix.garnish}
            pourColor={mix.mixer.isNeat ? mix.base.color : mix.mixer.color}
            pourTrigger={pourVersion}
            scale={1.18}
            position={[0, -1.05, 0]}
            grounded
          />

          <ContactShadows
            position={[0, -1.05, 0]}
            opacity={0.54}
            scale={6.5}
            blur={2.4}
            far={3.5}
            color="#000000"
          />

          <OrbitControls
            enablePan={false}
            enableZoom={true}
            minDistance={3.2}
            maxDistance={7.2}
            minPolarAngle={Math.PI * 0.22}
            maxPolarAngle={Math.PI * 0.52}
            autoRotate
            autoRotateSpeed={0.32}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
