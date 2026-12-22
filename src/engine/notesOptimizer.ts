import { GARNISH_OPTIONS, MIXER_OPTIONS, getBaseById } from "./catalog";
import { computeMix } from "./mixingEngine";
import type {
  BaseBeverage,
  ComputedMix,
  FlavorVector,
  IceStyle,
  MixingMode,
  PersonalTasteProfile,
} from "./types";

export type PalateGoalId =
  | "lift-smoke"
  | "bring-fruit"
  | "soften-sweetness"
  | "amplify-spice"
  | "smooth-mellow";

export interface PalateGoal {
  id: PalateGoalId;
  label: string;
  description: string;
}

export interface OptimizedSuggestion {
  rank: number;
  mixerId: string;
  garnishId: string;
  iceStyle: IceStyle;
  mode: MixingMode;
  mix: ComputedMix;
  score: number;
  rationale: string;
}

export interface OptimizationResult {
  goal: PalateGoal;
  suggestions: OptimizedSuggestion[];
  /** Honest quiet note when the bottle itself carries very little of the requested character. */
  noteNotice?: string;
}

export const PALATE_GOALS: PalateGoal[] = [
  {
    id: "lift-smoke",
    label: "Lift the smoke",
    description: "Keep the pour clean so peat, char, and roasted oak stay forward.",
  },
  {
    id: "bring-fruit",
    label: "Bring out fruit & citrus",
    description: "Open orchard, tropical, or citrus notes with gentle aromatic lift.",
  },
  {
    id: "soften-sweetness",
    label: "Soften the sweetness",
    description: "Trim cloying edges with crisp dilution and dry citrus balance.",
  },
  {
    id: "amplify-spice",
    label: "Amplify spice & warmth",
    description: "Preserve pepper, clove, and warming barrel character.",
  },
  {
    id: "smooth-mellow",
    label: "Keep it smooth & mellow",
    description: "Round off sharp edges for an easy, poised glass.",
  },
];

const ICE_STYLES: IceStyle[] = ["none", "sphere", "large-cube", "cubes"];
const MODES: MixingMode[] = ["classic", "golden", "personal"];

const ICE_PHRASE: Record<IceStyle, string> = {
  none: "without ice",
  sphere: "over a single sphere",
  "large-cube": "over a large cube",
  cubes: "over clear cubes",
};

function getGoalById(goalId: PalateGoalId): PalateGoal {
  return PALATE_GOALS.find((g) => g.id === goalId) ?? PALATE_GOALS[0];
}

function getNoteNotice(base: BaseBeverage, goalId: PalateGoalId): string | undefined {
  switch (goalId) {
    case "lift-smoke":
      if (base.flavor.smokiness <= 1) {
        return `${base.shortName} carries virtually no smoke — these pours keep its natural character cleanest without pretending to add peat.`;
      }
      return undefined;
    case "bring-fruit":
      if (base.flavor.fruitiness <= 2) {
        return `${base.shortName} has restrained natural fruit — these serves lean on bright citrus garnish and light mixers to freshen the glass.`;
      }
      return undefined;
    case "soften-sweetness":
      if (base.flavor.sweetness <= 3) {
        return `${base.shortName} is already quite dry — these pours simply keep the finish crisp and unsweetened.`;
      }
      return undefined;
    case "amplify-spice":
      if (base.flavor.spice <= 2) {
        return `${base.shortName} leans soft rather than spiced — these pours preserve what gentle warmth is present without overpowering it.`;
      }
      return undefined;
    case "smooth-mellow":
      return undefined;
  }
}

