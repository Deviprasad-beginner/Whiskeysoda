import * as THREE from "three";
import type { GlassType } from "@/engine/types";

export interface GlassDimensions {
  /** Base height of inner liquid floor (relative to glass group y=0 bottom) */
  liquidBottomY: number;
  /** Maximum height of inner liquid surface */
  liquidTopY: number;
  /** Top rim Y coordinate */
  rimY: number;
  /** Outer radius at rim */
  rimRadius: number;
  /** Inner radius at bottom of liquid */
  bottomInnerRadius: number;
  /** Inner radius at top of liquid */
  topInnerRadius: number;
}

export function getGlassDimensions(type: GlassType): GlassDimensions {
  switch (type) {
    case "highball":
      return {
        liquidBottomY: 0.28,
        liquidTopY: 2.15,
        rimY: 2.38,
        rimRadius: 0.54,
        bottomInnerRadius: 0.42,
        topInnerRadius: 0.48,
      };
    case "wine":
      return {
        liquidBottomY: 1.24,
        liquidTopY: 2.18,
        rimY: 2.52,
        rimRadius: 0.56,
        bottomInnerRadius: 0.34,
        topInnerRadius: 0.66,
      };
    case "rocks":
      return {
        liquidBottomY: 0.34,
        liquidTopY: 1.48,
        rimY: 1.66,
        rimRadius: 0.72,
        bottomInnerRadius: 0.57,
        topInnerRadius: 0.66,
      };
    case "rum":
    default:
      return {
        liquidBottomY: 0.34,
        liquidTopY: 1.6,
        rimY: 1.8,
        rimRadius: 0.68,
        bottomInnerRadius: 0.54,
        topInnerRadius: 0.65,
      };
  }
}

export function getInnerRadiusAt(type: GlassType, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  if (type === "wine") {
    const belly = Math.sin(clamped * Math.PI * 0.85);
    return 0.2 + belly * 0.52;
  }
  const dims = getGlassDimensions(type);
  if (type === "rum") {
    const curve = Math.sin(clamped * Math.PI * 0.75) * 0.08;
    return (
      dims.bottomInnerRadius +
      (dims.topInnerRadius - dims.bottomInnerRadius) * clamped +
      curve
    );
  }
  return (
    dims.bottomInnerRadius +
    (dims.topInnerRadius - dims.bottomInnerRadius) * clamped
  );
}

/**
 * Generates a refined crystal glass LatheGeometry with thick weighted sham base
 * and clean bevels.
 */
export function createGlassGeometry(type: GlassType): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];

  if (type === "highball") {
    pts.push(
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.46, 0.0),
      new THREE.Vector2(0.49, 0.06),
      new THREE.Vector2(0.5, 0.24),
      new THREE.Vector2(0.54, 2.34),
      new THREE.Vector2(0.52, 2.38),
      new THREE.Vector2(0.485, 2.36),
      new THREE.Vector2(0.435, 0.3),
      new THREE.Vector2(0.38, 0.26),
      new THREE.Vector2(0.0, 0.26)
    );
  } else if (type === "wine") {
    pts.push(
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.56, 0.0),
      new THREE.Vector2(0.54, 0.04),
      new THREE.Vector2(0.11, 0.14),
      new THREE.Vector2(0.065, 0.25),
      new THREE.Vector2(0.065, 1.05),
      new THREE.Vector2(0.14, 1.18),
      new THREE.Vector2(0.46, 1.32),
      new THREE.Vector2(0.7, 1.6),
      new THREE.Vector2(0.74, 1.92),
      new THREE.Vector2(0.68, 2.24),
      new THREE.Vector2(0.57, 2.52),
      new THREE.Vector2(0.535, 2.52),
      new THREE.Vector2(0.635, 2.22),
      new THREE.Vector2(0.695, 1.92),
      new THREE.Vector2(0.655, 1.62),
      new THREE.Vector2(0.42, 1.36),
      new THREE.Vector2(0.14, 1.24),
      new THREE.Vector2(0.0, 1.22)
    );
  } else if (type === "rocks") {
    pts.push(
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.61, 0.0),
      new THREE.Vector2(0.64, 0.06),
      new THREE.Vector2(0.66, 0.3),
      new THREE.Vector2(0.72, 1.62),
      new THREE.Vector2(0.695, 1.66),
      new THREE.Vector2(0.66, 1.64),
      new THREE.Vector2(0.585, 0.36),
      new THREE.Vector2(0.5, 0.32),
      new THREE.Vector2(0.0, 0.32)
    );
  } else {
    pts.push(
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.57, 0.0),
      new THREE.Vector2(0.62, 0.07),
      new THREE.Vector2(0.69, 0.52),
      new THREE.Vector2(0.75, 1.04),
      new THREE.Vector2(0.725, 1.46),
      new THREE.Vector2(0.68, 1.78),
      new THREE.Vector2(0.655, 1.8),
      new THREE.Vector2(0.63, 1.77),
      new THREE.Vector2(0.67, 1.45),
      new THREE.Vector2(0.698, 1.04),
      new THREE.Vector2(0.635, 0.56),
      new THREE.Vector2(0.55, 0.35),
      new THREE.Vector2(0.46, 0.32),
      new THREE.Vector2(0.0, 0.32)
    );
  }

  const geo = new THREE.LatheGeometry(pts, 64);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a dynamic liquid volume geometry matching the inner wall
 * up to `fillLevel` (0..1).
 */
export function createLiquidGeometry(
  type: GlassType,
  fillLevel: number
): THREE.LatheGeometry {
  const dims = getGlassDimensions(type);
  const clamped = Math.max(0.08, Math.min(0.95, fillLevel));
  const topY =
    dims.liquidBottomY + (dims.liquidTopY - dims.liquidBottomY) * clamped;
  const steps = 18;
  const inset = 0.022;

  const pts: THREE.Vector2[] = [new THREE.Vector2(0.0, dims.liquidBottomY)];

  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const y = dims.liquidBottomY + (topY - dims.liquidBottomY) * f;
    const normalizedH =
      (y - dims.liquidBottomY) /
      Math.max(0.01, dims.liquidTopY - dims.liquidBottomY);
    const r = Math.max(0.06, getInnerRadiusAt(type, normalizedH) - inset);
    pts.push(new THREE.Vector2(r, y));
  }

  // Slight raised meniscus edge against the crystal wall
  const topRadius = pts[pts.length - 1].x;
  pts.push(new THREE.Vector2(topRadius * 0.99, topY + 0.028));
  pts.push(new THREE.Vector2(topRadius * 0.88, topY + 0.006));
  pts.push(new THREE.Vector2(0.0, topY + 0.004));

  const geo = new THREE.LatheGeometry(pts, 56);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a graceful arched pouring stream curving down into the glass.
 */
export function createPourStreamGeometry(
  topY: number,
  rimY: number
): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.92, rimY + 1.05, 0.08),
    new THREE.Vector3(0.46, rimY + 0.72, 0.05),
    new THREE.Vector3(0.14, rimY + 0.12, 0.02),
    new THREE.Vector3(0.03, topY + 0.02, 0.0),
  ]);
  return new THREE.TubeGeometry(curve, 40, 0.042, 16, false);
}
