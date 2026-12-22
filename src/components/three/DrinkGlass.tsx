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
  pourKind?: "reset" | "top";
  /** Fraction (0..1) of target fillLevel representing the base spirit already in the glass */
  baseFillFraction?: number;
  position?: [number, number, number];
  scale?: number;
  idleRotate?: boolean;
  grounded?: boolean;
}

const BUBBLE_COUNT = 86;
const DROPLET_COUNT = 22;

interface BubbleSeed {
  angle: number;
  radiusFrac: number;
  speed: number;
  offset: number;
  size: number;
}

interface DropletState {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  size: number;
}

function makeBubbleSeeds(): BubbleSeed[] {
  const seeds: BubbleSeed[] = [];
  for (let i = 0; i < BUBBLE_COUNT; i++) {
    seeds.push({
      angle: ((i * 137.5) % 360) * (Math.PI / 180),
      radiusFrac: 0.12 + ((i * 29) % 78) / 100,
      speed: 0.3 + ((i * 17) % 48) / 100,
      offset: (i * 0.19) % 1,
      size: 0.01 + ((i * 11) % 17) / 1000,
    });
  }
  return seeds;
}

function makeInitialDroplets(): DropletState[] {
  return Array.from({ length: DROPLET_COUNT }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    size: 0.024,
  }));
}

const BUBBLE_SEEDS = makeBubbleSeeds();

function createTaperedPourGeometry(
  mouthX: number,
  mouthY: number,
  hitX: number,
  hitY: number
): THREE.BufferGeometry {
  const segs = 24;
  const radialSegs = 12;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(mouthX, mouthY, 0.02),
    new THREE.Vector3(mouthX * 0.52, mouthY - 0.18, 0.015),
    new THREE.Vector3(hitX + 0.08, (mouthY + hitY) * 0.54, 0.01),
    new THREE.Vector3(hitX, hitY, 0),
  ]);

  const tube = new THREE.TubeGeometry(curve, segs, 0.044, radialSegs, false);
  const pos = tube.attributes.position as THREE.BufferAttribute;
  const center = new THREE.Vector3();

  // Apply natural gravity taper (thicker at bottle lip, sleek & narrow at impact)
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, center);
    const taper = 1.0 - t * 0.52;
    for (let j = 0; j <= radialSegs; j++) {
      const idx = i * (radialSegs + 1) + j;
      if (idx >= pos.count) continue;
      const vx = pos.getX(idx) - center.x;
      const vy = pos.getY(idx) - center.y;
      const vz = pos.getZ(idx) - center.z;
      pos.setXYZ(
        idx,
        center.x + vx * taper,
        center.y + vy * taper,
        center.z + vz * taper
      );
    }
  }
  pos.needsUpdate = true;
  tube.computeVertexNormals();
  return tube;
}