function scoreCandidate(
  base: BaseBeverage,
  mix: ComputedMix,
  goalId: PalateGoalId
): number {
  const f = mix.resultingFlavor;
  const qualityTie = mix.compatibilityScore * 0.16 + mix.balanceScore * 0.1;

  switch (goalId) {
    case "lift-smoke": {
      // Preserve smoke and body; reward water/neat opening aromatics without sweet masking
      const mixerBonus =
        mix.mixer.id === "water"
          ? 7.5
          : mix.mixer.isNeat
          ? 6.5
          : mix.mixer.id === "soda"
          ? 4.0
          : mix.mixer.sweetness >= 6
          ? -6.5
          : -1.5;
      const iceBonus =
        mix.iceStyle === "sphere"
          ? 1.2
          : mix.iceStyle === "large-cube"
          ? 1.4
          : mix.iceStyle === "none"
          ? 1.0
          : -0.6;
      const garnishBonus =
        mix.garnish.id === "orange"
          ? 1.4
          : mix.garnish.id === "none"
          ? 1.2
          : mix.garnish.id === "lemon"
          ? 0.6
          : -0.5;
      return (
        f.smokiness * 8.5 +
        f.body * 1.8 -
        mix.mixer.sweetness * 1.4 +
        mixerBonus +
        iceBonus +
        garnishBonus +
        qualityTie
      );
    }

    case "bring-fruit": {
      const citrusGarnishBonus =
        mix.garnish.id === "orange"
          ? 2.6
          : mix.garnish.id === "lemon"
          ? 2.4
          : mix.garnish.id === "lime"
          ? 2.0
          : mix.garnish.id === "mint"
          ? 0.4
          : -1.2;
      const mixerBonus =
        mix.mixer.id === "soda"
          ? 3.0
          : mix.mixer.id === "tonic"
          ? 2.6
          : mix.mixer.id === "ginger-ale"
          ? 2.2
          : mix.mixer.id === "water"
          ? 1.5
          : mix.mixer.id === "cola"
          ? -3.2
          : 0.4;
      return (
        f.fruitiness * 8.2 +
        f.freshness * 2.1 +
        mix.mixer.citrusLift * 0.7 -
        Math.max(0, mix.mixer.sweetness - 6) * 1.8 +
        citrusGarnishBonus +
        mixerBonus +
        qualityTie
      );
    }

    case "soften-sweetness": {
      const dryMixerBonus =
        mix.mixer.id === "soda"
          ? 5.0
          : mix.mixer.id === "tonic"
          ? 4.6
          : mix.mixer.id === "water"
          ? 3.8
          : mix.mixer.isNeat
          ? 0.8
          : -5.5;
      const tartGarnishBonus =
        mix.garnish.id === "lime"
          ? 3.2
          : mix.garnish.id === "lemon"
          ? 2.4
          : mix.garnish.id === "mint"
          ? 1.0
          : mix.garnish.id === "orange"
          ? -0.8
          : 0.2;
      return (
        (10 - f.sweetness) * 7.8 +
        f.freshness * 2.4 +
        mix.mixer.bitterness * 0.9 -
        mix.mixer.sweetness * 2.0 +
        dryMixerBonus +
        tartGarnishBonus +
        qualityTie
      );
    }

    case "amplify-spice": {
      const spiceMixerBonus =
        mix.mixer.isNeat
          ? 5.0
          : mix.mixer.id === "water"
          ? 4.5
          : mix.mixer.id === "ginger-ale"
          ? 5.2
          : mix.mixer.id === "soda"
          ? 1.8
          : mix.mixer.id === "cola"
          ? 0.2
          : -2.0;
      const iceBonus =
        mix.iceStyle === "none"
          ? 1.8
          : mix.iceStyle === "sphere"
          ? 1.4
          : mix.iceStyle === "large-cube"
          ? 1.2
          : -0.8;
      return (
        f.spice * 8.0 +
        f.body * 2.2 -
        mix.dilutionMl * 0.14 -
        Math.max(0, mix.mixer.sweetness - 6) * 1.4 +
        spiceMixerBonus +
        iceBonus +
        qualityTie
      );
    }

    case "smooth-mellow": {
      // Soften proof heat and sharp fizz; favor rounded sweetness around 5.0 and high balance
      const targetAbv = Math.min(26, base.abv * 0.65);
      const abvDistance = Math.abs(mix.finalAbv - targetAbv);
      const sweetnessDistance = Math.abs(f.sweetness - 5.0);
      const mellowMixerBonus =
        mix.mixer.id === "water"
          ? 6.5
          : mix.mixer.id === "soda"
          ? 3.8
          : mix.mixer.id === "ginger-ale"
          ? 2.0
          : mix.mixer.isNeat
          ? base.abv >= 46
            ? -2.8
            : 0.8
          : 0.5;
      const iceBonus =
        mix.iceStyle === "sphere"
          ? 3.0
          : mix.iceStyle === "large-cube"
          ? 2.8
          : mix.iceStyle === "cubes"
          ? 1.0
          : -1.5;
      const harshPenalty =
        (mix.mixer.bitterness >= 6 ? 2.5 : 0) +
        (mix.mixer.carbonation >= 9 ? 1.0 : 0);

      return (
        mix.balanceScore * 0.85 +
        mix.compatibilityScore * 0.45 -
        abvDistance * 0.85 -
        sweetnessDistance * 2.4 +
        f.body * 1.2 +
        mellowMixerBonus +
        iceBonus -
        harshPenalty
      );
    }
  }
}

