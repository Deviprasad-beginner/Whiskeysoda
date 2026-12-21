"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { GarnishOption, GlassType } from "@/engine/types";
import {
  createGlassGeometry,
  createLiquidGeometry,
  getGlassDimensions,
  getInnerRadiusAt,
} from "./glassGeometry";
import { createCondensationTexture } from "./proceduralTextures";
import { GarnishMesh } from "./GarnishMesh";

export interface DrinkGlassProps {
  glassType: GlassType;
  liquidColor: string;
  fillLevel: number;
  bubbleIntensity: number;
  withIce: boolean;
  garnish: GarnishOption;
  pourColor?: string;
  pourTrigger?: number;
  position?: [number, number, number];
  scale?: number;
  idleRotate?: boolean;
  /** If true, places glass base directly at position[1] (resting on a table!) */
  grounded?: boolean;
}

const BUBBLE_COUNT = 64;

interface BubbleSeed {
  angle: number;
  radiusFrac: number;
  speed: number;
  offset: number;
  size: number;
}

function makeBubbleSeeds(): BubbleSeed[] {
  const seeds: BubbleSeed[] = [];
  for (let i = 0; i < BUBBLE_COUNT; i++) {
    seeds.push({
      angle: ((i * 137.5) % 360) * (Math.PI / 180),
      radiusFrac: 0.14 + ((i * 29) % 72) / 100,
      speed: 0.32 + ((i * 17) % 45) / 100,
      offset: (i * 0.19) % 1,
      size: 0.011 + ((i * 11) % 17) / 1000,
    });
  }
  return seeds;
}

const BUBBLE_SEEDS = makeBubbleSeeds();

