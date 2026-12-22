import { getBaseById, getGarnishById, getMixerById } from "./catalog";
import type {
  BaseBeverage,
  ComputedMix,
  FeedbackTag,
  FlavorVector,
  GarnishOption,
  GlassType,
  IceStyle,
  MixerOption,
  MixingMode,
  PersonalTasteProfile,
  TastingStages,
} from "./types";

const PHI = 1.618;
const REF_ABV = 40;

export const INITIAL_TASTE_PROFILE: PersonalTasteProfile = {
  strengthBias: 0,
  sweetnessBias: 0,
  fizzBias: 0,
  feedbackCount: 0,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundToFive(value: number): number {
  return Math.round(value / 5) * 5;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function toHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => clamp(Math.round(v), 0, 255);
  return (
    "#" +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

/**
 * Mixes two hex colors weighted by `weight` (0 = full a, 1 = full b).
 */
export function blendHexColors(a: string, b: string, weight: number): string {
  const w = clamp(weight, 0, 1);
  const [r1, g1, b1] = parseHex(a);
  const [r2, g2, b2] = parseHex(b);
  return toHex(r1 + (r2 - r1) * w, g1 + (g2 - g1) * w, b1 + (b2 - b1) * w);
}

/**
 * Computes the ABV-driven scaling factor relative to a 40% ABV baseline.
 * - High-proof (e.g., 58% cask strength, 63% overproof) scales UP for more dilution/mixer.
 * - Low-proof (e.g., 21% coconut rum, 30% botanical vodka) scales DOWN to avoid washing out flavor.
 */
export function computeAbvScale(abv: number, isWater: boolean): number {
  if (isWater) {
    // Water opens up high-proof spirits more aggressively, minimal splash for low-ABV
    return clamp(1 + (abv - REF_ABV) / 22, 0.35, 2.2);
  }
  // Sparkling mixers scale smoothly with alcohol strength
  return clamp(1 + (abv - REF_ABV) / 80, 0.72, 1.35);
}

/**
 * Computes a gentle flavor-profile shift on the mixer ratio multiplier.
 */
export function computeFlavorShift(
  base: BaseBeverage,
  mixer: MixerOption
): number {
  if (mixer.isNeat) return 0;

  let shift = 0;

  // Sweet base + sweet mixer: trim slightly so drink isn't cloying
  if (base.flavor.sweetness >= 7 && mixer.sweetness >= 6) {
    shift -= 0.18;
  }

  // Heavy body or intense smoke loves a slightly longer sparkling or water pour
  if (base.flavor.body >= 8 || base.flavor.smokiness >= 7) {
    shift += mixer.id === "water" ? 0.1 : 0.12;
  }

  // Light, crisp bases stay tighter and fresher without over-dilution
  if (base.flavor.freshness >= 8 && base.flavor.body <= 4) {
    shift -= mixer.id === "water" ? 0.05 : 0.08;
  }

  return Number(shift.toFixed(2));
}

/**
 * Scores compatibility (0..100) between a base beverage, mixer, and garnish,
 * factoring in both flavor affinities and ABV suitability.
 */
export function scoreCompatibility(
  base: BaseBeverage,
  mixer: MixerOption,
  garnish: GarnishOption
): number {
  let score = 68;

  const affinityIndex = base.affinities.indexOf(mixer.id);
  if (affinityIndex === 0) score += 26;
  else if (affinityIndex === 1) score += 20;
  else if (affinityIndex === 2) score += 13;
  else if (affinityIndex === 3) score += 6;
  else score -= 8;

  // Balance sweetness: very sweet base + very sweet mixer loses slight points
  if (base.flavor.sweetness >= 7 && mixer.sweetness >= 7) {
    score -= 4;
  }
  // Smoky base loves clean water or soda
  if (base.flavor.smokiness >= 7 && (mixer.id === "water" || mixer.id === "soda")) {
    score += 4;
  }
  // High-ABV spirits love water/soda to soften proof heat
  if (base.abv >= 55 && (mixer.id === "water" || mixer.id === "soda")) {
    score += 4;
  }
  if (base.abv >= 55 && mixer.isNeat) {
    score -= 4;
  }
  // Low-ABV spirits rarely benefit from plain water
  if (base.abv <= 30 && mixer.id === "water") {
    score -= 6;
  }
  // Neutral vodka + heavy cola isn't a classic peak pairing unless affinity
  if (base.category === "vodka" && mixer.id === "cola" && affinityIndex === -1) {
    score -= 4;
  }

  // Garnish harmony
  if (base.garnishAffinities.includes(garnish.id)) {
    score += 6;
  } else if (garnish.id !== "none") {
    score -= 2;
  }

  return clamp(Math.round(score), 35, 99);
}

export function resolveGlassType(
  base: BaseBeverage,
  mixer: MixerOption
): GlassType {
  if (base.category === "rum") {
    return "rum";
  }
  if (mixer.isNeat || mixer.id === "water") {
    return "rocks";
  }
  if (mixer.carbonation >= 7) {
    return "highball";
  }
  return base.defaultGlass;
}

export function applyFeedback(
  profile: PersonalTasteProfile,
  feedback: FeedbackTag
): PersonalTasteProfile {
  const step = 0.22;
  const next: PersonalTasteProfile = {
    ...profile,
    feedbackCount: profile.feedbackCount + 1,
    lastFeedback: feedback,
  };

  switch (feedback) {
    case "too_strong":
      next.strengthBias = clamp(profile.strengthBias - step, -1, 1);
      break;
    case "too_diluted":
      next.strengthBias = clamp(profile.strengthBias + step, -1, 1);
      break;
    case "too_sweet":
      next.sweetnessBias = clamp(profile.sweetnessBias - step, -1, 1);
      break;
    case "too_flat":
      next.fizzBias = clamp(profile.fizzBias + step, -1, 1);
      break;
    case "just_right":
      break;
  }

  return next;
}

const ICE_DILUTION_FACTOR: Record<IceStyle, number> = {
  none: 0,
  sphere: 0.55,
  "large-cube": 0.7,
  cubes: 1.0,
};

function resolveIceStyle(withIce: boolean, iceStyle?: IceStyle): IceStyle {
  if (iceStyle) return iceStyle;
  return withIce ? "cubes" : "none";
}

function buildResultingStages(
  base: BaseBeverage,
  mixer: MixerOption,
  garnish: GarnishOption,
  iceStyle: IceStyle
): TastingStages {
  const garnishNose =
    garnish.kind === "lemon"
      ? " bright lemon zest"
      : garnish.kind === "orange"
      ? " expressed orange oils"
      : garnish.kind === "lime"
      ? " crisp pressed lime"
      : garnish.kind === "mint"
      ? " cool garden mint"
      : "";

  const icePhrase =
    iceStyle === "sphere"
      ? "slow-chilled over a clear sphere"
      : iceStyle === "large-cube"
      ? "poised over a single crystal cube"
      : iceStyle === "cubes"
      ? "brightened over ice"
      : "";

  if (mixer.isNeat) {
    if (iceStyle === "none" && !garnishNose) {
      return base.tastingStages;
    }
    return {
      nose: garnishNose
        ? `${base.tastingStages.nose.replace(/\.$/, "")}, lifted by${garnishNose}.`
        : base.tastingStages.nose,
      palate: icePhrase
        ? `${base.tastingStages.palate.replace(/\.$/, "")} — ${icePhrase}.`
        : base.tastingStages.palate,
      finish: icePhrase
        ? `Cleaner and slightly softer on the close, ${icePhrase}.`
        : base.tastingStages.finish,
    };
  }

  switch (mixer.id) {
    case "soda":
      return {
        nose: `Lifted ${base.tastingNotes[0].toLowerCase()} with crisp effervescence${garnishNose ? ` and${garnishNose}` : ""}.`,
        palate: `${base.tastingNotes[1]} lengthened by fine soda sparkle${icePhrase ? `, ${icePhrase}` : ""}.`,
        finish: `Clean, brisk, and refreshing with a whisper of ${base.tastingNotes[2].toLowerCase()}.`,
      };
    case "cola":
      return {
        nose: `Caramelized citrus and dark spice meeting ${base.tastingNotes[0].toLowerCase()}${garnishNose ? ` with${garnishNose}` : ""}.`,
        palate: `Rounded dark sweetness weaving ${base.tastingNotes[1].toLowerCase()} through spiced cola fizz${icePhrase ? `, ${icePhrase}` : ""}.`,
        finish: `Smooth, warming, and gently sweet with lingering ${base.tastingNotes[2].toLowerCase()}.`,
      };
    case "water":
      return {
        nose: `Gently opened aromatics — ${base.tastingNotes[0].toLowerCase()} and ${base.tastingNotes[1].toLowerCase()} bloom cleanly${garnishNose ? ` with${garnishNose}` : ""}.`,
        palate: `Proof heat softens, revealing silky texture and deeper ${base.tastingNotes[1].toLowerCase()}${icePhrase ? `, ${icePhrase}` : ""}.`,
        finish: `Unrushed and supple with extended ${base.tastingNotes[2].toLowerCase()}.`,
      };
    case "ginger-ale":
      return {
        nose: `Zesty spiced ginger lifting ${base.tastingNotes[0].toLowerCase()}${garnishNose ? ` and${garnishNose}` : ""}.`,
        palate: `Bright peppered fizz wrapped around warm ${base.tastingNotes[1].toLowerCase()}${icePhrase ? `, ${icePhrase}` : ""}.`,
        finish: `Crisp, aromatic ginger snap over soft ${base.tastingNotes[2].toLowerCase()}.`,
      };
    case "tonic":
      return {
        nose: `Botanical quinine and crisp citrus framing ${base.tastingNotes[0].toLowerCase()}${garnishNose ? ` with${garnishNose}` : ""}.`,
        palate: `Bittersweet effervescence balancing ${base.tastingNotes[1].toLowerCase()} cleanly${icePhrase ? `, ${icePhrase}` : ""}.`,
        finish: `Dry, bright, and poised with a crisp botanical close.`,
      };
    default:
      return base.tastingStages;
  }
}

function buildEtiquetteLine(
  base: BaseBeverage,
  mixer: MixerOption,
  glassType: GlassType,
  iceStyle: IceStyle
): string {
  const chilled = iceStyle !== "none";
  const glassLabel =
    glassType === "highball"
      ? "chilled tall highball glass"
      : glassType === "rum"
      ? chilled
        ? "chilled heavy rum glass"
        : "wide-rimmed rum glass"
      : glassType === "wine"
      ? "stemmed crystal glass"
      : chilled
      ? "chilled heavy rocks glass"
      : "heavy rocks glass";

  if (mixer.isNeat) {
    if (iceStyle === "sphere" || iceStyle === "large-cube") {
      return `Best enjoyed in a ${glassLabel} · Rest 20 seconds as the ice settles.`;
    }
    return base.abv >= 50
      ? `Best enjoyed neat in a tulip or ${glassLabel} · Rest 30 seconds before nosing.`
      : `Best enjoyed neat in a ${glassLabel} · Rest 20 seconds after pouring.`;
  }

  if (mixer.id === "water") {
    return `Best enjoyed in a ${glassLabel} · Add water slowly and swirl once.`;
  }

  if (mixer.carbonation >= 7) {
    return `Best enjoyed in a ${glassLabel} · Lift once gently to preserve sparkle.`;
  }

  return `Best enjoyed in a ${glassLabel} · Rest 20 seconds after pouring.`;
}

function buildSteps(
  base: BaseBeverage,
  mixer: MixerOption,
  garnish: GarnishOption,
  iceStyle: IceStyle,
  baseMl: number,
  mixerMl: number
): string[] {
  const steps: string[] = [];

  if (iceStyle === "sphere") {
    steps.push("Set a single hand-carved clear ice sphere inside a chilled glass.");
  } else if (iceStyle === "large-cube") {
    steps.push("Place a single large crystal cube inside a chilled glass.");
  } else if (iceStyle === "cubes") {
    steps.push("Fill a chilled glass with clear ice cubes to lock in temperature.");
  } else {
    steps.push("Start with a clean, dry glass at cellar or room temperature.");
  }

  steps.push(`Pour ${baseMl} ml of ${base.name} (${base.abvLabel}) slowly down the center.`);

  if (mixer.isNeat) {
    steps.push(
      base.abv >= 55
        ? "Rest 30 seconds before nosing to let high-proof esters settle."
        : "Wait 20 seconds to let the top aromatics open up before tasting."
    );
  } else if (mixer.id === "water") {
    steps.push(`Add ${mixerMl} ml of ${mixer.name.toLowerCase()} and swirl gently once.`);
  } else {
    steps.push(
      `Tilt the glass slightly and pour ${mixerMl} ml of ${mixer.name.toLowerCase()} along the side to preserve bubbles.`
    );
    steps.push("Lift once gently with a bar spoon — avoid vigorous stirring.");
  }

  if (garnish.kind !== "none") {
    steps.push(`Finish with ${garnish.name.toLowerCase()} perched on the rim or resting on top.`);
  }

  return steps;
}

export function computeMix(params: {
  baseId: string;
  mixerId: string;
  garnishId: string;
  mode: MixingMode;
  withIce: boolean;
  iceStyle?: IceStyle;
  profile: PersonalTasteProfile;
  customBaseMl?: number;
  customMixerMl?: number;
}): ComputedMix {
  const base = getBaseById(params.baseId);
  const mixer = getMixerById(params.mixerId);
  const garnish = getGarnishById(params.garnishId);
  const { mode, profile } = params;
  const iceStyle = resolveIceStyle(params.withIce, params.iceStyle);
  const withIce = iceStyle !== "none";

  const glassType = resolveGlassType(base, mixer);
  let baseMl = params.customBaseMl ?? base.defaultBaseMl;
  let mixerMl = 0;
  let abvScale = 1;
  let explanation = "";
  let abvNote = "";

  if (mixer.isNeat) {
    mixerMl = 0;
    abvScale = 1;
    if (mode === "personal" && profile.strengthBias < -0.15) {
      baseMl = Math.max(25, roundToFive(baseMl - 5));
      explanation = `Personal Mix trimmed your neat pour to ${baseMl} ml because you've leaned toward lighter serves.`;
    } else if (mode === "golden") {
      baseMl = base.abv >= 55 ? 30 : base.abv <= 30 ? 50 : roundToFive(28 * PHI);
      explanation = `Golden Ratio mode sets a φ-scaled neat pour of ${baseMl} ml for balanced aroma headspace.`;
    } else {
      explanation = `Classic ${base.shortName} serve: ${baseMl} ml neat at ${base.abvLabel}.`;
    }
    abvNote = `Undiluted ${base.abvLabel} spirit${withIce ? " with light chilling melt" : ""}.`;
  } else {
    const isWater = mixer.id === "water";
    abvScale = computeAbvScale(base.abv, isWater);
    const flavorShift = computeFlavorShift(base, mixer);

    // Classic baseline scaled dynamically by real ABV% + flavor profile
    const classicAdjusted = clamp(
      mixer.classicRatioMultiplier * abvScale + flavorShift,
      mixer.minMultiplier,
      mixer.maxMultiplier
    );

    let multiplier = classicAdjusted;

    if (mode === "golden") {
      const goldenBase = isWater ? 0.62 : PHI;
      const goldenAbvScale = isWater
        ? clamp(abvScale, 0.5, 1.8)
        : clamp(1 + (base.abv - REF_ABV) / 140, 0.86, 1.18);
      abvScale = goldenAbvScale;
      multiplier = clamp(
        goldenBase * goldenAbvScale,
        mixer.minMultiplier,
        mixer.maxMultiplier
      );
      explanation = `Golden Ratio mode uses a φ-inspired 1 : ${multiplier.toFixed(2)} proportion tuned for ${base.abv}% ABV.`;
    } else if (mode === "personal") {
      const strengthShift = -profile.strengthBias * 0.75;
      const fizzShift = mixer.carbonation > 5 ? profile.fizzBias * 0.35 : 0;
      const sweetnessShift = mixer.sweetness >= 5 ? profile.sweetnessBias * 0.3 : 0;
      multiplier = clamp(
        classicAdjusted + strengthShift + fizzShift + sweetnessShift,
        mixer.minMultiplier,
        mixer.maxMultiplier
      );

      if (profile.feedbackCount === 0) {
        explanation = `Personal Mix starts at your ABV-balanced baseline (${base.abv}% ABV). Rate a pour to tune it.`;
      } else {
        const diffMl =
          roundToFive(baseMl * multiplier) - roundToFive(baseMl * classicAdjusted);
        if (Math.abs(diffMl) >= 5) {
          const dir = diffMl > 0 ? `+${diffMl} ml` : `${diffMl} ml`;
          const reason =
            profile.lastFeedback === "too_strong"
              ? "your lighter-strength preference"
              : profile.lastFeedback === "too_diluted"
              ? "your stronger-pour preference"
              : profile.lastFeedback === "too_sweet"
              ? "your drier taste preference"
              : profile.lastFeedback === "too_flat"
              ? "your extra-crisp preference"
              : "your saved taste profile";
          explanation = `Adjusted ${mixer.shortName.toLowerCase()} by ${dir} based on ${reason}.`;
        } else {
          explanation =
            "Your Personal Mix is closely aligned with the ABV-balanced baseline.";
        }
      }
    } else {
      explanation = `Balanced for ${base.abv}% ABV ${base.shortName.toLowerCase()} (${base.styleTag.toLowerCase()}) with ${mixer.shortName.toLowerCase()}.`;
    }

    mixerMl =
      params.customMixerMl ??
      roundToFive(
        clamp(
          baseMl * multiplier,
          baseMl * mixer.minMultiplier,
          baseMl * mixer.maxMultiplier
        )
      );

    if (params.customMixerMl !== undefined && mode === "personal") {
      explanation = `Custom ratio locked at ${baseMl} ml ${base.shortName.toLowerCase()} + ${mixerMl} ml ${mixer.shortName.toLowerCase()}.`;
      abvNote = `Manual override (${baseMl} ml + ${mixerMl} ml) · Baseline ABV factor ${abvScale.toFixed(2)}×.`;
    } else {
      const abvPctDelta = Math.round((abvScale - 1) * 100);
      const abvDir =
        abvPctDelta === 0
          ? "neutral 40% baseline"
          : abvPctDelta > 0
          ? `+${abvPctDelta}% mixer for ${base.abv}% proof`
          : `${abvPctDelta}% mixer for ${base.abv}% proof`;

      if (mode === "golden") {
        abvNote = `Golden φ ABV factor ${abvScale.toFixed(2)}× (${abvDir}).`;
      } else {
        const flavorDir =
          flavorShift === 0
            ? "neutral flavor balance"
            : flavorShift > 0
            ? `+${flavorShift.toFixed(2)}× for body/smoke`
            : `${flavorShift.toFixed(2)}× to keep crisp/balanced`;
        abvNote = `ABV factor ${abvScale.toFixed(2)}× (${abvDir}) · Flavor ${flavorDir}.`;
      }
    }
  }

  // Dynamic ice dilution scaled by ABV and ice surface-area style
  const baseDilution = mixer.isNeat
    ? base.abv >= 55
      ? 14
      : base.abv <= 30
      ? 6
      : 10
    : mixer.id === "water"
    ? 12
    : clamp(14 + (base.abv - REF_ABV) * 0.15, 10, 22);
  const dilutionMl = withIce
    ? Math.round(baseDilution * ICE_DILUTION_FACTOR[iceStyle])
    : 0;

  const totalMl = baseMl + mixerMl + dilutionMl;

  // Real physical ABV in glass
  const pureAlcoholMl = baseMl * (base.abv / 100);
  const finalAbv = Number(((pureAlcoholMl / Math.max(1, totalMl)) * 100).toFixed(1));

  const glassCapacity =
    glassType === "highball" ? 280 : glassType === "wine" ? 260 : 210;
  const fillLevel = clamp(totalMl / glassCapacity, 0.24, 0.86);

  // Blend color based on volume share and mixer tint strength
  const mixerShare = mixer.isNeat ? 0 : mixerMl / Math.max(1, baseMl + mixerMl);
  const effectiveTint = mixer.isNeat
    ? 0
    : clamp(mixerShare * mixer.tintStrength * 1.45, 0, 0.82);
  let blendedColor = blendHexColors(base.color, mixer.color, effectiveTint);
  if (withIce && !mixer.isNeat && mixer.id !== "cola") {
    blendedColor = blendHexColors(blendedColor, "#eef7fa", 0.08);
  }

  const bubbleIntensity = mixer.isNeat
    ? 0
    : clamp((mixer.carbonation / 10) * (0.45 + mixerShare * 0.65), 0, 1);

  const compatibilityScore = scoreCompatibility(base, mixer, garnish);
  const ratioLabel = mixer.isNeat
    ? "Neat"
    : `1 : ${(mixerMl / Math.max(1, baseMl)).toFixed(1)}`;

  const dilutionFactor = mixer.isNeat ? 0 : clamp(mixerMl / (baseMl + mixerMl), 0, 0.8);
  const resultingFlavor: FlavorVector = {
    sweetness: clamp(
      base.flavor.sweetness * (1 - dilutionFactor * 0.55) +
        mixer.sweetness * dilutionFactor * 0.85 +
        (garnish.flavorBoost.sweetness ?? 0),
      0,
      10
    ),
    smokiness: clamp(base.flavor.smokiness * (1 - dilutionFactor * 0.65), 0, 10),
    fruitiness: clamp(
      base.flavor.fruitiness * (1 - dilutionFactor * 0.35) +
        mixer.citrusLift * dilutionFactor * 0.4 +
        (garnish.flavorBoost.fruitiness ?? 0),
      0,
      10
    ),
    spice: clamp(base.flavor.spice * (1 - dilutionFactor * 0.45), 0, 10),
    body: clamp(
      base.flavor.body * (1 - dilutionFactor * 0.5) + (withIce ? -0.4 : 0.3),
      0,
      10
    ),
    freshness: clamp(
      base.flavor.freshness * 0.55 +
        mixer.carbonation * dilutionFactor * 0.5 +
        (withIce ? 1.5 : 0) +
        (garnish.flavorBoost.freshness ?? 0),
      0,
      10
    ),
  };

  const balanceScore = clamp(
    Math.round(
      compatibilityScore * 0.65 +
        (mode === "golden" ? 24 : mode === "classic" ? 26 : 25) -
        Math.abs(resultingFlavor.sweetness - 5.2) * 1.4
    ),
    55,
    98
  );

  return {
    base,
    mixer,
    garnish,
    mode,
    withIce,
    iceStyle,
    glassType,
    baseMl,
    mixerMl,
    dilutionMl,
    totalMl,
    abvScale: Number(abvScale.toFixed(2)),
    finalAbv,
    abvNote,
    ratioLabel,
    compatibilityScore,
    blendedColor,
    fillLevel,
    bubbleIntensity,
    balanceScore,
    explanation,
    steps: buildSteps(base, mixer, garnish, iceStyle, baseMl, mixerMl),
    resultingFlavor,
    resultingStages: buildResultingStages(base, mixer, garnish, iceStyle),
    etiquetteLine: buildEtiquetteLine(base, mixer, glassType, iceStyle),
  };
}