function buildRationale(
  base: BaseBeverage,
  mix: ComputedMix,
  goalId: PalateGoalId
): string {
  const iceText = ICE_PHRASE[mix.iceStyle];
  const garnishPhrase =
    mix.garnish.kind === "none"
      ? ""
      : ` and ${mix.garnish.name.toLowerCase()}`;
  const noteLead = base.tastingNotes[0]?.toLowerCase() ?? "core notes";
  const mixerLead = mix.mixer.isNeat ? "A neat pour" : mix.mixer.name;

  switch (goalId) {
    case "lift-smoke":
      if (base.flavor.smokiness <= 1) {
        return mix.mixer.isNeat
          ? `Served neat ${iceText}${garnishPhrase} to keep ${base.shortName} transparent and true to its clean, unsmoked profile.`
          : `${mix.mixer.name} ${iceText}${garnishPhrase} keeps the palate uncluttered and faithful to the bottle’s real notes.`;
      }
      if (mix.mixer.id === "water") {
        return `A measured splash of spring water ${iceText}${garnishPhrase} opens proof heat gently so the smoke sits cleanly forward.`;
      }
      if (mix.mixer.isNeat) {
        return `Pouring neat ${iceText}${garnishPhrase} preserves every layer of smoke and ${noteLead} with zero sweet interference.`;
      }
      return `${mix.mixer.sweetness <= 4 ? `Dry ${mix.mixer.shortName.toLowerCase()}` : mix.mixer.name} ${iceText}${garnishPhrase} lifts aromatics lightly while keeping smoke intact.`;

    case "bring-fruit":
      if (base.flavor.fruitiness <= 2) {
        return `${mixerLead} ${iceText}${garnishPhrase} adds clean citrus brightness alongside ${base.shortName}’s subtle ${noteLead}.`;
      }
      if (mix.garnish.kind === "orange" || mix.garnish.kind === "lemon" || mix.garnish.kind === "lime") {
        return `${mixerLead} with ${mix.garnish.name.toLowerCase()} ${iceText} draws out existing fruit and keeps the finish bright.`;
      }
      return `${mixerLead} ${iceText}${garnishPhrase} lengthens ${base.shortName}’s natural fruit without weighing down the nose.`;

    case "soften-sweetness":
      if (base.flavor.sweetness <= 3) {
        return `${mixerLead} ${iceText}${garnishPhrase} keeps an already dry bottle crisp and refreshing from start to close.`;
      }
      if (mix.mixer.isNeat) {
        return `Serving neat ${iceText}${garnishPhrase} avoids added sugar while keeping ${noteLead} poised and clean.`;
      }
      if (mix.mixer.sweetness === 0) {
        return `Unsweetened ${mix.mixer.shortName.toLowerCase()} ${iceText}${garnishPhrase} eases richness while letting ${noteLead} stay clear.`;
      }
      return `${mix.mixer.sweetness <= 4 ? `Dry ${mix.mixer.shortName.toLowerCase()}` : mix.mixer.name} ${iceText}${garnishPhrase} reins in sweetness with crisp balance while preserving ${noteLead}.`;

    case "amplify-spice":
      if (base.flavor.spice <= 2) {
        return `${mixerLead} ${iceText}${garnishPhrase} keeps ${base.shortName}’s gentle warmth intact without burying it.`;
      }
      if (mix.mixer.id === "ginger-ale") {
        return `Dry ginger ale ${iceText}${garnishPhrase} echoes the bottle’s existing warmth while keeping the drink brisk.`;
      }
      if (mix.mixer.id === "water") {
        return `Light spring water ${iceText}${garnishPhrase} loosens proof heat so the natural spice unfolds calmly.`;
      }
      return `${mix.mixer.isNeat ? "Serving neat" : mix.mixer.name} ${iceText}${garnishPhrase} keeps body dense and spice forward.`;

    case "smooth-mellow":
      if (mix.mixer.id === "water") {
        return `Spring water ${iceText}${garnishPhrase} gently softens alcohol warmth (${mix.finalAbv}% in glass) for an unhurried, rounded sip.`;
      }
      return `${mixerLead} ${iceText}${garnishPhrase} balances strength at ${mix.finalAbv}% ABV with a calm, polished finish.`;
  }
}

