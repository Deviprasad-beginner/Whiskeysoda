"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GarnishOption, GlassType } from "@/engine/types";
import { getGlassDimensions } from "./glassGeometry";
import { createCitrusTexture, createRindBumpTexture } from "./proceduralTextures";

interface GarnishMeshProps {
  garnish: GarnishOption;
  glassType: GlassType;
}

function OrganicCitrusWheel({ kind }: { kind: "lemon" | "lime" }) {
  const isLemon = kind === "lemon";
  const pulpTex = useMemo(() => createCitrusTexture(kind), [kind]);
  const rindBump = useMemo(() => createRindBumpTexture(), []);

  useEffect(() => {
    return () => {
      pulpTex.dispose();
      rindBump.dispose();
    };
  }, [pulpTex, rindBump]);

  return (
    <group>
      {/* Dimpled organic outer rind cylinder */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.375, 0.08, 42]} />
        <meshStandardMaterial
          color={isLemon ? "#e6b81e" : "#4b8c24"}
          bumpMap={rindBump}
          bumpScale={0.018}
          roughness={0.58}
          metalness={0.02}
        />
      </mesh>

      {/* Top juicy vesicle face */}
      <mesh position={[0, 0.041, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.378, 42]} />
        <meshPhysicalMaterial
          map={pulpTex}
          roughness={0.2}
          clearcoat={0.55}
          clearcoatRoughness={0.18}
        />
      </mesh>

      {/* Bottom juicy vesicle face */}
      <mesh position={[0, -0.041, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.374, 42]} />
        <meshPhysicalMaterial
          map={pulpTex}
          roughness={0.22}
          clearcoat={0.5}
          clearcoatRoughness={0.2}
        />
      </mesh>
    </group>
  );
}

export function GarnishMesh({ garnish, glassType }: GarnishMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const rindBump = useMemo(() => createRindBumpTexture(), []);
  const dims = getGlassDimensions(glassType);

  useEffect(() => {
    return () => {
      rindBump.dispose();
    };
  }, [rindBump]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.rotation.z =
      (garnish.kind === "lemon" || garnish.kind === "lime" ? -0.42 : -0.18) +
      Math.sin(t * 0.9) * 0.018;
  });

  if (garnish.kind === "none") return null;

  const xPos = dims.rimRadius - 0.05;
  const yPos = dims.rimY + 0.01;

  if (garnish.kind === "lemon") {
    return (
      <group
        ref={groupRef}
        position={[xPos, yPos + 0.06, 0.06]}
        rotation={[0.28, 0.38, -0.42]}
      >
        <OrganicCitrusWheel kind="lemon" />
      </group>
    );
  }

  if (garnish.kind === "lime") {
    return (
      <group
        ref={groupRef}
        position={[xPos, yPos + 0.04, 0.06]}
        rotation={[0.28, 0.38, -0.42]}
        scale={0.85}
      >
        <OrganicCitrusWheel kind="lime" />
      </group>
    );
  }

  if (garnish.kind === "orange") {
    return (
      <group
        ref={groupRef}
        position={[xPos - 0.02, yPos + 0.04, 0.1]}
        rotation={[0.32, 0.72, -0.22]}
      >
        <mesh castShadow>
          <torusGeometry args={[0.22, 0.044, 18, 44, Math.PI * 1.38]} />
          <meshStandardMaterial
            color="#de6c12"
            bumpMap={rindBump}
            bumpScale={0.02}
            roughness={0.48}
          />
        </mesh>
        <mesh position={[0.15, -0.04, 0.05]} rotation={[0.42, 0.18, 0.92]}>
          <torusGeometry args={[0.14, 0.032, 14, 34, Math.PI * 0.95]} />
          <meshStandardMaterial
            color="#eb821e"
            bumpMap={rindBump}
            bumpScale={0.016}
            roughness={0.5}
          />
        </mesh>
      </group>
    );
  }

  // Organic mint sprig
  return (
    <group
      ref={groupRef}
      position={[xPos - 0.16, yPos - 0.02, 0.12]}
      rotation={[0.2, 0.3, -0.25]}
    >
      <mesh position={[0, -0.1, 0]} rotation={[0, 0, -0.2]}>
        <cylinderGeometry args={[0.014, 0.018, 0.55, 10]} />
        <meshStandardMaterial color="#276934" roughness={0.68} />
      </mesh>
      {[
        { pos: [0.08, 0.14, 0.05] as const, rot: [0.5, 0.3, -0.6] as const, s: 1.0 },
        { pos: [-0.09, 0.11, -0.03] as const, rot: [-0.3, -0.4, 0.65] as const, s: 0.92 },
        { pos: [0.02, 0.22, -0.05] as const, rot: [0.25, 0.9, -0.2] as const, s: 0.85 },
        { pos: [-0.05, -0.02, 0.09] as const, rot: [0.7, -0.3, 0.5] as const, s: 0.78 },
      ].map((leaf, idx) => (
        <mesh
          key={idx}
          position={leaf.pos}
          rotation={leaf.rot}
          scale={[leaf.s * 0.62, leaf.s * 1.12, leaf.s * 0.09]}
          castShadow
        >
          <sphereGeometry args={[0.14, 16, 14]} />
          <meshStandardMaterial color="#318a46" roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}
