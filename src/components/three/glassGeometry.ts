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
        liquidBottomY: 0.24,
        liquidTopY: 2.38,
        rimY: 2.62,
        rimRadius: 0.56,
        bottomInnerRadius: 0.43,
        topInnerRadius: 0.49,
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
        liquidBottomY: 0.28,
        liquidTopY: 1.48,
        rimY: 1.66,
        rimRadius: 0.72,
        bottomInnerRadius: 0.58,
        topInnerRadius: 0.66,
      };
    case "rum":
    default:
      return {
        liquidBottomY: 0.3,
        liquidTopY: 1.62,
        rimY: 1.82,
        rimRadius: 0.68,
        bottomInnerRadius: 0.55,
        topInnerRadius: 0.66,
      };
  }
}

export function getInnerRadiusAt(type: GlassType, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  if (type === "wine") {
    // Sculpted balloon bowl profile
    const belly = Math.sin(clamped * Math.PI * 0.85);
    return 0.2 + belly * 0.52;
  }
  const dims = getGlassDimensions(type);
  if (type === "rum") {
    // Subtle tulip curve wider at shoulder
    const curve = Math.sin(clamped * Math.PI * 0.75) * 0.08;
    return dims.bottomInnerRadius + (dims.topInnerRadius - dims.bottomInnerRadius) * clamped + curve;
  }
  return dims.bottomInnerRadius + (dims.topInnerRadius - dims.bottomInnerRadius) * clamped;
}

/**
 * Generates a closed LatheGeometry representing the crystal glass shell
 * (including thick weighted base).
 */
export function createGlassGeometry(type: GlassType): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];

  if (type === "highball") {
    pts.push(
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.49, 0.0),
      new THREE.Vector2(0.51, 0.05),
      new THREE.Vector2(0.56, 2.58),
      new THREE.Vector2(0.54, 2.62),
      new THREE.Vector2(0.5, 2.6),
      new THREE.Vector2(0.45, 0.26),
      new THREE.Vector2(0.38, 0.22),
      new THREE.Vector2(0.0, 0.22)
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
      new THREE.Vector2(0.63, 0.0),
      new THREE.Vector2(0.65, 0.06),
      new THREE.Vector2(0.72, 1.62),
      new THREE.Vector2(0.695, 1.66),
      new THREE.Vector2(0.66, 1.64),
      new THREE.Vector2(0.59, 0.3),
      new THREE.Vector2(0.51, 0.26),
      new THREE.Vector2(0.0, 0.26)
    );
  } else {
    // Rum tumbler — thick heavy crystal base with gently curved barrel wall
    pts.push(
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.58, 0.0),
      new THREE.Vector2(0.62, 0.07),
      new THREE.Vector2(0.7, 0.55),
      new THREE.Vector2(0.76, 1.05),
      new THREE.Vector2(0.73, 1.48),
      new THREE.Vector2(0.68, 1.8),
      new THREE.Vector2(0.655, 1.82),
      new THREE.Vector2(0.63, 1.79),
      new THREE.Vector2(0.675, 1.46),
      new THREE.Vector2(0.705, 1.05),
      new THREE.Vector2(0.64, 0.56),
      new THREE.Vector2(0.56, 0.32),
      new THREE.Vector2(0.47, 0.28),
      new THREE.Vector2(0.0, 0.28)
    );
  }

  const geo = new THREE.LatheGeometry(pts, 48);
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
  const topY = dims.liquidBottomY + (dims.liquidTopY - dims.liquidBottomY) * clamped;
  const steps = 16;
  const inset = 0.028;

  const pts: THREE.Vector2[] = [new THREE.Vector2(0.0, dims.liquidBottomY)];

  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const y = dims.liquidBottomY + (topY - dims.liquidBottomY) * f;
    const normalizedH = (y - dims.liquidBottomY) / Math.max(0.01, dims.liquidTopY - dims.liquidBottomY);
    const r = Math.max(0.06, getInnerRadiusAt(type, normalizedH) - inset);
    pts.push(new THREE.Vector2(r, y));
  }

  // Subtle meniscus lip curving back to center
  const topRadius = pts[pts.length - 1].x;
  pts.push(new THREE.Vector2(topRadius * 0.94, topY + 0.018));
  pts.push(new THREE.Vector2(0.0, topY + 0.008));

  const geo = new THREE.LatheGeometry(pts, 44);
  geo.computeVertexNormals();
  return geo;
}