export function optimizeForTargetVector(params: {
  baseId: string;
  target: Partial<FlavorVector>;
  baseline: FlavorVector;
  pegMl: number;
  profile: PersonalTasteProfile;
  limit?: number;
}): OptimizedSuggestion[] {
  const { baseId, target, baseline, pegMl, profile, limit = 3 } = params;
  const axes: Array<keyof FlavorVector> = [
    "sweetness",
    "smokiness",
    "fruitiness",
    "spice",
    "body",
    "freshness",
  ];

  // Weight axes more heavily when the user explicitly dragged them further away
  const activeAxes = axes.filter((axis) => target[axis] !== undefined);
  const weights = new Map<keyof FlavorVector, number>();
  for (const axis of axes) {
    const desired = target[axis];
    if (desired === undefined) {
      weights.set(axis, 0.35);
    } else {
      const delta = Math.abs(desired - baseline[axis]);
      weights.set(axis, 1.5 + delta * 1.15);
    }
  }

  const labelMap: Record<keyof FlavorVector, string> = {
    sweetness: "sweetness",
    smokiness: "smoke",
    fruitiness: "fruit",
    spice: "spice",
    body: "body",
    freshness: "freshness",
  };

  const bestByServe = new Map<string, OptimizedSuggestion>();

  for (const mixer of MIXER_OPTIONS) {
    for (const garnish of GARNISH_OPTIONS) {
      for (const iceStyle of ICE_STYLES) {
        for (const mode of MODES) {
          const mix = computeMix({
            baseId,
            mixerId: mixer.id,
            garnishId: garnish.id,
            mode,
            withIce: iceStyle !== "none",
            iceStyle,
            profile,
            customBaseMl: pegMl,
          });

          let weightedSqErr = 0;
          let weightSum = 0;
          for (const axis of axes) {
            const desired = target[axis] ?? baseline[axis];
            const w = weights.get(axis) ?? 1;
            const diff = mix.resultingFlavor[axis] - desired;
            weightedSqErr += w * diff * diff;
            weightSum += w;
          }
          const rmse = Math.sqrt(weightedSqErr / Math.max(1, weightSum));
          const score =
            Math.max(0, 100 - rmse * 22) +
            mix.compatibilityScore * 0.08 +
            (mode === "classic" ? 0.6 : 0);

          const serveKey = `${mixer.id}|${garnish.id}|${iceStyle}`;
          const prev = bestByServe.get(serveKey);
          if (!prev || score > prev.score) {
            const mixerLead = mix.mixer.isNeat ? "A neat pour" : mix.mixer.name;
            const iceText = ICE_PHRASE[iceStyle];
            const garnishText =
              garnish.kind !== "none"
                ? ` with ${garnish.name.toLowerCase()}`
                : "";

            // Summarize the 2 strongest dragged axes cleanly
            const focusAxes = [...activeAxes]
              .sort(
                (a, b) =>
                  Math.abs((target[b] ?? baseline[b]) - baseline[b]) -
                  Math.abs((target[a] ?? baseline[a]) - baseline[a])
              )
              .slice(0, 2);

            const focusText =
              focusAxes.length > 0
                ? `brings ${focusAxes
                    .map(
                      (ax) =>
                        `${labelMap[ax]} to ${mix.resultingFlavor[ax].toFixed(1)}`
                    )
                    .join(" and ")}`
                : `lands closest to your balance at ${mix.finalAbv}% ABV`;

            bestByServe.set(serveKey, {
              rank: 0,
              mixerId: mixer.id,
              garnishId: garnish.id,
              iceStyle,
              mode,
              mix,
              score,
              rationale: `${mixerLead} ${iceText}${garnishText} ${focusText}.`,
            });
          }
        }
      }
    }
  }

  return Array.from(bestByServe.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

export function optimizeForGoal(params: {
  baseId: string;
  goalId: PalateGoalId;
  pegMl: number;
  profile: PersonalTasteProfile;
  limit?: number;
}): OptimizationResult {
  const { baseId, goalId, pegMl, profile, limit = 3 } = params;
  const base = getBaseById(baseId);
  const goal = getGoalById(goalId);
  const noteNotice = getNoteNotice(base, goalId);

  if (limit <= 0) {
    return { goal, suggestions: [], noteNotice };
  }

  interface Candidate {
    mixerId: string;
    garnishId: string;
    iceStyle: IceStyle;
    mode: MixingMode;
    mix: ComputedMix;
    score: number;
    key: string;
  }

  const candidates: Candidate[] = [];

  for (const mixer of MIXER_OPTIONS) {
    for (const garnish of GARNISH_OPTIONS) {
      for (const iceStyle of ICE_STYLES) {
        for (const mode of MODES) {
          const mix = computeMix({
            baseId: base.id,
            mixerId: mixer.id,
            garnishId: garnish.id,
            mode,
            withIce: iceStyle !== "none",
            iceStyle,
            profile,
            customBaseMl: pegMl,
          });
          const score = scoreCandidate(base, mix, goalId);
          candidates.push({
            mixerId: mixer.id,
            garnishId: garnish.id,
            iceStyle,
            mode,
            mix,
            score,
            key: `${mixer.id}|${garnish.id}|${iceStyle}|${mode}`,
          });
        }
      }
    }
  }

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.mix.compatibilityScore !== a.mix.compatibilityScore) {
      return b.mix.compatibilityScore - a.mix.compatibilityScore;
    }
    if (b.mix.balanceScore !== a.mix.balanceScore) {
      return b.mix.balanceScore - a.mix.balanceScore;
    }
    return a.key.localeCompare(b.key);
  });

  // Pass 1: one best serve per distinct mixer so recommendations are genuinely varied
  const picked: Candidate[] = [];
  const usedMixers = new Set<string>();
  const usedMixerGarnish = new Set<string>();

  for (const c of candidates) {
    if (picked.length >= limit) break;
    if (usedMixers.has(c.mixerId)) continue;
    usedMixers.add(c.mixerId);
    usedMixerGarnish.add(`${c.mixerId}|${c.garnishId}`);
    picked.push(c);
  }

  // Pass 2: if limit exceeds distinct mixer count, fill with distinct (mixer, garnish) pairs
  if (picked.length < limit) {
    for (const c of candidates) {
      if (picked.length >= limit) break;
      const mgKey = `${c.mixerId}|${c.garnishId}`;
      if (usedMixerGarnish.has(mgKey)) continue;
      usedMixerGarnish.add(mgKey);
      picked.push(c);
    }
  }

  const suggestions: OptimizedSuggestion[] = picked.map((c, index) => ({
    rank: index + 1,
    mixerId: c.mixerId,
    garnishId: c.garnishId,
    iceStyle: c.iceStyle,
    mode: c.mode,
    mix: c.mix,
    score: Number(c.score.toFixed(2)),
    rationale: buildRationale(base, c.mix, goalId),
  }));

  return { goal, suggestions, noteNotice };
}
