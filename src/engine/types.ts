export type BeverageCategory = "whisky" | "rum" | "vodka";

export type GlassType = "rocks" | "highball" | "wine" | "rum";

export type IceStyle = "none" | "sphere" | "large-cube" | "cubes";

export type MixingMode = "classic" | "golden" | "personal";

export interface TastingStages {
  nose: string;
  palate: string;
  finish: string;
}

export type FeedbackTag =
  | "too_strong"
  | "too_sweet"
  | "too_diluted"
  | "too_flat"
  | "just_right";

export interface FlavorVector {
  /** 0..10 */
  sweetness: number;
  /** 0..10 */
  smokiness: number;
  /** 0..10 */
  fruitiness: number;
  /** 0..10 */
  spice: number;
  /** 0..10 */
  body: number;
  /** 0..10 */
  freshness: number;
}

export interface BaseBeverage {
  id: string;
  name: string;
  shortName: string;
  category: BeverageCategory;
  styleTag: string;
  /** Real alcohol by volume percentage (e.g., 40, 46, 37.5, 63) */
  abv: number;
  abvLabel: string;
  description: string;
  flavor: FlavorVector;
  color: string;
  accentColor: string;
  defaultGlass: GlassType;
  /** Base serve volume in ml when neat/undiluted */
  defaultBaseMl: number;
  /** Preferred mixer ids in rough priority */
  affinities: string[];
  /** Suggested garnish ids */
  garnishAffinities: string[];
  tastingNotes: string[];
  /** Stage-by-stage sensory notes for bottle inspection */
  tastingStages: TastingStages;
}

export interface MixerOption {
  id: string;
  name: string;
  shortName: string;
  description: string;
  color: string;
  /** 0..10 */
  sweetness: number;
  /** 0..10 */
  carbonation: number;
  /** 0..10 */
  bitterness: number;
  /** 0..10 */
  citrusLift: number;
  /** 0..1 opacity contribution when blended */
  tintStrength: number;
  isNeat?: boolean;
  /** Classic multiplier relative to base pour (e.g., 2.0 = 1:2) */
  classicRatioMultiplier: number;
  /** Sensible guardrails for mixer ml relative to base */
  minMultiplier: number;
  maxMultiplier: number;
}

export interface GarnishOption {
  id: string;
  name: string;
  shortName: string;
  kind: "lemon" | "orange" | "lime" | "mint" | "none";
  color: string;
  note: string;
  flavorBoost: Partial<FlavorVector>;
}

export interface PersonalTasteProfile {
  /** Negative favors lighter/more diluted; positive favors stronger pours (-1..1) */
  strengthBias: number;
  /** Negative favors drier serves; positive favors sweeter serves (-1..1) */
  sweetnessBias: number;
  /** Negative favors still; positive favors crisper/fizzier serves (-1..1) */
  fizzBias: number;
  feedbackCount: number;
  lastFeedback?: FeedbackTag;
}

export interface ComputedMix {
  base: BaseBeverage;
  mixer: MixerOption;
  garnish: GarnishOption;
  mode: MixingMode;
  withIce: boolean;
  iceStyle: IceStyle;
  glassType: GlassType;
  baseMl: number;
  mixerMl: number;
  dilutionMl: number;
  totalMl: number;
  /** Ratio multiplier factor contributed by bottle ABV relative to 40% */
  abvScale: number;
  /** Estimated final ABV % in the glass after mixer & ice dilution */
  finalAbv: number;
  /** Short human-readable summary of ABV + flavor ratio math */
  abvNote: string;
  /** Ratio string like "1 : 2.0" or "Neat" */
  ratioLabel: string;
  /** 0..100 */
  compatibilityScore: number;
  /** Blended liquid color hex */
  blendedColor: string;
  /** 0..1 how high the liquid fills the glass */
  fillLevel: number;
  /** 0..1 carbonation bubble intensity */
  bubbleIntensity: number;
  /** 0..100 estimated balance percentage */
  balanceScore: number;
  /** Human-readable explanation of what this mode did */
  explanation: string;
  /** Step-by-step preparation guide */
  steps: string[];
  /** Resulting flavor profile after mixing */
  resultingFlavor: FlavorVector;
  /** Adapted Nose → Palate → Finish notes for the mixed glass */
  resultingStages: TastingStages;
  /** Quiet serve-glass etiquette context line */
  etiquetteLine: string;
}

export interface SavedPour {
  id: string;
  timestamp: number;
  baseId: string;
  mixerId: string;
  garnishId: string;
  withIce: boolean;
  iceStyle?: IceStyle;
  mode: MixingMode;
  baseMl: number;
  mixerMl: number;
  feedback?: FeedbackTag;
}
