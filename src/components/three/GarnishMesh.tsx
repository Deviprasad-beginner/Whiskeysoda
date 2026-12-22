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

/**
 * Minimalist garnish mesh that glides down quietly onto the glass rim
 * whenever the user selects Lemon, Lime, Orange, or Mint.
 */
export function GarnishMesh({ garnish, glassType }: GarnishMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const entryProgressRef = useRef(0);
  const rindBump = useMemo(() => createRindBumpTexture(), []);
  const dims = getGlassDimensions(glassType);

  const isWheel = garnish.kind === "lemon" || garnish.kind === "lime";
  const basePos = useMemo<[number, number, number]>(() => {
    const x = dims.rimRadius - 0.05;
    const y = dims.rimY + 0.01;
    if (garnish.kind === "lemon") return [x, y + 0.06, 0.06];
    if (garnish.kind === "lime") return [x, y + 0.04, 0.06];
    if (garnish.kind === "orange") return [x - 0.02, y + 0.04, 0.1];
    return [x - 0.16, y - 0.02, 0.12];
  }, [dims.rimRadius, dims.rimY, garnish.kind]);

  const baseRotZ = isWheel ? -0.42 : -0.22;
  const baseScale = garnish.kind === "lime" ? 0.85 : 1;

  // Restart calm entrance glide whenever the garnish changes
  useEffect(() => {
    entryProgressRef.current = 0;
  }, [garnish.kind, glassType]);

  useEffect(() => {
    return () => {
      rindBump.dispose();
    };
  }, [rindBump]);

  useFrame((state, rawDelta) => {
    if (!groupRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    // Smooth cubic ease-out drop from just above the rim
    entryProgressRef.current = Math.min(1, entryProgressRef.current + delta * 1.9);
    const e = 1 - Math.pow(1 - entryProgressRef.current, 3);

    groupRef.current.position.set(
      basePos[0],
      basePos[1] + (1 - e) * 0.62,
      basePos[2]
    );
    groupRef.current.rotation.z =
      baseRotZ + (1 - e) * 0.34 + Math.sin(t * 0.75) * 0.012;
    groupRef.current.scale.setScalar(baseScale * (0.72 + e * 0.28));
  });

  if (garnish.kind === "none") return null;

  if (garnish.kind === "lemon") {
    return (
      <group
        ref={groupRef}
        position={[basePos[0], basePos[1] + 0.62, basePos[2]]}
        rotation={[0.28, 0.38, baseRotZ + 0.34]}
        scale={0.72}
      >
        <OrganicCitrusWheel kind="lemon" />
      </group>
    );
  }

  if (garnish.kind === "lime") {
    return (
      <group
        ref={groupRef}
        position={[basePos[0], basePos[1] + 0.62, basePos[2]]}
        rotation={[0.28, 0.38, baseRotZ + 0.34]}
        scale={0.62}
      >
        <OrganicCitrusWheel kind="lime" />
      </group>
    );
  }

  if (garnish.kind === "orange") {
    return (
      <group
        ref={groupRef}
        position={[basePos[0], basePos[1] + 0.62, basePos[2]]}
        rotation={[0.32, 0.72, baseRotZ + 0.34]}
        scale={0.72}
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
      position={[basePos[0], basePos[1] + 0.62, basePos[2]]}
      rotation={[0.2, 0.3, baseRotZ + 0.34]}
      scale={0.72}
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
