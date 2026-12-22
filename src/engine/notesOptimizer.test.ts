import { describe, expect, it } from "vitest";
import { BASE_BEVERAGES, MIXER_OPTIONS } from "./catalog";
import {
  INITIAL_TASTE_PROFILE,
  applyFeedback,
  computeMix,
} from "./mixingEngine";
import { PALATE_GOALS, optimizeForGoal } from "./notesOptimizer";

describe("notesOptimizer", () => {
  it("exposes all 5 palate goals with clear labels and descriptions", () => {
    expect(PALATE_GOALS).toHaveLength(5);
    const ids = PALATE_GOALS.map((g) => g.id);
    expect(ids).toEqual([
      "lift-smoke",
      "bring-fruit",
      "soften-sweetness",
      "amplify-spice",
      "smooth-mellow",
    ]);
    for (const goal of PALATE_GOALS) {
      expect(goal.label.trim().length).toBeGreaterThan(5);
      expect(goal.description.trim().length).toBeGreaterThan(15);
    }
  });

  it("returns 3 distinct mixer suggestions for every bottle x every goal", () => {
    for (const base of BASE_BEVERAGES) {
      for (const goal of PALATE_GOALS) {
        const result = optimizeForGoal({
          baseId: base.id,
          goalId: goal.id,
          pegMl: 45,
          profile: INITIAL_TASTE_PROFILE,
        });

        expect(result.goal.id).toBe(goal.id);
        expect(result.suggestions).toHaveLength(3);

        const ranks = result.suggestions.map((s) => s.rank);
        expect(ranks).toEqual([1, 2, 3]);

        const mixerIds = new Set(result.suggestions.map((s) => s.mixerId));
        expect(mixerIds.size).toBe(3);

        for (const s of result.suggestions) {
          expect(s.mix.baseMl).toBe(45);
          expect(s.rationale.trim().length).toBeGreaterThan(20);
          expect(s.rationale.endsWith(".")).toBe(true);
          expect(Number.isFinite(s.score)).toBe(true);
        }
        // Sorted descending by score
        expect(result.suggestions[0].score).toBeGreaterThanOrEqual(
          result.suggestions[1].score
        );
        expect(result.suggestions[1].score).toBeGreaterThanOrEqual(
          result.suggestions[2].score
        );
      }
    }
  });

  it("is strictly deterministic across repeated calls", () => {
    const first = optimizeForGoal({
      baseId: "jw-black",
      goalId: "lift-smoke",
      pegMl: 60,
      profile: INITIAL_TASTE_PROFILE,
    });
    const second = optimizeForGoal({
      baseId: "jw-black",
      goalId: "lift-smoke",
      pegMl: 60,
      profile: INITIAL_TASTE_PROFILE,
    });

    expect(
      second.suggestions.map((s) => ({
        mixerId: s.mixerId,
        garnishId: s.garnishId,
        iceStyle: s.iceStyle,
        mode: s.mode,
        score: s.score,
        rationale: s.rationale,
      }))
    ).toEqual(
      first.suggestions.map((s) => ({
        mixerId: s.mixerId,
        garnishId: s.garnishId,
        iceStyle: s.iceStyle,
        mode: s.mode,
        score: s.score,
        rationale: s.rationale,
      }))
    );
  });

  it("respects pegMl across small (30), house (45), and large (60) pours", () => {
    for (const pegMl of [30, 45, 60]) {
      const result = optimizeForGoal({
        baseId: "amrut-fusion",
        goalId: "smooth-mellow",
        pegMl,
        profile: INITIAL_TASTE_PROFILE,
      });
      for (const s of result.suggestions) {
        expect(s.mix.baseMl).toBe(pegMl);
      }
    }
  });

  it("respects personal taste profile biases in computed suggestions", () => {
    let profile = INITIAL_TASTE_PROFILE;
    for (let i = 0; i < 4; i++) {
      profile = applyFeedback(profile, "too_strong");
    }

    const result = optimizeForGoal({
      baseId: "old-monk-supreme",
      goalId: "smooth-mellow",
      pegMl: 45,
      profile,
    });

    const personalSuggestion = result.suggestions.find(
      (s) => s.mode === "personal"
    );
    if (personalSuggestion && !personalSuggestion.mix.mixer.isNeat) {
      const baseline = computeMix({
        baseId: "old-monk-supreme",
        mixerId: personalSuggestion.mixerId,
        garnishId: personalSuggestion.garnishId,
        mode: "personal",
        withIce: personalSuggestion.iceStyle !== "none",
        iceStyle: personalSuggestion.iceStyle,
        profile: INITIAL_TASTE_PROFILE,
        customBaseMl: 45,
      });
      expect(personalSuggestion.mix.mixerMl).toBeGreaterThanOrEqual(
        baseline.mixerMl
      );
    }
  });

  it("keeps smoke forward for lift-smoke on smoky whisky and warns on unpeated vodka", () => {
    const amrut = optimizeForGoal({
      baseId: "amrut-fusion",
      goalId: "lift-smoke",
      pegMl: 45,
      profile: INITIAL_TASTE_PROFILE,
    });
    const colaMix = computeMix({
      baseId: "amrut-fusion",
      mixerId: "cola",
      garnishId: "none",
      mode: "classic",
      withIce: true,
      iceStyle: "cubes",
      profile: INITIAL_TASTE_PROFILE,
      customBaseMl: 45,
    });

    expect(amrut.noteNotice).toBeUndefined();
    expect(amrut.suggestions[0].mix.resultingFlavor.smokiness).toBeGreaterThan(
      colaMix.resultingFlavor.smokiness
    );
    expect(amrut.suggestions[0].mixerId).not.toBe("cola");

    const vodka = optimizeForGoal({
      baseId: "grey-goose",
      goalId: "lift-smoke",
      pegMl: 45,
      profile: INITIAL_TASTE_PROFILE,
    });
    expect(vodka.noteNotice).toBeDefined();
    expect(vodka.noteNotice?.toLowerCase()).toContain("no smoke");
  });

  it("softens sweetness on sweet rum and warns honestly on dry vodka", () => {
    const diplomatico = optimizeForGoal({
      baseId: "diplomatico-exclusiva",
      goalId: "soften-sweetness",
      pegMl: 45,
      profile: INITIAL_TASTE_PROFILE,
    });
    const colaMix = computeMix({
      baseId: "diplomatico-exclusiva",
      mixerId: "cola",
      garnishId: "orange",
      mode: "classic",
      withIce: true,
      iceStyle: "cubes",
      profile: INITIAL_TASTE_PROFILE,
      customBaseMl: 45,
    });

    expect(diplomatico.noteNotice).toBeUndefined();
    expect(
      diplomatico.suggestions[0].mix.resultingFlavor.sweetness
    ).toBeLessThan(colaMix.resultingFlavor.sweetness);
    expect(diplomatico.suggestions[0].mixerId).not.toBe("cola");

    const absolut = optimizeForGoal({
      baseId: "absolut",
      goalId: "soften-sweetness",
      pegMl: 45,
      profile: INITIAL_TASTE_PROFILE,
    });
    expect(absolut.noteNotice).toBeDefined();
    expect(absolut.noteNotice?.toLowerCase()).toContain("already quite dry");
  });

  it("highlights fruit on fruity bottles and warns on low-fruit Belvedere", () => {
    const glenfiddich = optimizeForGoal({
      baseId: "glenfiddich-12",
      goalId: "bring-fruit",
      pegMl: 45,
      profile: INITIAL_TASTE_PROFILE,
    });
    expect(glenfiddich.noteNotice).toBeUndefined();
    expect(
      glenfiddich.suggestions[0].mix.resultingFlavor.fruitiness
    ).toBeGreaterThanOrEqual(8);

    const belvedere = optimizeForGoal({
      baseId: "belvedere",
      goalId: "bring-fruit",
      pegMl: 45,
      profile: INITIAL_TASTE_PROFILE,
    });
    expect(belvedere.noteNotice).toBeDefined();
    expect(belvedere.noteNotice?.toLowerCase()).toContain("restrained");
  });

  it("preserves spice & warmth on spiced spirits and warns on soft low-spice bottles", () => {
    const kraken = optimizeForGoal({
      baseId: "kraken-spiced",
      goalId: "amplify-spice",
      pegMl: 45,
      profile: INITIAL_TASTE_PROFILE,
    });
    expect(kraken.noteNotice).toBeUndefined();
    expect(["neat", "water", "ginger-ale"]).toContain(
      kraken.suggestions[0].mixerId
    );

    const malibu = optimizeForGoal({
      baseId: "malibu-coconut",
      goalId: "amplify-spice",
      pegMl: 45,
      profile: INITIAL_TASTE_PROFILE,
    });
    expect(malibu.noteNotice).toBeDefined();
  });

  it("handles limit boundaries (0, 1, and > mixer count)", () => {
    const zero = optimizeForGoal({
      baseId: "jw-black",
      goalId: "smooth-mellow",
      pegMl: 45,
      profile: INITIAL_TASTE_PROFILE,
      limit: 0,
    });
    expect(zero.suggestions).toHaveLength(0);

    const one = optimizeForGoal({
      baseId: "jw-black",
      goalId: "smooth-mellow",
      pegMl: 45,
      profile: INITIAL_TASTE_PROFILE,
      limit: 1,
    });
    expect(one.suggestions).toHaveLength(1);
    expect(one.suggestions[0].rank).toBe(1);

    const many = optimizeForGoal({
      baseId: "jw-black",
      goalId: "smooth-mellow",
      pegMl: 45,
      profile: INITIAL_TASTE_PROFILE,
      limit: 10,
    });
    expect(many.suggestions).toHaveLength(10);
    // First 6 should cover all distinct mixers
    const firstSixMixers = new Set(
      many.suggestions.slice(0, MIXER_OPTIONS.length).map((s) => s.mixerId)
    );
    expect(firstSixMixers.size).toBe(MIXER_OPTIONS.length);
  });

  it("produces clean, honest rationales without raw catalog labels or dropped garnishes", () => {
    for (const pegMl of [30, 45, 60]) {
      for (const base of BASE_BEVERAGES) {
        for (const goal of PALATE_GOALS) {
          const result = optimizeForGoal({
            baseId: base.id,
            goalId: goal.id,
            pegMl,
            profile: INITIAL_TASTE_PROFILE,
          });
          for (const s of result.suggestions) {
            expect(s.rationale).not.toContain("Neat (No Mixer)");
            expect(s.rationale.toLowerCase()).not.toContain("dry cola");
            if (base.category !== "whisky") {
              expect(s.rationale.toLowerCase()).not.toContain("unpeated");
            }
            if (s.garnishId !== "none") {
              expect(s.rationale.toLowerCase()).toContain(
                s.mix.garnish.name.toLowerCase()
              );
            }
          }
        }
      }
    }

    // Also ensure limit > mixer count never emits "Dry cola" or raw neat names
    const expanded = optimizeForGoal({
      baseId: "jw-black",
      goalId: "soften-sweetness",
      pegMl: 45,
      profile: INITIAL_TASTE_PROFILE,
      limit: 12,
    });
    for (const s of expanded.suggestions) {
      expect(s.rationale).not.toContain("Neat (No Mixer)");
      expect(s.rationale.toLowerCase()).not.toContain("dry cola");
    }
  });
});
