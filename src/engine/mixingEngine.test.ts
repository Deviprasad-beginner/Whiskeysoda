import { describe, expect, it } from "vitest";
import { BASE_BEVERAGES, MIXER_OPTIONS } from "./catalog";
import {
  INITIAL_TASTE_PROFILE,
  applyFeedback,
  blendHexColors,
  computeMix,
} from "./mixingEngine";

describe("catalog", () => {
  it("contains 17 iconic bottles across whisky (6), rum (6), and vodka (5)", () => {
    expect(BASE_BEVERAGES).toHaveLength(17);
    expect(BASE_BEVERAGES.filter((b) => b.category === "whisky")).toHaveLength(6);
    expect(BASE_BEVERAGES.filter((b) => b.category === "rum")).toHaveLength(6);
    expect(BASE_BEVERAGES.filter((b) => b.category === "vodka")).toHaveLength(5);
  });
});

describe("mixingEngine", () => {
  it("blends base and mixer colors smoothly", () => {
    expect(blendHexColors("#000000", "#ffffff", 0)).toBe("#000000");
    expect(blendHexColors("#000000", "#ffffff", 1)).toBe("#ffffff");
    expect(blendHexColors("#000000", "#ffffff", 0.5)).toBe("#808080");
  });

  it("produces distinct ratios for classic and golden ratio modes", () => {
    const classic = computeMix({
      baseId: "glenfiddich-12",
      mixerId: "soda",
      garnishId: "lemon",
      mode: "classic",
      withIce: true,
      profile: INITIAL_TASTE_PROFILE,
    });

    const golden = computeMix({
      baseId: "glenfiddich-12",
      mixerId: "soda",
      garnishId: "lemon",
      mode: "golden",
      withIce: true,
      profile: INITIAL_TASTE_PROFILE,
    });

    expect(golden.mixerMl).toBeLessThan(classic.mixerMl);
    expect(golden.explanation).toContain("1.62");
  });

  it("scales mixer higher for Amrut Fusion (50%) than Glenfiddich 12 (40%)", () => {
    const amrut = computeMix({
      baseId: "amrut-fusion",
      mixerId: "soda",
      garnishId: "orange",
      mode: "classic",
      withIce: true,
      profile: INITIAL_TASTE_PROFILE,
    });
    const glenfiddich = computeMix({
      baseId: "glenfiddich-12",
      mixerId: "soda",
      garnishId: "lemon",
      mode: "classic",
      withIce: true,
      profile: INITIAL_TASTE_PROFILE,
    });

    expect(amrut.abvScale).toBeGreaterThan(glenfiddich.abvScale);
    expect(amrut.mixerMl / amrut.baseMl).toBeGreaterThan(
      glenfiddich.mixerMl / glenfiddich.baseMl
    );
  });

  it("never drops water down to a tiny 5 ml splash even with max stronger preference", () => {
    let profile = INITIAL_TASTE_PROFILE;
    for (let i = 0; i < 6; i++) {
      profile = applyFeedback(profile, "too_diluted");
    }
    const ryeWater = computeMix({
      baseId: "jw-red",
      mixerId: "water",
      garnishId: "lemon",
      mode: "personal",
      withIce: true,
      profile,
    });
    expect(ryeWater.mixerMl).toBeGreaterThanOrEqual(15);
  });

  it("shifts personal mix lighter after repeated too_strong feedback", () => {
    const baseline = computeMix({
      baseId: "old-monk-supreme",
      mixerId: "cola",
      garnishId: "lemon",
      mode: "personal",
      withIce: true,
      profile: INITIAL_TASTE_PROFILE,
    });

    let profile = INITIAL_TASTE_PROFILE;
    profile = applyFeedback(profile, "too_strong");
    profile = applyFeedback(profile, "too_strong");

    const updated = computeMix({
      baseId: "old-monk-supreme",
      mixerId: "cola",
      garnishId: "lemon",
      mode: "personal",
      withIce: true,
      profile,
    });

    expect(updated.mixerMl).toBeGreaterThan(baseline.mixerMl);
    expect(updated.explanation).toContain("+");
  });

  it("returns zero bubbles and zero mixer ml for neat serves", () => {
    const neat = computeMix({
      baseId: "diplomatico-exclusiva",
      mixerId: "neat",
      garnishId: "none",
      mode: "classic",
      withIce: false,
      profile: INITIAL_TASTE_PROFILE,
    });

    expect(neat.mixerMl).toBe(0);
    expect(neat.bubbleIntensity).toBe(0);
    expect(neat.ratioLabel).toBe("Neat");
  });

  it("computes cleanly for every bottle x mixer x mode combination", () => {
    for (const base of BASE_BEVERAGES) {
      for (const mixer of MIXER_OPTIONS) {
        for (const mode of ["classic", "golden", "personal"] as const) {
          const mix = computeMix({
            baseId: base.id,
            mixerId: mixer.id,
            garnishId: "lemon",
            mode,
            withIce: true,
            profile: INITIAL_TASTE_PROFILE,
          });
          expect(mix.baseMl).toBeGreaterThan(0);
          expect(mix.totalMl).toBeGreaterThan(0);
          expect(mix.finalAbv).toBeGreaterThan(0);
          expect(mix.finalAbv).toBeLessThanOrEqual(base.abv);
        }
      }
    }
  });
});
