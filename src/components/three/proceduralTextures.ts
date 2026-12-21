import * as THREE from "three";

/**
 * Generates a realistic radial citrus slice canvas texture (juice vesicles,
 * organic pith fibers, slight natural asymmetry).
 */
export function createCitrusTexture(kind: "lemon" | "lime"): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2;

  const isLemon = kind === "lemon";
  const rindOuter = isLemon ? "#d9a918" : "#3f7a1f";
  const rindInner = isLemon ? "#f1cd3d" : "#5ea12e";
  const pithColor = "#f7f3e3";
  const pulpDeep = isLemon ? "#e0a914" : "#6ca82d";
  const pulpLight = isLemon ? "#fae472" : "#b8e36b";

  // Rind base
  const rindGrad = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r);
  rindGrad.addColorStop(0, rindInner);
  rindGrad.addColorStop(1, rindOuter);
  ctx.fillStyle = rindGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Pith ring
  ctx.fillStyle = pithColor;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
  ctx.fill();

  // Soft pith texture speckles
  for (let i = 0; i < 400; i++) {
    const ang = (i * 2.3999) % (Math.PI * 2);
    const rad = r * (0.76 + ((i * 19) % 12) / 100);
    ctx.fillStyle = "rgba(225, 215, 190, 0.35)";
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pulp wedges (9 organic segments)
  const segments = 9;
  const gap = 0.055;
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2 + gap;
    const a1 = ((i + 1) / segments) * Math.PI * 2 - gap;
    const segGrad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r * 0.78);
    segGrad.addColorStop(0, pithColor);
    segGrad.addColorStop(0.18, pulpLight);
    segGrad.addColorStop(0.7, pulpDeep);
    segGrad.addColorStop(1, pulpLight);

    ctx.fillStyle = segGrad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r * 0.78, a0, a1);
    ctx.closePath();
    ctx.fill();

    // Individual juice vesicles radiating inside each segment
    ctx.save();
    ctx.clip();
    const vesicles = 44;
    for (let v = 0; v < vesicles; v++) {
      const f = (v + 0.5) / vesicles;
      const va = a0 + (a1 - a0) * (((v * 37) % 100) / 100);
      const vDist = r * (0.16 + f * 0.58);
      const vx = cx + Math.cos(va) * vDist;
      const vy = cy + Math.sin(va) * vDist;
      ctx.save();
      ctx.translate(vx, vy);
      ctx.rotate(va);
      ctx.fillStyle =
        v % 2 === 0 ? "rgba(255, 250, 210, 0.36)" : "rgba(180, 125, 10, 0.22)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 10 + (v % 6), 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Organic center pith star
  ctx.fillStyle = pithColor;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.1, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates a subtle dimpled citrus rind bump map.
 */
export function createRindBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % size;
    const y = (i * 139) % size;
    const rad = 1.5 + (i % 3);
    ctx.fillStyle = i % 2 === 0 ? "rgba(40,40,40,0.45)" : "rgba(215,215,215,0.35)";
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Generates a subtle condensation droplet bump texture for chilled glass.
 */
export function createCondensationTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = (i * 97 + (i % 7) * 19) % size;
    const y = ((i * 151) % (size * 0.85)) + size * 0.08;
    const r = 1.2 + ((i * 13) % 45) / 10;
    const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.65)");
    g.addColorStop(0.6, "rgba(200,200,200,0.4)");
    g.addColorStop(1, "rgba(128,128,128,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.85, r * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
