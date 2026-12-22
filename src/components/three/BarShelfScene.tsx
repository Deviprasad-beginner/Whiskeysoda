"use client";

import { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { BASE_BEVERAGES } from "@/engine/catalog";
import type { BaseBeverage, BeverageCategory } from "@/engine/types";
import { BarBottle } from "./BarBottle";

interface BarShelfSceneProps {
  activeCategory: BeverageCategory | "all";
  selectedBaseId: string;
  onSelect: (id: string) => void;
  onHover?: (base: BaseBeverage | null) => void;
}

const WHISKIES = BASE_BEVERAGES.filter((b) => b.category === "whisky");
const RUMS = BASE_BEVERAGES.filter((b) => b.category === "rum");
const VODKAS = BASE_BEVERAGES.filter((b) => b.category === "vodka");

function ShelfPlank({ y, width }: { y: number; width: number }) {
  return (
    <group position={[0, y, 0]}>
      {/* Dark walnut shelf board */}
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <boxGeometry args={[width, 0.12, 1.05]} />
        <meshStandardMaterial color="#1f140c" roughness={0.48} metalness={0.08} />
      </mesh>
      {/* Subtle warm LED strip glowing along the back edge */}
      <mesh position={[0, 0.012, -0.44]}>
        <boxGeometry args={[width - 0.16, 0.022, 0.04]} />
        <meshBasicMaterial color="#f5b864" transparent opacity={0.62} />
      </mesh>
      {/* Brass front trim hairline */}
      <mesh position={[0, -0.06, 0.53]}>
        <boxGeometry args={[width, 0.016, 0.015]} />
        <meshStandardMaterial color="#b58842" roughness={0.3} metalness={0.82} />
      </mesh>
    </group>
  );
}

function ShelfRig({
  activeCategory,
  selectedBaseId,
  onSelect,
  onHover,
}: BarShelfSceneProps) {
  const cameraTargetPos = useRef(new THREE.Vector3(0, 0.25, 7.6));
  const lookTarget = useRef(new THREE.Vector3(0, 0.15, 0));
  const currentLook = useRef(new THREE.Vector3(0, 0.15, 0));

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    // Smooth camera focus when filtering categories
    if (activeCategory === "whisky") {
      cameraTargetPos.current.set(0, 1.95, 5.15);
      lookTarget.current.set(0, 1.85, 0);
    } else if (activeCategory === "rum") {
      cameraTargetPos.current.set(0, 0.25, 5.15);
      lookTarget.current.set(0, 0.15, 0);
    } else if (activeCategory === "vodka") {
      cameraTargetPos.current.set(0, -1.55, 4.95);
      lookTarget.current.set(0, -1.65, 0);
    } else {
      cameraTargetPos.current.set(0, 0.2, 7.65);
      lookTarget.current.set(0, 0.1, 0);
    }

    // Gentle pointer parallax
    const px = state.pointer.x * 0.42;
    const py = state.pointer.y * 0.22;

    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      cameraTargetPos.current.x + px,
      delta * 3.2
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      cameraTargetPos.current.y + py,
      delta * 3.2
    );
    state.camera.position.z = THREE.MathUtils.lerp(
      state.camera.position.z,
      cameraTargetPos.current.z,
      delta * 3.2
    );

    currentLook.current.lerp(lookTarget.current, delta * 3.2);
    state.camera.lookAt(currentLook.current);
  });

  const renderRow = (list: BaseBeverage[], y: number, spacing: number) => {
    const startX = -((list.length - 1) * spacing) / 2;
    return list.map((base, idx) => (
      <BarBottle
        key={base.id}
        base={base}
        position={[startX + idx * spacing, y, 0.05]}
        selected={base.id === selectedBaseId}
        onSelect={onSelect}
        onHover={onHover}
      />
    ));
  };

  return (
    <>
      <ambientLight intensity={0.48} color="#ffe7c7" />
      <directionalLight
        position={[4, 6, 6]}
        intensity={2.4}
        color="#fff0d4"
        castShadow
      />
      <directionalLight position={[-5, 2, 3]} intensity={1.1} color="#f5a642" />
      <pointLight position={[0, 1.5, -1.2]} intensity={20} color="#f3b25a" distance={10} decay={2} />
      <pointLight position={[0, -1.2, -1.2]} intensity={18} color="#e8a64c" distance={10} decay={2} />

      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={3.0}
          color="#fff4e0"
          position={[4, 4, 5]}
          rotation={[0, -Math.PI / 6, 0]}
          scale={[6, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#f59e0b"
          position={[-5, 2, -2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[5, 8, 1]}
        />
      </Environment>

      {/* Top Tier — Whisky (6 bottles) */}
      <ShelfPlank y={1.32} width={5.6} />
      {renderRow(WHISKIES, 1.32, 0.88)}

      {/* Middle Tier — Rum (6 bottles) */}
      <ShelfPlank y={-0.46} width={5.6} />
      {renderRow(RUMS, -0.46, 0.88)}

      {/* Bottom Tier — Vodka (5 bottles) */}
      <ShelfPlank y={-2.24} width={5.0} />
      {renderRow(VODKAS, -2.24, 0.92)}
    </>
  );
}

export function BarShelfScene(props: BarShelfSceneProps) {
  return (
    <div className="relative h-full w-full min-h-[460px] overflow-hidden bg-[#120c07]">
      {/* Moody speakeasy bar backdrop */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-70"
        style={{ backgroundImage: "url('/images/bar-bg.jpg')" }}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(20,13,7,0.16)_0%,rgba(9,7,5,0.82)_82%,rgba(5,4,3,0.96)_100%)]" />

      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 0.2, 7.65], fov: 36 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        className="relative z-10"
      >
        <Suspense fallback={null}>
          <ShelfRig {...props} />
        </Suspense>
      </Canvas>
    </div>
  );
}