export function DrinkGlass({
  glassType,
  liquidColor,
  fillLevel,
  bubbleIntensity,
  withIce,
  garnish,
  pourColor = "#e7f4f8",
  pourTrigger = 0,
  pourKind = "reset",
  baseFillFraction = 0.45,
  position = [0, 0, 0],
  scale = 1,
  idleRotate = false,
  grounded = false,
}: DrinkGlassProps) {
  const rootRef = useRef<THREE.Group>(null);
  const liquidGroupRef = useRef<THREE.Group>(null);
  const liquidMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const surfaceRef = useRef<THREE.Mesh>(null);
  const foamRef = useRef<THREE.Mesh>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const bubblesRef = useRef<THREE.InstancedMesh>(null);
  const dropletsRef = useRef<THREE.InstancedMesh>(null);
  const iceGroupRef = useRef<THREE.Group>(null);
  const pourStreamRef = useRef<THREE.Mesh>(null);
  const pourBottleRef = useRef<THREE.Group>(null);
  const baseGlowRef = useRef<THREE.MeshBasicMaterial>(null);

  const currentColorRef = useRef(new THREE.Color(liquidColor));
  const targetColorRef = useRef(new THREE.Color(liquidColor));
  const pourTimeRef = useRef(0); // counts down from 2.2s -> 0
  const fillProgressRef = useRef(1); // 0 = empty glass, 1 = target fillLevel
  const foamLevelRef = useRef(0);
  const lastTriggerRef = useRef(pourTrigger);
  const dropletsStateRef = useRef<DropletState[]>(makeInitialDroplets());
  const spawnAccumRef = useRef(0);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const glassGeo = useMemo(() => createGlassGeometry(glassType), [glassType]);
  const liquidGeo = useMemo(
    () => createLiquidGeometry(glassType, fillLevel),
    [glassType, fillLevel]
  );

  const dims = getGlassDimensions(glassType);
  const liquidTopY =
    dims.liquidBottomY +
    (dims.liquidTopY - dims.liquidBottomY) *
      Math.max(0.08, Math.min(0.95, fillLevel));
  const surfaceRadius = Math.max(
    0.12,
    getInnerRadiusAt(glassType, fillLevel) - 0.032
  );

  const bottleMouthX = 0.72;
  const bottleMouthY = dims.rimY + 0.92;
  const pourGeo = useMemo(
    () => createTaperedPourGeometry(bottleMouthX, bottleMouthY, 0.02, liquidTopY + 0.02),
    [bottleMouthX, bottleMouthY, liquidTopY]
  );

  const iceGeo = useMemo(
    () => new RoundedBoxGeometry(1, 0.9, 0.96, 5, 0.22),
    []
  );
  const condensationBump = useMemo(() => createCondensationTexture(), []);

  useEffect(() => {
    targetColorRef.current.set(liquidColor);
  }, [liquidColor]);

  useEffect(() => {
    if (pourTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = pourTrigger;
      pourTimeRef.current = 2.2;
      if (pourKind === "top") {
        // Keep base spirit in the glass and only top up with mixer!
        fillProgressRef.current = Math.min(0.92, Math.max(0.28, baseFillFraction));
      } else {
        // Switching base spirit or hitting Pour starts fresh from empty!
        fillProgressRef.current = 0;
        foamLevelRef.current = 0;
      }
    }
  }, [pourTrigger, pourKind, baseFillFraction]);

  useEffect(() => () => glassGeo.dispose(), [glassGeo]);
  useEffect(() => () => liquidGeo.dispose(), [liquidGeo]);
  useEffect(() => () => pourGeo.dispose(), [pourGeo]);
  useEffect(() => {
    return () => {
      iceGeo.dispose();
      condensationBump.dispose();
    };
  }, [iceGeo, condensationBump]);

  const iceLayout = useMemo(() => {
    if (glassType === "highball") {
      return [
        { pos: [0.08, 0, -0.05] as const, rot: [0.28, 0.4, 0.14] as const, s: 0.34, depth: 0.2 },
        { pos: [-0.08, 0, 0.08] as const, rot: [-0.2, 0.88, 0.25] as const, s: 0.32, depth: 0.56 },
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
      { pos: [-0.13, 0, -0.04] as const, rot: [0.24, 0.55, 0.2] as const, s: 0.38, depth: 0.18 },
      { pos: [0.16, 0, 0.11] as const, rot: [-0.24, 0.22, -0.3] as const, s: 0.34, depth: 0.26 },
      { pos: [0.02, 0, -0.18] as const, rot: [0.16, 0.95, 0.18] as const, s: 0.28, depth: 0.52 },
    ];
  }, [glassType]);

  const fluteAngles = useMemo(
    () => Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2),
    []
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    if (idleRotate && rootRef.current) {
      rootRef.current.rotation.y += delta * 0.12;
    }

    // Advance pour timeline: 2.2 -> 0
    let tilt = 0;
    let streamActive = 0;
    if (pourTimeRef.current > 0) {
      pourTimeRef.current = Math.max(0, pourTimeRef.current - delta);
      const elapsed = 2.2 - pourTimeRef.current; // 0 -> 2.2
      // Smooth bottle tilt in (0..0.45s), hold (0.45..1.65s), tilt out (1.65..2.2s)
      if (elapsed < 0.45) {
        const u = elapsed / 0.45;
        tilt = u * u * (3 - 2 * u);
      } else if (elapsed < 1.65) {
        tilt = 1;
      } else {
        const u = (2.2 - elapsed) / 0.55;
        tilt = Math.max(0, u * u * (3 - 2 * u));
      }
      // Stream forms only after bottle tilts past horizontal threshold
      streamActive = Math.max(0, Math.min(1, (tilt - 0.58) / 0.42));
    }

    // Physically fill the glass from empty (0) to target fillLevel (1) while pouring
    if (streamActive > 0.08 && fillProgressRef.current < 1) {
      fillProgressRef.current = Math.min(1, fillProgressRef.current + delta * 0.92);
    } else if (pourTimeRef.current <= 0 && fillProgressRef.current < 1) {
      fillProgressRef.current = Math.min(1, fillProgressRef.current + delta * 1.4);
    }

    const fp = fillProgressRef.current;
    const liveTopY =
      dims.liquidBottomY + (liquidTopY - dims.liquidBottomY) * fp;
    const liveSurfaceRadius = Math.max(
      0.1,
      getInnerRadiusAt(glassType, fillLevel * fp) - 0.032
    );

    if (liquidGroupRef.current) {
      liquidGroupRef.current.visible = fp > 0.015;
      const sy = Math.max(0.001, fp);
      liquidGroupRef.current.scale.set(1, sy, 1);
      // Anchor scaling at the inner glass floor (dims.liquidBottomY)
      liquidGroupRef.current.position.y = dims.liquidBottomY * (1 - sy);
    }

    // Smoothly blend glowing liquid color
    currentColorRef.current.lerp(targetColorRef.current, Math.min(1, delta * 4.8));
    if (liquidMatRef.current) {
      liquidMatRef.current.color.copy(currentColorRef.current);
      liquidMatRef.current.emissive.copy(currentColorRef.current);
    }
    if (baseGlowRef.current) {
      baseGlowRef.current.color.copy(currentColorRef.current);
    }

    // Tilting mini pour bottle animation
    if (pourBottleRef.current) {
      pourBottleRef.current.visible = pourTimeRef.current > 0.01;
      pourBottleRef.current.position.set(
        THREE.MathUtils.lerp(1.65, 1.02, tilt),
        THREE.MathUtils.lerp(dims.rimY + 1.55, dims.rimY + 1.05, tilt),
        0.04
      );
      pourBottleRef.current.rotation.z = THREE.MathUtils.lerp(0.18, 1.98, tilt);
    }

    // Gravity-tapered pour stream with subtle flow shimmer
    if (pourStreamRef.current) {
      pourStreamRef.current.visible = streamActive > 0.04;
      const pulse = 1 + Math.sin(t * 28) * 0.09;
      pourStreamRef.current.scale.set(streamActive * pulse, 1, streamActive * pulse);
      const mat = pourStreamRef.current.material as THREE.MeshPhysicalMaterial;
      mat.opacity = Math.min(0.92, streamActive * 0.95);
    }

    // Sloshing surface meniscus highlight tracking live rising level
    if (surfaceRef.current) {
      surfaceRef.current.visible = fp > 0.03;
      const slosh = streamActive * 0.032 + Math.sin(t * 3.1) * 0.005;
      surfaceRef.current.position.y =
        liveTopY + 0.014 + Math.sin(t * 9.5) * slosh * 0.35;
      surfaceRef.current.rotation.x =
        -Math.PI / 2 + Math.sin(t * 6.2) * (0.014 + streamActive * 0.065);
      surfaceRef.current.rotation.z =
        Math.cos(t * 5.4) * (0.014 + streamActive * 0.055);
      const rScale = liveSurfaceRadius / Math.max(0.1, surfaceRadius);
      surfaceRef.current.scale.set(rScale, rScale, 1);
    }

    // Expanding splash ripple ring tracking live rising level
    if (rippleRef.current) {
      if (streamActive > 0.1 && fp > 0.02) {
        const phase = (t * 2.4) % 1;
        rippleRef.current.visible = true;
        rippleRef.current.position.y = liveTopY + 0.024;
        const s = 0.22 + phase * (liveSurfaceRadius * 1.95);
        rippleRef.current.scale.set(s, s, 1);
        const mat = rippleRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - phase) * 0.72 * streamActive;
      } else {
        rippleRef.current.visible = false;
      }
    }

    // Carbonation foam collar tracking live rising level
    if (streamActive > 0.25 && bubbleIntensity > 0.25 && fp > 0.08) {
      foamLevelRef.current = Math.min(1, foamLevelRef.current + delta * 1.25 * bubbleIntensity);
    } else {
      foamLevelRef.current = Math.max(0, foamLevelRef.current - delta * 0.28);
    }
    if (foamRef.current) {
      foamRef.current.visible = foamLevelRef.current > 0.02 && fp > 0.06;
      foamRef.current.position.y = liveTopY + 0.025;
      foamRef.current.scale.set(1, 0.25 + foamLevelRef.current * 1.1, 1);
      const mat = foamRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = foamLevelRef.current * 0.56;
    }

    // Splash crown droplets physics anchored to live rising surface
    if (dropletsRef.current) {
      const drops = dropletsStateRef.current;
      if (streamActive > 0.3) {
        spawnAccumRef.current += delta * 26;
        while (spawnAccumRef.current >= 1) {
          spawnAccumRef.current -= 1;
          const slot = drops.find((d) => !d.active);
          if (slot) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 0.38 + Math.random() * 0.72;
            slot.active = true;
            slot.x = 0.02 + (Math.random() - 0.5) * 0.08;
            slot.y = liveTopY + 0.04;
            slot.z = (Math.random() - 0.5) * 0.08;
            slot.vx = Math.cos(ang) * spd;
            slot.vy = 0.95 + Math.random() * 1.1;
            slot.vz = Math.sin(ang) * spd;
            slot.life = 0.65 + Math.random() * 0.3;
            slot.size = 0.018 + Math.random() * 0.018;
          }
        }
      }

      for (let i = 0; i < DROPLET_COUNT; i++) {
        const d = drops[i];
        if (!d.active) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          dropletsRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }
        d.vy -= 4.8 * delta;
        d.x += d.vx * delta;
        d.y += d.vy * delta;
        d.z += d.vz * delta;
        d.life -= delta * 1.5;

        if (d.life <= 0 || d.y < liveTopY - 0.04) {
          d.active = false;
          dummy.scale.setScalar(0);
        } else {
          dummy.position.set(d.x, d.y, d.z);
          dummy.scale.setScalar(d.size * Math.min(1, d.life * 2));
        }
        dummy.updateMatrix();
        dropletsRef.current.setMatrixAt(i, dummy.matrix);
      }
      dropletsRef.current.instanceMatrix.needsUpdate = true;
    }

    // Bobbing rounded clear ice cubes resting on base until liquid lifts them!
    if (iceGroupRef.current && withIce) {
      iceGroupRef.current.children.forEach((child, idx) => {
        const cfg = iceLayout[idx];
        if (!cfg) return;
        const targetY = Math.max(
          dims.liquidBottomY + cfg.s * 0.44,
          liveTopY - cfg.depth
        );
        const bounce = streamActive * Math.sin(t * 14 + idx * 2.4) * 0.032;
        child.position.y =
          targetY + Math.sin(t * 1.15 + idx * 2.1) * 0.012 + bounce;
        child.rotation.x =
          cfg.rot[0] + Math.sin(t * 0.75 + idx) * (0.03 + streamActive * 0.09);
        child.rotation.z =
          cfg.rot[2] + Math.cos(t * 0.65 + idx) * (0.03 + streamActive * 0.09);
      });
    }

    // Rising CO2 carbonation bubbles inside the LIVE rising liquid height
    if (bubblesRef.current) {
      const effectiveFizz =
        fp > 0.06 ? Math.min(1, bubbleIntensity + streamActive * 0.62) : 0;
      const visibleCount =
        effectiveFizz > 0.05
          ? Math.round(BUBBLE_COUNT * Math.min(1, 0.35 + effectiveFizz * 0.65))
          : 0;
      const travelHeight = Math.max(0.08, liveTopY - dims.liquidBottomY - 0.04);

      for (let i = 0; i < BUBBLE_COUNT; i++) {
        if (i >= visibleCount) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          bubblesRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const seed = BUBBLE_SEEDS[i];
        const progress =
          (t * seed.speed * (0.65 + effectiveFizz * 0.95) + seed.offset) % 1;
        const y = dims.liquidBottomY + 0.04 + progress * travelHeight;
        const normH =
          (y - dims.liquidBottomY) /
          Math.max(0.01, dims.liquidTopY - dims.liquidBottomY);
        const maxR = Math.max(0.08, getInnerRadiusAt(glassType, normH) - 0.075);
        const r = seed.radiusFrac * maxR;
        const wobble = Math.sin(t * 4.5 + i) * 0.016;

        dummy.position.set(
          Math.cos(seed.angle) * r + wobble,
          y,
          Math.sin(seed.angle) * r + wobble * 0.5
        );
        const s =
          seed.size *
          (0.75 + progress * 0.55) *
          (0.72 + effectiveFizz * 0.55);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        bubblesRef.current.setMatrixAt(i, dummy.matrix);
      }
      bubblesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const yOffset = grounded
    ? 0
    : glassType === "highball"
    ? -1.15
    : glassType === "wine"
    ? -1.2
    : -0.9;

  return (
    <group ref={rootRef} position={position} scale={scale}>
      <group position={[0, yOffset, 0]}>
        {/* Warm amber refraction pool cast under the crystal base */}
        <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={0}>
          <circleGeometry args={[dims.bottomInnerRadius * 1.48, 40]} />
          <meshBasicMaterial
            ref={baseGlowRef}
            color={liquidColor}
            transparent
            opacity={0.2}
          />
        </mesh>

        {/* Rich luminous liquid volume — scales upward from base while pouring */}
        <group ref={liquidGroupRef}>
          <mesh geometry={liquidGeo} renderOrder={1}>
            <meshPhysicalMaterial
              ref={liquidMatRef}
              color={liquidColor}
              emissive={liquidColor}
              emissiveIntensity={0.28}
              roughness={0.07}
              metalness={0.08}
              clearcoat={1}
              clearcoatRoughness={0.05}
              transparent
              opacity={0.86}
              envMapIntensity={1.6}
            />
          </mesh>
        </group>

        {/* Carbonation foam collar */}
        <mesh
          ref={foamRef}
          position={[0, liquidTopY + 0.025, 0]}
          visible={false}
          renderOrder={2}
        >
          <cylinderGeometry args={[surfaceRadius * 0.99, surfaceRadius * 0.98, 0.09, 40]} />
          <meshBasicMaterial color="#fff8ea" transparent opacity={0.45} />
        </mesh>

        {/* Glossy liquid meniscus ring */}
        <mesh
          ref={surfaceRef}
          position={[0, liquidTopY + 0.014, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={2}
        >
          <ringGeometry args={[surfaceRadius * 0.84, surfaceRadius * 1.0, 56]} />
          <meshBasicMaterial color="#fff3d6" transparent opacity={0.44} />
        </mesh>

        {/* Expanding pour splash ripple */}
        <mesh
          ref={rippleRef}
          position={[0.02, liquidTopY + 0.024, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
          renderOrder={3}
        >
          <ringGeometry args={[0.38, 0.44, 48]} />
          <meshBasicMaterial color="#fff7e2" transparent opacity={0.68} />
        </mesh>

        {/* Hand-carved clear rounded ice cubes */}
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
                  color="#eef7fc"
                  roughness={0.08}
                  metalness={0.08}
                  clearcoat={1}
                  clearcoatRoughness={0.06}
                  transparent
                  opacity={0.42}
                  envMapIntensity={2.0}
                />
              </mesh>
            ))}
          </group>
        )}

        {/* Instanced CO2 bubbles */}
        <instancedMesh
          ref={bubblesRef}
          args={[undefined, undefined, BUBBLE_COUNT]}
          renderOrder={3}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshBasicMaterial color="#fff8e8" transparent opacity={0.78} />
        </instancedMesh>

        {/* Instanced splash crown droplets */}
        <instancedMesh
          ref={dropletsRef}
          args={[undefined, undefined, DROPLET_COUNT]}
          renderOrder={5}
        >
          <sphereGeometry args={[1, 8, 8]} />
          <meshPhysicalMaterial
            color={pourColor}
            emissive={pourColor}
            emissiveIntensity={0.22}
            roughness={0.06}
            transparent
            opacity={0.9}
          />
        </instancedMesh>

        {/* Subtle cut-crystal flutes near heavy base */}
        {glassType !== "wine" && (
          <group position={[0, dims.liquidBottomY + 0.24, 0]} renderOrder={4}>
            {fluteAngles.map((angle, i) => {
              const r = dims.bottomInnerRadius + 0.055;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(angle) * r, 0, Math.sin(angle) * r]}
                  rotation={[0, -angle, 0]}
                >
                  <capsuleGeometry args={[0.012, 0.44, 4, 8]} />
                  <meshBasicMaterial
                    color="#fff6e6"
                    transparent
                    opacity={0.14}
                    depthWrite={false}
                  />
                </mesh>
              );
            })}
          </group>
        )}

        {/* Crystal outer glass shell */}
        <mesh geometry={glassGeo} castShadow receiveShadow renderOrder={4}>
          <meshPhysicalMaterial
            color="#fffcf5"
            roughness={withIce ? 0.09 : 0.04}
            metalness={0.12}
            clearcoat={1}
            clearcoatRoughness={withIce ? 0.14 : 0.03}
            bumpMap={withIce ? condensationBump : undefined}
            bumpScale={withIce ? 0.008 : 0}
            envMapIntensity={2.1}
            transparent
            opacity={0.22}
            depthWrite={false}
          />
        </mesh>

        {/* Crisp rim glint */}
        <mesh
          position={[0, dims.rimY - 0.008, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          renderOrder={5}
        >
          <torusGeometry args={[dims.rimRadius - 0.018, 0.012, 12, 64]} />
          <meshStandardMaterial
            color="#fff9eb"
            emissive="#f5cf86"
            emissiveIntensity={0.28}
            roughness={0.08}
            metalness={0.85}
            transparent
            opacity={0.68}
          />
        </mesh>

        {/* Heavy base glint */}
        <mesh
          position={[0, 0.045, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          renderOrder={5}
        >
          <torusGeometry args={[dims.bottomInnerRadius + 0.04, 0.016, 12, 56]} />
          <meshStandardMaterial
            color="#fff3d6"
            emissive="#d99438"
            emissiveIntensity={0.22}
            roughness={0.12}
            metalness={0.8}
            transparent
            opacity={0.48}
          />
        </mesh>

        {/* Organic garnish */}
        <GarnishMesh garnish={garnish} glassType={glassType} />

        {/* Gravity-tapered arched pouring stream */}
        <mesh ref={pourStreamRef} geometry={pourGeo} visible={false} renderOrder={5}>
          <meshPhysicalMaterial
            color={pourColor}
            emissive={pourColor}
            emissiveIntensity={0.28}
            roughness={0.04}
            clearcoat={1}
            transparent
            opacity={0.88}
          />
        </mesh>

        {/* Tilting pour bottle that glides in during pouring */}
        <group ref={pourBottleRef} visible={false} renderOrder={6}>
          <mesh position={[0, 0, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.18, 0.68, 22]} />
            <meshPhysicalMaterial
              color="#26180f"
              roughness={0.14}
              metalness={0.12}
              clearcoat={1}
            />
          </mesh>
          <mesh position={[0, 0.36, 0]} scale={[1, 0.7, 1]}>
            <sphereGeometry args={[0.17, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial color="#26180f" roughness={0.14} clearcoat={1} />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.055, 0.068, 0.42, 16]} />
            <meshPhysicalMaterial color="#26180f" roughness={0.14} clearcoat={1} />
          </mesh>
          <mesh position={[0, 0.02, 0.182]}>
            <planeGeometry args={[0.24, 0.28]} />
            <meshStandardMaterial color="#f0e4cc" roughness={0.82} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
