# Soda Whiskey

An interactive 3D beverage & mixing intelligence studio built with Next.js, React Three Fiber, and a physics-inspired ABV/ratio engine.

## Routes

| Route | Description |
| --- | --- |
| `/` | Scroll-driven 3D landing experience (`Glass → Ice → Pour → Peel`) using a deconstructed tumbler and CC0 lemon model. |
| `/menu` | Signature serve directory for **17 bottles** (6 whisky, 6 rum, 5 vodka) with tasting notes, bartender-recommended ratios, live 3D preview, and one-click load into `/mixture`. |
| `/mixture` | Interactive 3D mixing studio with category/bottle/mixer/ice/garnish controls, live pour animation, slide-over ABV math & guided steps drawer, and persisted pour log. |

## ABV & Ratio Engine

Located in [`src/engine/`](src/engine):

- **Catalog (`catalog.ts`)**: 17 curated spirits across whisky (6), rum (6), and vodka (5), plus mixers and garnishes with flavor vectors and pairing affinities.
- **Mixing Modes (`mixingEngine.ts`)**:
  - **Classic**: Balances each mixer's baseline ratio with ABV scaling and flavor-profile shifts.
  - **Golden (`φ`)**: Uses a `1.618`-inspired proportion (`0.62` baseline for water) adjusted gently for spirit strength.
  - **Personal (`Mine`)**: Starts from the ABV-balanced baseline and adapts over time from one-tap taste feedback (`Too strong`, `Perfect`, `Too sweet`, `Too light`, `More fizz`).
- **Real-time Calculations**:
  - Dynamic ABV scaling relative to a **40% ABV** baseline (higher proof receives more mixer/water; lower proof stays tighter).
  - Flavor-based multiplier adjustments for sweetness, heavy body/smoke, and crispness.
  - Ice melt dilution scaled by spirit strength, producing physical **in-glass ABV%**, fill level, hex color blending, bubble intensity, and compatibility score.
- **Persistence (`src/store/tasteStore.ts`)**: Zustand store persisted to `localStorage` under `soda-whiskey-taste-v2`, with a client hydration guard on `/mixture` to avoid SSR mismatches.

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **3D & Motion**: Three.js, React Three Fiber, Drei, Framer Motion
- **Styling**: Tailwind CSS v4
- **State & Tests**: Zustand, Vitest

## 3D Asset Credits

- **Lemon model** (`public/models/lemon/lemon.gltf`): **Poly Haven** — CC0 (Public Domain). Used in `src/components/three/HeroDrinkScene.tsx`.
- *Note*: `public/models/wine_bottles_01/` is also present as an unused CC0 asset pack and is not imported by the active routes.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification Commands

```bash
npm run test   # Run Vitest unit tests (src/engine/mixingEngine.test.ts)
npm run lint   # Run ESLint
npm run build  # Build production Next.js bundle
```
