"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { BaseBeverage } from "@/engine/types";

interface BottleStyle {
  shape: "square" | "apothecary" | "tall" | "triangular" | "squat" | "bulbous";
  glassColor: string;
  liquidColor: string;
  glassOpacity: number;
  labelBg: string;
  labelText: string;
  labelAccent: string;
  capColor: string;
  slantLabel?: boolean;
  heightScale: number;
  frosted?: boolean;
  opaque?: boolean;
}

const BOTTLE_STYLES: Record<string, BottleStyle> = {
  // ── WHISKY ──────────────────────────────────────────────────
  "jw-black": {
    shape: "square",
    glassColor: "#4a2c12",
    liquidColor: "#b4671b",
    glassOpacity: 0.62,
    labelBg: "#121110",
    labelText: "#f2e7d0",
    labelAccent: "#d4a442",
    capColor: "#141210",
    slantLabel: true,
    heightScale: 1.08,
  },
  "jw-red": {
    shape: "square",
    glassColor: "#573212",
    liquidColor: "#c77420",
    glassOpacity: 0.58,
    labelBg: "#8f1d1d",
    labelText: "#f8f1e5",
    labelAccent: "#e0b354",
    capColor: "#751717",
    slantLabel: true,
    heightScale: 1.06,
  },
  "amrut-fusion": {
    shape: "tall",
    glassColor: "#3e220d",
    liquidColor: "#9e4b14",
    glassOpacity: 0.6,
    labelBg: "#21150e",
    labelText: "#f5e3be",
    labelAccent: "#d49a3a",
    capColor: "#1b110b",
    heightScale: 1.05,
  },
  "glenfiddich-12": {
    shape: "triangular",
    glassColor: "#1c4a2b",
    liquidColor: "#c9852b",
    glassOpacity: 0.68,
    labelBg: "#f2ead8",
    labelText: "#1a291f",
    labelAccent: "#b58c38",
    capColor: "#142619",
    heightScale: 1.1,
  },
  "paul-john-brilliance": {
    shape: "tall",
    glassColor: "#4f2c12",
    liquidColor: "#be6f1f",
    glassOpacity: 0.58,
    labelBg: "#1f1711",
    labelText: "#f4e6cc",
    labelAccent: "#d99f42",
    capColor: "#1c120a",
    heightScale: 1.04,
  },
  "monkey-shoulder": {
    shape: "squat",
    glassColor: "#543012",
    liquidColor: "#c57a22",
    glassOpacity: 0.58,
    labelBg: "#f4e9d3",
    labelText: "#2a1b10",
    labelAccent: "#c26c22",
    capColor: "#24160b",
    heightScale: 0.94,
  },

  // ── RUM ─────────────────────────────────────────────────────
  "old-monk-supreme": {
    shape: "bulbous",
    glassColor: "#2a1207",
    liquidColor: "#5f230b",
    glassOpacity: 0.72,
    labelBg: "#521414",
    labelText: "#f5e2ba",
    labelAccent: "#d8a848",
    capColor: "#260f08",
    heightScale: 0.98,
  },
  "bacardi-ocho": {
    shape: "tall",
    glassColor: "#47250e",
    liquidColor: "#a85619",
    glassOpacity: 0.58,
    labelBg: "#1c140e",
    labelText: "#f2e5cb",
    labelAccent: "#d49b3d",
    capColor: "#24150c",
    heightScale: 1.06,
  },
  "diplomatico-exclusiva": {
    shape: "bulbous",
    glassColor: "#1a2b1e",
    liquidColor: "#732c0e",
    glassOpacity: 0.82,
    labelBg: "#e8dec6",
    labelText: "#1f3022",
    labelAccent: "#b58b3c",
    capColor: "#18241b",
    heightScale: 0.95,
  },
  "kraken-spiced": {
    shape: "apothecary",
    glassColor: "#120c09",
    liquidColor: "#2c1106",
    glassOpacity: 0.92,
    labelBg: "#efe5d0",
    labelText: "#14100d",
    labelAccent: "#6b5539",
    capColor: "#14100e",
    heightScale: 0.96,
  },
  "bacardi-blanca": {
    shape: "tall",
    glassColor: "#e8eff2",
    liquidColor: "#f2efe6",
    glassOpacity: 0.36,
    labelBg: "#f5f2eb",
    labelText: "#1c1c1c",
    labelAccent: "#b52b2b",
    capColor: "#1c1c1c",
    heightScale: 1.04,
  },
  "malibu-coconut": {
    shape: "squat",
    glassColor: "#f4efe4",
    liquidColor: "#f7f3ea",
    glassOpacity: 0.96,
    opaque: true,
    labelBg: "#f4efe4",
    labelText: "#1c1712",
    labelAccent: "#d95b2b",
    capColor: "#f0ebe1",
    heightScale: 0.96,
  },

  // ── VODKA ───────────────────────────────────────────────────
  "grey-goose": {
    shape: "tall",
    glassColor: "#c8d9e3",
    liquidColor: "#eef4f7",
    glassOpacity: 0.56,
    frosted: true,
    labelBg: "#e8eff4",
    labelText: "#1b3654",
    labelAccent: "#5f8bb3",
    capColor: "#1f3c5c",
    heightScale: 1.16,
  },
  absolut: {
    shape: "apothecary",
    glassColor: "#dce6eb",
    liquidColor: "#edf2f5",
    glassOpacity: 0.38,
    labelBg: "#dce6eb",
    labelText: "#163f80",
    labelAccent: "#163f80",
    capColor: "#163f80",
    heightScale: 0.94,
  },
  belvedere: {
    shape: "tall",
    glassColor: "#d9e3ea",
    liquidColor: "#eef2f5",
    glassOpacity: 0.52,
    frosted: true,
    labelBg: "#f4f6f8",
    labelText: "#1c3354",
    labelAccent: "#4f7299",
    capColor: "#1c3354",
    heightScale: 1.14,
  },
  "ketel-one": {
    shape: "tall",
    glassColor: "#e2ece8",
    liquidColor: "#f0f5f3",
    glassOpacity: 0.36,
    labelBg: "#f3eee2",
    labelText: "#1d1a16",
    labelAccent: "#8c3322",
    capColor: "#1f1d1b",
    heightScale: 1.05,
  },
  ciroc: {
    shape: "tall",
    glassColor: "#b8cee0",
    liquidColor: "#eef4f8",
    glassOpacity: 0.58,
    frosted: true,
    labelBg: "#1d4470",
    labelText: "#f2f7fb",
    labelAccent: "#a4c6e3",
    capColor: "#183b63",
    heightScale: 1.15,
  },
};