export function DrinkGlass({
  glassType,
  liquidColor,
  fillLevel,
  bubbleIntensity,
  withIce,
  garnish,
  pourColor = "#e7f4f8",
  pourTrigger = 0,
  position = [0, 0, 0],
  scale = 1,
  idleRotate = false,
  grounded = false,
}: DrinkGlassProps) {
  const rootRef = useRef<THREE.Group>(null);
  const liquidMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const surfaceRef = useRef<THREE.Mesh>(null);
  const bubblesRef = useRef<THREE.InstancedMesh>(null);
  const iceGroupRef = useRef<THREE.Group>(null);
  const pourRef = useRef<THREE.Mesh>(null);

  const currentColorRef = useRef(new THREE.Color(liquidColor));
  const targetColorRef = useRef(new THREE.Color(liquidColor));
  const pourTimerRef = useRef(0);
  const lastTriggerRef = useRef(pourTrigger);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const glassGeo = useMemo(() => createGlassGeometry(glassType), [glassType]);
  const liquidGeo = useMemo(
    () => createLiquidGeometry(glassType, fillLevel),
    [glassType, fillLevel]
  );
  // Smooth rounded hand-carved ice geometry (zero sharp CAD corners!)
  const iceGeo = useMemo(() => new RoundedBoxGeometry(1, 0.92, 0.96, 4, 0.18), []);
  const condensationBump = useMemo(() => createCondensationTexture(), []);

  useEffect(() => {
    targetColorRef.current.set(liquidColor);
  }, [liquidColor]);

  useEffect(() => {
    if (pourTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = pourTrigger;
      pourTimerRef.current = 1.0;
    }
  }, [pourTrigger]);

  useEffect(() => {
    return () => {
      glassGeo.dispose();
    };
  }, [glassGeo]);

  useEffect(() => {
    return () => {
      liquidGeo.dispose();
    };
  }, [liquidGeo]);

  useEffect(() => {
    return () => {
      iceGeo.dispose();
      condensationBump.dispose();
    };
  }, [iceGeo, condensationBump]);

  const dims = getGlassDimensions(glassType);
  const liquidTopY =
    dims.liquidBottomY +
    (dims.liquidTopY - dims.liquidBottomY) * Math.max(0.08, Math.min(0.95, fillLevel));
  const surfaceRadius = Math.max(0.12, getInnerRadiusAt(glassType, fillLevel) - 0.045);

  const iceLayout = useMemo(() => {
    if (glassType === "highball") {
      return [
        { pos: [0.09, 0, -0.05] as const, rot: [0.28, 0.4, 0.14] as const, s: 0.34, depth: 0.22 },
        { pos: [-0.09, 0, 0.09] as const, rot: [-0.2, 0.88, 0.25] as const, s: 0.32, depth: 0.56 },
        { pos: [0.02, 0, 0.03] as const, rot: [0.35, 0.2, -0.24] as const, s: 0.31, depth: 0.94 },
      ];
    }
    if (glassType === "wine") {
      return [
        { pos: [0.1, 0, -0.04] as const, rot: [0.3, 0.5, 0.12] as const, s: 0.24, depth: 0.18 },
        { pos: [-0.11, 0, 0.06] as const, rot: [-0.22, 0.9, 0.28] as const, s: 0.22, depth: 0.24 },
      ];
    }
    return [
      { pos: [-0.13, 0, -0.04] as const, rot: [0.24, 0.55, 0.2] as const, s: 0.38, depth: 0.19 },
      { pos: [0.16, 0, 0.11] as const, rot: [-0.24, 0.22, -0.3] as const, s: 0.34, depth: 0.26 },
      { pos: [0.02, 0, -0.18] as const, rot: [0.16, 0.95, 0.18] as const, s: 0.28, depth: 0.52 },
    ];
  }, [glassType]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    if (idleRotate && rootRef.current) {
      rootRef.current.rotation.y += delta * 0.12;
    }

    if (liquidMatRef.current) {
      currentColorRef.current.lerp(targetColorRef.current, Math.min(1, delta * 4.5));
      liquidMatRef.current.color.copy(currentColorRef.current);
      liquidMatRef.current.attenuationColor.copy(currentColorRef.current);
    }

    if (surfaceRef.current) {
      const ripple = pourTimerRef.current > 0 ? 1 + pourTimerRef.current * 0.04 : 1;
      surfaceRef.current.position.y =
        liquidTopY + 0.012 + Math.sin(t * 1.9) * 0.005 * (1 + pourTimerRef.current * 2);
      surfaceRef.current.rotation.x = -Math.PI / 2 + Math.sin(t * 1.2) * 0.014;
      surfaceRef.current.rotation.z = Math.cos(t * 0.95) * 0.014;
      surfaceRef.current.scale.set(ripple, ripple, 1);
    }

    if (iceGroupRef.current && withIce) {
      iceGroupRef.current.children.forEach((child, idx) => {
        const cfg = iceLayout[idx];
        if (!cfg) return;
        const targetY = Math.max(dims.liquidBottomY + cfg.s * 0.44, liquidTopY - cfg.depth);
        child.position.y = targetY + Math.sin(t * 1.15 + idx * 2.1) * 0.012;
        child.rotation.x = cfg.rot[0] + Math.sin(t * 0.75 + idx) * 0.03;
        child.rotation.z = cfg.rot[2] + Math.cos(t * 0.65 + idx) * 0.03;
      });
    }

    if (bubblesRef.current) {
      const active = bubbleIntensity > 0.05;
      const visibleCount = active
        ? Math.round(BUBBLE_COUNT * Math.min(1, 0.35 + bubbleIntensity * 0.65))
        : 0;
      const travelHeight = Math.max(0.18, liquidTopY - dims.liquidBottomY - 0.06);

      for (let i = 0; i < BUBBLE_COUNT; i++) {
        if (i >= visibleCount) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          bubblesRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const seed = BUBBLE_SEEDS[i];
        const progress = (t * seed.speed * (0.62 + bubbleIntensity * 0.78) + seed.offset) % 1;
        const y = dims.liquidBottomY + 0.04 + progress * travelHeight;
        const normH =
          (y - dims.liquidBottomY) / Math.max(0.01, dims.liquidTopY - dims.liquidBottomY);
        const maxR = Math.max(0.08, getInnerRadiusAt(glassType, normH) - 0.09);
        const r = seed.radiusFrac * maxR;
        const wobble = Math.sin(t * 4.2 + i) * 0.016;

        dummy.position.set(
          Math.cos(seed.angle) * r + wobble,
          y,
          Math.sin(seed.angle) * r + wobble * 0.5
        );
        const s = seed.size * (0.72 + progress * 0.52) * (0.68 + bubbleIntensity * 0.5);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        bubblesRef.current.setMatrixAt(i, dummy.matrix);
      }
      bubblesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (pourRef.current) {
      if (pourTimerRef.current > 0) {
        pourTimerRef.current = Math.max(0, pourTimerRef.current - delta * 1.15);
        const p = Math.sin(pourTimerRef.current * Math.PI);
        pourRef.current.visible = true;
        pourRef.current.scale.set(0.45 + p * 0.85, 1, 0.45 + p * 0.85);
      } else {
        pourRef.current.visible = false;
      }
    }
  });

  const yOffset = grounded
    ? 0
    : glassType === "highball"
    ? -1.25
    : glassType === "wine"
    ? -1.2
    : -0.9;

  return (
    <group ref={rootRef} position={position} scale={scale}>
      <group position={[0, yOffset, 0]}>
        {/* Liquid body */}
        <mesh geometry={liquidGeo} renderOrder={1}>
          <meshPhysicalMaterial
            ref={liquidMatRef}
            color={liquidColor}
            roughness={0.06}
            metalness={0.03}
            transmission={0.62}
            thickness={1.5}
            ior={1.34}
            attenuationColor={liquidColor}
            attenuationDistance={0.95}
            transparent
            opacity={0.94}
          />
        </mesh>

        {/* Liquid top shimmering meniscus surface */}
        <mesh
          ref={surfaceRef}
          position={[0, liquidTopY + 0.012, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={2}
        >
          <circleGeometry args={[surfaceRadius, 44]} />
          <meshPhysicalMaterial
            color={liquidColor}
            roughness={0.05}
            metalness={0.14}
            transparent
            opacity={0.76}
            envMapIntensity={1.7}
          />
        </mesh>

        {/* Smooth hand-carved rounded ice cubes */}
        {withIce && (
          <group ref={iceGroupRef} renderOrder={2}>
            {iceLayout.map((cfg, i) => (
              <mesh
                key={i}
                geometry={iceGeo}
                scale={cfg.s}
                position={[cfg.pos[0], liquidTopY - cfg.depth, cfg.pos[2]]}
                rotation={cfg.rot}
                castShadow
              >
                <meshPhysicalMaterial
                  color="#f0f8fc"
                  roughness={0.14}
                  metalness={0.02}
                  transmission={0.86}
                  thickness={0.75}
                  ior={1.31}
                  transparent
                  opacity={0.72}
                  envMapIntensity={1.6}
                />
              </mesh>
            ))}
          </group>
        )}

        {/* Instanced CO2 bubbles */}
        <instancedMesh ref={bubblesRef} args={[undefined, undefined, BUBBLE_COUNT]} renderOrder={3}>
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial color="#fff8e8" transparent opacity={0.72} />
        </instancedMesh>

        {/* Outer crystal glass shell with subtle chilled condensation */}
        <mesh geometry={glassGeo} castShadow receiveShadow renderOrder={4}>
          <meshPhysicalMaterial
            color="#fffdf8"
            roughness={withIce ? 0.09 : 0.04}
            metalness={0.02}
            transmission={0.93}
            thickness={0.32}
            ior={1.52}
            reflectivity={0.95}
            clearcoat={1}
            clearcoatRoughness={withIce ? 0.14 : 0.04}
            bumpMap={withIce ? condensationBump : undefined}
            bumpScale={withIce ? 0.008 : 0}
            envMapIntensity={1.4}
            transparent
            opacity={0.44}
            depthWrite={false}
          />
        </mesh>

        {/* Subtle organic rim glass glint */}
        <mesh position={[0, dims.rimY - 0.01, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={5}>
          <torusGeometry args={[dims.rimRadius - 0.015, 0.01, 12, 64]} />
          <meshStandardMaterial
            color="#fff6e6"
            emissive="#f5c675"
            emissiveIntensity={0.14}
            roughness={0.08}
            metalness={0.75}
            transparent
            opacity={0.42}
          />
        </mesh>

        {/* Organic citrus / mint garnish */}
        <GarnishMesh garnish={garnish} glassType={glassType} />

        {/* Animated pour stream */}
        <mesh
          ref={pourRef}
          position={[0.02, liquidTopY + 1.05, 0]}
          visible={false}
          renderOrder={5}
        >
          <cylinderGeometry args={[0.038, 0.062, 2.1, 14]} />
          <meshPhysicalMaterial
            color={pourColor}
            roughness={0.08}
            transmission={0.65}
            transparent
            opacity={0.78}
            emissive={pourColor}
            emissiveIntensity={0.16}
          />
        </mesh>
      </group>
    </group>
  );
}