function createBrandLabelTexture(base: BaseBeverage, style: BottleStyle): THREE.CanvasTexture {
  const w = 256;
  const h = 192;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = style.labelBg;
  ctx.fillRect(0, 0, w, h);

  // Subtle double hairline frame
  ctx.strokeStyle = style.labelAccent;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Category eyebrow
  ctx.fillStyle = style.labelAccent;
  ctx.font = "600 13px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(base.category.toUpperCase(), w / 2, 46);

  // Short brand name
  ctx.fillStyle = style.labelText;
  const name = base.shortName.toUpperCase();
  ctx.font = name.length > 11 ? "bold 22px Georgia, serif" : "bold 28px Georgia, serif";
  ctx.fillText(name, w / 2, 100);

  // Divider
  ctx.strokeStyle = style.labelAccent;
  ctx.beginPath();
  ctx.moveTo(64, 120);
  ctx.lineTo(w - 64, 120);
  ctx.stroke();

  // ABV
  ctx.fillStyle = style.labelText;
  ctx.font = "600 16px monospace";
  ctx.fillText(base.abvLabel, w / 2, 152);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface BarBottleProps {
  base: BaseBeverage;
  position: [number, number, number];
  selected: boolean;
  onSelect: (id: string) => void;
  onHover?: (base: BaseBeverage | null) => void;
}

export function BarBottle({
  base,
  position,
  selected,
  onSelect,
  onHover,
}: BarBottleProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const style: BottleStyle = useMemo(
    () =>
      BOTTLE_STYLES[base.id] ?? {
        shape: "tall",
        glassColor: "#4a2c12",
        liquidColor: base.color,
        glassOpacity: 0.6,
        labelBg: "#f2ead8",
        labelText: "#1f150c",
        labelAccent: "#b58534",
        capColor: "#1d140c",
        heightScale: 1.0,
      },
    [base.id, base.color]
  );

  const labelTex = useMemo(() => createBrandLabelTexture(base, style), [base, style]);
  useEffect(() => () => labelTex.dispose(), [labelTex]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (!groupRef.current) return;
    const lift = selected ? 0.14 : hovered ? 0.08 : 0;
    const zPush = selected ? 0.24 : hovered ? 0.12 : 0;
    const targetScale = selected ? 1.08 : hovered ? 1.04 : 1.0;

    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      position[1] + lift,
      delta * 8
    );
    groupRef.current.position.z = THREE.MathUtils.lerp(
      groupRef.current.position.z,
      position[2] + zPush,
      delta * 8
    );
    const s = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, delta * 8);
    groupRef.current.scale.setScalar(s);
  });

  const bodyH = (style.shape === "squat" || style.shape === "bulbous" ? 0.86 : 1.1) * style.heightScale;
  const bodyR = style.shape === "bulbous" || style.shape === "apothecary" ? 0.27 : 0.23;
  const neckY = bodyH + 0.18;

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(base.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
        onHover?.(base);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
        onHover?.(null);
      }}
    >
      {/* Subtle selection ring halo at base */}
      {(selected || hovered) && (
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[bodyR * 1.06, bodyR * 1.24, 32]} />
          <meshBasicMaterial
            color={selected ? "#f3c778" : "#fff1d0"}
            transparent
            opacity={selected ? 0.85 : 0.42}
          />
        </mesh>
      )}

      {/* Body geometry differentiated by authentic bottle silhouette */}
      {style.shape === "square" ? (
        <group>
          <mesh position={[0, bodyH / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.42, bodyH, 0.42]} />
            <meshPhysicalMaterial
              color={style.glassColor}
              roughness={0.08}
              metalness={0.08}
              clearcoat={1}
              transparent
              opacity={style.glassOpacity}
            />
          </mesh>
          {/* Internal glowing liquid */}
          <mesh position={[0, bodyH * 0.4, 0]}>
            <boxGeometry args={[0.36, bodyH * 0.72, 0.36]} />
            <meshStandardMaterial
              color={style.liquidColor}
              emissive={style.liquidColor}
              emissiveIntensity={0.2}
              roughness={0.1}
            />
          </mesh>
          {/* Shoulder */}
          <mesh position={[0, bodyH + 0.08, 0]} rotation={[0, Math.PI / 4, 0]}>
            <cylinderGeometry args={[0.09, 0.28, 0.2, 4]} />
            <meshPhysicalMaterial
              color={style.glassColor}
              roughness={0.08}
              clearcoat={1}
              transparent
              opacity={style.glassOpacity}
            />
          </mesh>
        </group>
      ) : style.shape === "triangular" ? (
        <group>
          <mesh position={[0, bodyH / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.25, 0.27, bodyH, 3]} />
            <meshPhysicalMaterial
              color={style.glassColor}
              roughness={0.08}
              metalness={0.08}
              clearcoat={1}
              transparent
              opacity={style.glassOpacity}
            />
          </mesh>
          <mesh position={[0, bodyH * 0.4, 0]}>
            <cylinderGeometry args={[0.21, 0.22, bodyH * 0.72, 3]} />
            <meshStandardMaterial
              color={style.liquidColor}
              emissive={style.liquidColor}
              emissiveIntensity={0.18}
              roughness={0.12}
            />
          </mesh>
          <mesh position={[0, bodyH + 0.1, 0]}>
            <cylinderGeometry args={[0.085, 0.25, 0.24, 3]} />
            <meshPhysicalMaterial
              color={style.glassColor}
              roughness={0.08}
              clearcoat={1}
              transparent
              opacity={style.glassOpacity}
            />
          </mesh>
        </group>
      ) : (
        <group>
          {/* Round / Bulbous / Apothecary / Tall body */}
          <mesh position={[0, bodyH / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry
              args={[
                style.shape === "bulbous" ? bodyR * 0.9 : bodyR,
                bodyR,
                bodyH,
                28,
              ]}
            />
            <meshPhysicalMaterial
              color={style.glassColor}
              roughness={style.frosted ? 0.42 : style.opaque ? 0.3 : 0.08}
              metalness={0.06}
              clearcoat={style.opaque ? 0.3 : 1}
              transparent={!style.opaque}
              opacity={style.opaque ? 1 : style.glassOpacity}
            />
          </mesh>
          {!style.opaque && (
            <mesh position={[0, bodyH * 0.39, 0]}>
              <cylinderGeometry
                args={[bodyR * 0.84, bodyR * 0.85, bodyH * 0.72, 24]}
              />
              <meshStandardMaterial
                color={style.liquidColor}
                emissive={style.liquidColor}
                emissiveIntensity={0.22}
                roughness={0.12}
              />
            </mesh>
          )}
          {/* Smooth dome shoulder */}
          <mesh position={[0, bodyH - 0.02, 0]} scale={[1, 0.82, 1]}>
            <sphereGeometry args={[style.shape === "bulbous" ? bodyR * 0.9 : bodyR, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial
              color={style.glassColor}
              roughness={style.frosted ? 0.42 : style.opaque ? 0.3 : 0.08}
              clearcoat={style.opaque ? 0.3 : 1}
              transparent={!style.opaque}
              opacity={style.opaque ? 1 : style.glassOpacity}
            />
          </mesh>
        </group>
      )}

      {/* Slender neck */}
      <mesh position={[0, neckY, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.085, 0.36, 20]} />
        <meshPhysicalMaterial
          color={style.glassColor}
          roughness={style.frosted ? 0.35 : 0.12}
          clearcoat={0.9}
          transparent={!style.opaque}
          opacity={style.opaque ? 1 : Math.min(0.95, style.glassOpacity + 0.15)}
        />
      </mesh>

      {/* Cap / Cork stopper */}
      <mesh position={[0, neckY + 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.092, 0.09, 0.14, 20]} />
        <meshStandardMaterial color={style.capColor} roughness={0.38} metalness={0.45} />
      </mesh>

      {/* Front Brand Label */}
      <mesh
        position={[
          0,
          bodyH * 0.47,
          style.shape === "square" ? 0.214 : style.shape === "triangular" ? 0.155 : bodyR + 0.008,
        ]}
        rotation={[0, 0, style.slantLabel ? -0.34 : 0]}
      >
        <planeGeometry args={[style.slantLabel ? 0.33 : 0.36, style.slantLabel ? 0.24 : 0.29]} />
        <meshStandardMaterial map={labelTex} roughness={0.78} metalness={0.04} />
      </mesh>

      {/* Smooth animated leader-line arrow & tasting notes beside the selected bottle */}
      {selected && (
        <Html
          position={[position[0] > 0.6 ? -0.32 : 0.32, bodyH * 0.68, 0.28]}
          center={false}
          style={{ pointerEvents: "none" }}
        >
          <div
            className={`flex items-center transition-all duration-500 ease-out ${
              position[0] > 0.6 ? "-translate-x-full flex-row-reverse" : ""
            }`}
          >
            {/* Anchor dot right beside the bottle */}
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#d6b27e] shadow-[0_0_10px_rgba(214,178,126,0.85)]" />
            {/* Thin antique-brass arrow line */}
            <span className="h-px w-10 shrink-0 bg-gradient-to-r from-[#d6b27e] to-[#b8955a]/50" />
            {/* Floating tasting notes card */}
            <div className="w-[218px] border border-[#b8955a]/45 bg-[#0e0b08]/92 p-3 text-left shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-md">
              <p className="text-[9px] tracking-[0.2em] text-[#b8955a] uppercase">
                {base.abvLabel}
              </p>
              <p className="mt-0.5 font-serif text-[14px] leading-tight text-[#ebe2d3]">
                {base.shortName}
              </p>
              <dl className="mt-2 space-y-1.5 border-t border-white/[0.08] pt-2 text-[10.5px] leading-snug">
                <div>
                  <dt className="font-serif text-[#d6b27e] italic">Nose</dt>
                  <dd className="text-[#ebe2d3]/78">{base.tastingStages.nose}</dd>
                </div>
                <div>
                  <dt className="font-serif text-[#d6b27e] italic">Palate</dt>
                  <dd className="text-[#ebe2d3]/78">{base.tastingStages.palate}</dd>
                </div>
                <div>
                  <dt className="font-serif text-[#d6b27e] italic">Finish</dt>
                  <dd className="text-[#ebe2d3]/72">{base.tastingStages.finish}</dd>
                </div>
              </dl>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
