"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Clock,
  Droplets,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  GARNISH_OPTIONS,
  MIXER_OPTIONS,
  getBaseById,
  getMixerById,
} from "@/engine/catalog";
import { computeMix } from "@/engine/mixingEngine";
import {
  PALATE_GOALS,
  optimizeForGoal,
  optimizeForTargetVector,
  type OptimizedSuggestion,
  type PalateGoalId,
} from "@/engine/notesOptimizer";
import type {
  FeedbackTag,
  FlavorVector,
  IceStyle,
  MixingMode,
} from "@/engine/types";
import {
  playFizzHiss,
  playIceClink,
  playPourMurmur,
} from "@/lib/soundEffects";
import { useTasteStore } from "@/store/tasteStore";

const MixtureStage = dynamic(
  () => import("@/components/three/MixtureStage").then((m) => m.MixtureStage),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[360px] items-center justify-center bg-[#0a0908] text-xs tracking-[0.2em] text-[#f4eee4]/40 uppercase">
        Loading studio
      </div>
    ),
  }
);

const PEG_OPTIONS = [
  { ml: 30, label: "Small · 30 ml" },
  { ml: 45, label: "House · 45 ml" },
  { ml: 60, label: "Large · 60 ml" },
] as const;

const BOTTLE_PRESETS = [180, 375, 700, 750, 1000] as const;

const MODES: Array<{ id: MixingMode; label: string }> = [
  { id: "classic", label: "Traditional" },
  { id: "golden", label: "Measured" },
  { id: "personal", label: "Personal" },
];

const MODE_LABELS: Record<MixingMode, string> = {
  classic: "Traditional",
  golden: "Measured",
  personal: "Personal",
};

const ICE_STYLES: Array<{ id: IceStyle; label: string }> = [
  { id: "none", label: "None" },
  { id: "sphere", label: "Single Sphere" },
  { id: "large-cube", label: "Large Cube" },
  { id: "cubes", label: "Cubes" },
];

const ICE_LABELS: Record<IceStyle, string> = {
  none: "",
  sphere: "Single sphere",
  "large-cube": "Large cube",
  cubes: "Cubes",
};

const FEEDBACK_TAGS: Array<{ id: FeedbackTag; label: string }> = [
  { id: "too_strong", label: "Lighter" },
  { id: "just_right", label: "Well balanced" },
  { id: "too_diluted", label: "Stronger" },
  { id: "too_sweet", label: "Drier" },
  { id: "too_flat", label: "Crisper" },
];

const FLAVOR_AXES: Array<{ key: keyof FlavorVector; label: string }> = [
  { key: "sweetness", label: "Sweetness" },
  { key: "smokiness", label: "Smoke" },
  { key: "fruitiness", label: "Fruit" },
  { key: "spice", label: "Spice" },
  { key: "body", label: "Body" },
  { key: "freshness", label: "Freshness" },
];

type DrawerTab = "details" | "log";

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function MixtureExperience() {
  const isClient = useIsClient();
  const [drawerTab, setDrawerTab] = useState<DrawerTab | null>(null);
  const [inspectTarget, setInspectTarget] = useState<"bottle" | "glass" | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [selectedGoalId, setSelectedGoalId] = useState<PalateGoalId>("smooth-mellow");
  const [targetNotes, setTargetNotes] = useState<Partial<FlavorVector>>({});
  // Staged "order slip" ticks before preparing the drink
  const [draftMixerId, setDraftMixerId] = useState<string | null>(null);
  const [draftIceStyle, setDraftIceStyle] = useState<IceStyle | null>(null);
  const [draftGarnishId, setDraftGarnishId] = useState<string | null>(null);
  const [draftMode, setDraftMode] = useState<MixingMode | null>(null);
  const [pegMl, setPegMl] = useState<number>(45);
  const [committedPegMl, setCommittedPegMl] = useState<number>(45);
  const [bottleMl, setBottleMl] = useState<number>(750);
  const feedbackTimerRef = useRef<number | null>(null);
  const fizzTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      if (fizzTimerRef.current !== null) {
        window.clearTimeout(fizzTimerRef.current);
      }
    };
  }, []);

  const {
    baseId,
    mixerId,
    garnishId,
    mode,
    withIce,
    iceStyle,
    soundEnabled,
    customMixerMl,
    profile,
    history,
    pourVersion,
    pourKind,
    setMixerId,
    setGarnishId,
    setMode,
    setIceStyle,
    toggleSound,
    setCustomMixerMl,
    triggerPour,
    loadPour: loadPourFromStore,
    submitFeedback,
    resetProfile,
  } = useTasteStore();

  const mix = useMemo(
    () =>
      computeMix({
        baseId,
        mixerId,
        garnishId,
        mode,
        withIce,
        iceStyle,
        profile,
        customBaseMl: committedPegMl,
        customMixerMl,
      }),
    [baseId, mixerId, garnishId, mode, withIce, iceStyle, profile, committedPegMl, customMixerMl]
  );

  const activeIceStyle: IceStyle = mix.iceStyle;

  // Effective ticked order-slip values (fall back to what's currently in the glass)
  const tickedMixerId = draftMixerId ?? mixerId;
  const tickedIceStyle = draftIceStyle ?? activeIceStyle;
  const tickedGarnishId = draftGarnishId ?? garnishId;
  const tickedMode = draftMode ?? mode;

  const previewMix = useMemo(
    () =>
      computeMix({
        baseId,
        mixerId: tickedMixerId,
        garnishId: tickedGarnishId,
        mode: tickedMode,
        withIce: tickedIceStyle !== "none",
        iceStyle: tickedIceStyle,
        profile,
        customBaseMl: pegMl,
      }),
    [baseId, tickedMixerId, tickedGarnishId, tickedMode, tickedIceStyle, profile, pegMl]
  );

  const hasDraggedNotes = Object.keys(targetNotes).length > 0;

  const optimization = useMemo(
    () =>
      drawerTab === "details" && !hasDraggedNotes
        ? optimizeForGoal({
            baseId,
            goalId: selectedGoalId,
            pegMl,
            profile,
            limit: 3,
          })
        : null,
    [drawerTab, hasDraggedNotes, baseId, selectedGoalId, pegMl, profile]
  );

  const draggedSuggestions = useMemo(
    () =>
      drawerTab === "details" && hasDraggedNotes
        ? optimizeForTargetVector({
            baseId,
            target: targetNotes,
            baseline: mix.resultingFlavor,
            pegMl,
            profile,
            limit: 3,
          })
        : [],
    [drawerTab, hasDraggedNotes, baseId, targetNotes, mix.resultingFlavor, pegMl, profile]
  );

  const activeSuggestions = hasDraggedNotes
    ? draggedSuggestions
    : (optimization?.suggestions ?? []);

  const handleApplySuggestion = (suggestion: OptimizedSuggestion) => {
    setDraftMixerId(suggestion.mixerId);
    setDraftIceStyle(suggestion.iceStyle);
    setDraftGarnishId(suggestion.garnishId);
    setDraftMode(suggestion.mode);
    setDrawerTab(null);
  };

  const hasPendingChanges =
    draftMixerId !== null ||
    draftIceStyle !== null ||
    draftGarnishId !== null ||
    draftMode !== null ||
    pegMl !== committedPegMl;

  // Per-peg calculation from the user's bottle volume
  const safeBottleMl = Math.max(30, Math.min(5000, Math.round(bottleMl || 0)));
  const fullPegs = Math.floor(safeBottleMl / pegMl);
  const remainderMl = safeBottleMl % pegMl;
  const totalMixerNeededMl = previewMix.mixer.isNeat
    ? 0
    : fullPegs * previewMix.mixerMl;
  const mixerNeededLabel =
    totalMixerNeededMl >= 1000
      ? `${(totalMixerNeededMl / 1000).toFixed(2).replace(/\.?0+$/, "")} L`
      : `${totalMixerNeededMl} ml`;

  const handlePreparePour = () => {
    const nextMixer = getMixerById(tickedMixerId);
    const prevIce = activeIceStyle;

    setMode(tickedMode);
    setMixerId(tickedMixerId);
    setIceStyle(tickedIceStyle);
    setGarnishId(tickedGarnishId);
    setCommittedPegMl(pegMl);

    setDraftMixerId(null);
    setDraftIceStyle(null);
    setDraftGarnishId(null);
    setDraftMode(null);

    triggerPour();

    if (soundEnabled) {
      if (tickedIceStyle !== "none" && tickedIceStyle !== prevIce) {
        playIceClink(tickedIceStyle);
      }
      playPourMurmur(1200);
      if (nextMixer.carbonation > 0) {
        if (fizzTimerRef.current !== null) {
          window.clearTimeout(fizzTimerRef.current);
        }
        fizzTimerRef.current = window.setTimeout(() => {
          playFizzHiss();
          fizzTimerRef.current = null;
        }, 280);
      }
    }
  };

  const handlePour = () => {
    handlePreparePour();
  };

  const minSlider = mix.mixer.isNeat
    ? 0
    : Math.max(5, Math.round((mix.baseMl * mix.mixer.minMultiplier) / 5) * 5);
  const maxSlider = mix.mixer.isNeat
    ? 0
    : Math.max(minSlider + 5, Math.round((mix.baseMl * mix.mixer.maxMultiplier) / 5) * 5);

  const handleFeedback = (tag: FeedbackTag, label: string) => {
    submitFeedback(tag);
    setFeedbackMsg(
      tag === "just_right" ? "Saved." : `Adjusted for “${label}”.`
    );
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackMsg(null);
      feedbackTimerRef.current = null;
    }, 2200);
  };

  const loadPour = (entry: (typeof history)[number]) => {
    loadPourFromStore(entry);
    setDrawerTab(null);
  };

  if (!isClient) {
    return (
      <main className="min-h-screen bg-[#0a0908] text-[#f4eee4]">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/[0.08] bg-[#0a0908]/95 px-5 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] text-[#f4eee4]/55 uppercase transition hover:text-[#f4eee4]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
            <span className="h-3.5 w-px bg-white/15" />
            <span className="text-[11px] font-medium tracking-[0.26em] text-[#ebe2d3]/85 uppercase">
              Tasting Room
            </span>
          </div>
          <Link
            href="/menu"
            className="text-[11px] tracking-[0.2em] text-[#f4eee4]/60 uppercase transition hover:text-[#d6b27e]"
          >
            Menu
          </Link>
        </header>
        <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-[#0a0908] text-xs tracking-[0.2em] text-[#f4eee4]/40 uppercase">
          Loading studio
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0a0908] text-[#f4eee4]">
      {/* Minimal Hairline Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/[0.08] bg-[#0a0908]/95 px-5 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] text-[#f4eee4]/55 uppercase transition hover:text-[#f4eee4]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
          <span className="h-3.5 w-px bg-white/15" />
          <span className="text-[11px] font-medium tracking-[0.26em] text-[#f4eee4]/85 uppercase">
            Mixture
          </span>
        </div>

        <div className="flex items-center gap-5">
          <Link
            href="/menu"
            className="text-[11px] tracking-[0.2em] text-[#f4eee4]/60 uppercase transition hover:text-[#d6b27e]"
          >
            Menu
          </Link>
          <button
            type="button"
            onClick={() =>
              setDrawerTab((prev) => (prev === "details" ? null : "details"))
            }
            className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] tracking-[0.2em] text-[#f4eee4]/60 uppercase transition hover:text-[#d6b27e]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Notes
          </button>
          <button
            type="button"
            onClick={() =>
              setDrawerTab((prev) => (prev === "log" ? null : "log"))
            }
            className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] tracking-[0.2em] text-[#ebe2d3]/60 uppercase transition hover:text-[#b8955a]"
          >
            <Clock className="h-3.5 w-3.5" />
            Journal ({history.length})
          </button>
        </div>
      </header>

      {/* Split Studio — Spacious Bar Stage + Minimalist Secondary Rail */}
      <div className="grid min-h-[calc(100vh-3.5rem)] lg:grid-cols-[1.45fr_0.55fr]">
        {/* Left: Live 3D Glass Stage */}
        <section className="relative flex flex-col border-b border-white/[0.08] lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:border-r lg:border-b-0">
          <div className="pointer-events-none absolute top-5 right-6 left-6 z-10 flex items-start justify-between gap-4">
            <div className="max-w-md">
              <p className="text-[11px] tracking-[0.22em] text-[#b8955a]/90 uppercase">
                {mix.base.category} · <span className="tabular-nums">{mix.base.abvLabel}</span>
              </p>
              <h1 className="mt-1 font-serif text-2xl font-normal text-[#ebe2d3] sm:text-3xl">
                {mix.base.name}
              </h1>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#ebe2d3]/58 italic">
                {mix.etiquetteLine}
              </p>
              <Link
                href="/menu"
                className="pointer-events-auto mt-2 inline-block border-b border-white/20 pb-0.5 text-[10px] tracking-[0.2em] text-[#ebe2d3]/55 uppercase transition hover:border-[#b8955a] hover:text-[#b8955a]"
              >
                Change bottle →
              </Link>
            </div>
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={toggleSound}
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? "Mute ambient bar sound" : "Enable ambient bar sound"}
                title={soundEnabled ? "Sound on" : "Sound off"}
                className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center border transition ${
                  soundEnabled
                    ? "border-[#d6b27e]/65 bg-[#d6b27e]/15 text-[#d6b27e]"
                    : "border-white/15 bg-black/45 text-[#ebe2d3]/55 hover:border-[#d6b27e]/50 hover:text-[#ebe2d3]"
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={handlePour}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-white/15 bg-black/45 px-3 text-[10px] tracking-[0.2em] text-[#f4eee4]/80 uppercase transition hover:border-[#d6b27e]/60 hover:text-[#d6b27e]"
              >
                <Droplets className="h-3 w-3" />
                Pour
              </button>
            </div>
          </div>

          <div className="relative h-[360px] w-full flex-1 lg:h-full">
            <MixtureStage
              mix={mix}
              pourVersion={pourVersion}
              pourKind={pourKind}
              selectedInspect={inspectTarget}
              onSelectBottle={() =>
                setInspectTarget((prev) => (prev === "bottle" ? null : "bottle"))
              }
              onSelectGlass={() =>
                setInspectTarget((prev) => (prev === "glass" ? null : "glass"))
              }
            />

            {/* Subtle seamless taste-profile card triggered by tapping the Bottle or Glass */}
            <AnimatePresence mode="wait">
              {inspectTarget && (
                <motion.div
                  key={inspectTarget}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute bottom-5 left-5 z-20 w-[268px] border border-white/[0.12] bg-[#0b0907]/88 p-4 backdrop-blur-md sm:left-6 sm:w-[292px]"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-2.5">
                    <div>
                      <p className="text-[10px] tracking-[0.2em] text-[#b8955a] uppercase">
                        {inspectTarget === "bottle"
                          ? `Pure Bottle · ${mix.base.abvLabel}`
                          : `In the Glass · ${mix.finalAbv}% ABV`}
                      </p>
                      <p className="mt-0.5 font-serif text-lg text-[#ebe2d3]">
                        {inspectTarget === "bottle"
                          ? mix.base.shortName
                          : mix.mixer.isNeat
                          ? `${mix.base.shortName}, Neat`
                          : `${mix.base.shortName} & ${mix.mixer.shortName}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectTarget(null)}
                      className="cursor-pointer text-[#ebe2d3]/45 transition hover:text-[#ebe2d3]"
                      aria-label="Close tasting notes"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Tasting Notes by Stage: Nose → Palate → Finish */}
                  {(() => {
                    const stages =
                      inspectTarget === "bottle"
                        ? mix.base.tastingStages
                        : mix.resultingStages;
                    const rows = [
                      { label: "Nose", text: stages.nose },
                      { label: "Palate", text: stages.palate },
                      { label: "Finish", text: stages.finish },
                    ];
                    return (
                      <dl className="mt-3 space-y-2.5">
                        {rows.map((row) => (
                          <div
                            key={row.label}
                            className="grid grid-cols-[52px_1fr] items-baseline gap-2.5"
                          >
                            <dt className="font-serif text-[11px] tracking-[0.06em] text-[#d6b27e] italic">
                              {row.label}
                            </dt>
                            <dd className="text-[12px] leading-snug text-[#ebe2d3]/82">
                              {row.text}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    );
                  })()}

                  <p className="mt-3 border-t border-white/[0.08] pt-2.5 text-[11px] tracking-[0.08em] text-[#ebe2d3]/48">
                    {inspectTarget === "bottle"
                      ? mix.base.tastingNotes.join(" · ")
                      : `${mix.ratioLabel}${
                          activeIceStyle !== "none"
                            ? ` · ${ICE_LABELS[activeIceStyle]}`
                            : ""
                        }${
                          mix.garnish.kind !== "none"
                            ? ` · ${mix.garnish.shortName}`
                            : ""
                        }`}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {!inspectTarget && (
              <p className="pointer-events-none absolute bottom-4 left-6 z-10 text-[10px] tracking-[0.18em] text-[#ebe2d3]/42 uppercase">
                Tap bottle or glass for tasting notes
              </p>
            )}
          </div>

          {/* Quiet single-line readout under the glass */}
          <div className="flex items-center justify-between border-t border-white/[0.08] bg-[#0b0907] px-6 py-3 text-[12px] text-[#ebe2d3]/60 tabular-nums">
            <span className="font-serif italic">{mix.ratioLabel}</span>
            <span>{mix.totalMl} ml served</span>
            <span className="text-[#b8955a]">{mix.finalAbv}% ABV in glass</span>
          </div>
        </section>

        {/* Right: Printed Leather-Menu Style Bar Card (zero boxy wireframe grids) */}
        <section className="flex flex-col justify-center bg-[#0c0a08] p-5 sm:p-8 lg:p-9">
          <div className="mx-auto flex h-full w-full max-w-md flex-col justify-between border border-[#b8955a]/25 bg-[#110d09] p-2">
            <div className="flex flex-1 flex-col justify-between border border-[#b8955a]/15 px-6 py-8 text-center sm:px-8">
              {/* Top Heading & Peg Measure Preview */}
              <div>
                <p className="font-serif text-[12px] tracking-[0.22em] text-[#b8955a] italic">
                  {hasPendingChanges ? "Your Order" : "House Measure"}
                </p>
                <div className="mt-2 flex items-baseline justify-center gap-2.5 font-serif text-4xl font-normal tracking-tight text-[#ebe2d3] tabular-nums sm:text-[2.6rem]">
                  <span>{previewMix.baseMl} ml</span>
                  {previewMix.mixer.isNeat ? (
                    <span className="font-serif text-base tracking-[0.14em] text-[#b8955a] italic uppercase">
                      neat
                    </span>
                  ) : (
                    <>
                      <span className="text-xl text-[#b8955a]/70">·</span>
                      <span className="text-[#c9a66b]">{previewMix.mixerMl} ml</span>
                    </>
                  )}
                </div>
                <p className="mt-1.5 text-[12px] text-[#ebe2d3]/50 italic">
                  {previewMix.base.shortName}
                  {previewMix.mixer.isNeat ? "" : ` with ${previewMix.mixer.shortName}`}
                  {tickedIceStyle !== "none" ? `, ${ICE_LABELS[tickedIceStyle].toLowerCase()}` : ""}
                  {previewMix.garnish.kind !== "none" ? `, ${previewMix.garnish.shortName.toLowerCase()}` : ""}
                </p>

                {/* Peg size underline tabs */}
                <div className="mt-5 flex items-center justify-center gap-5 border-b border-white/[0.08] pb-3.5">
                  {PEG_OPTIONS.map((peg) => {
                    const active = pegMl === peg.ml;
                    return (
                      <button
                        key={peg.ml}
                        type="button"
                        onClick={() => setPegMl(peg.ml)}
                        className={`cursor-pointer border-b pb-0.5 text-[10px] tracking-[0.16em] uppercase tabular-nums transition ${
                          active
                            ? "border-[#b8955a] text-[#ebe2d3]"
                            : "border-transparent text-[#ebe2d3]/40 hover:text-[#ebe2d3]/80"
                        }`}
                      >
                        {active ? `✓ ${peg.label}` : peg.label}
                      </button>
                    );
                  })}
                </div>

                {/* Bottle volume & per-peg yield line */}
                <div className="mt-3.5 border-b border-white/[0.08] pb-3.5">
                  <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[10px] tracking-[0.14em] text-[#ebe2d3]/45 uppercase">
                    <span>Bottle</span>
                    {BOTTLE_PRESETS.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setBottleMl(size)}
                        className={`cursor-pointer border-b pb-px tabular-nums transition ${
                          bottleMl === size
                            ? "border-[#b8955a] text-[#ebe2d3]"
                            : "border-transparent hover:text-[#ebe2d3]/80"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                    <label className="inline-flex items-center gap-1 border-b border-white/20 pb-px">
                      <input
                        type="number"
                        min={30}
                        max={5000}
                        step={5}
                        value={bottleMl}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) setBottleMl(v);
                        }}
                        aria-label="Bottle volume in milliliters"
                        className="w-11 bg-transparent text-center text-[11px] text-[#ebe2d3] tabular-nums outline-none"
                      />
                      <span>ml</span>
                    </label>
                  </div>
                  <p className="mt-2 font-serif text-[12px] text-[#c9a66b] italic tabular-nums">
                    {fullPegs} {fullPegs === 1 ? "peg" : "pegs"}
                    {remainderMl > 0 ? ` · ${remainderMl} ml left` : ""}
                    {totalMixerNeededMl > 0
                      ? ` · ~${mixerNeededLabel} ${previewMix.mixer.shortName.toLowerCase()}`
                      : ""}
                  </p>
                </div>

                {/* Mode underline tabs */}
                <div className="mt-3.5 flex items-center justify-center gap-6">
                  {MODES.map((m) => {
                    const active = tickedMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setDraftMode(m.id)}
                        className={`cursor-pointer border-b pb-0.5 text-[10px] tracking-[0.2em] uppercase transition ${
                          active
                            ? "border-[#b8955a]/80 text-[#ebe2d3]"
                            : "border-transparent text-[#ebe2d3]/38 hover:text-[#ebe2d3]/80"
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mixer — tick choices */}
              <div className="py-5">
                <p className="mb-3 font-serif text-[12px] tracking-[0.2em] text-[#b8955a]/90 italic">
                  — Mixer —
                </p>
                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5">
                  {MIXER_OPTIONS.map((m) => {
                    const active = m.id === tickedMixerId;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setDraftMixerId(m.id)}
                        className={`cursor-pointer border-b pb-0.5 font-serif text-[16px] transition ${
                          active
                            ? "border-[#b8955a] text-[#ebe2d3]"
                            : "border-transparent text-[#ebe2d3]/42 hover:text-[#ebe2d3]/85"
                        }`}
                      >
                        {active ? `✓ ${m.shortName}` : m.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ice Style — tick choices */}
              <div className="border-t border-white/[0.07] py-5">
                <p className="mb-3 font-serif text-[12px] tracking-[0.2em] text-[#b8955a]/90 italic">
                  — Ice —
                </p>
                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                  {ICE_STYLES.map((opt) => {
                    const active = tickedIceStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraftIceStyle(opt.id)}
                        className={`cursor-pointer border-b pb-0.5 font-serif text-[15px] transition ${
                          active
                            ? "border-[#b8955a] text-[#ebe2d3]"
                            : "border-transparent text-[#ebe2d3]/42 hover:text-[#ebe2d3]/85"
                        }`}
                      >
                        {active ? `✓ ${opt.label}` : opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Garnish — tick choices */}
              <div className="border-t border-white/[0.07] py-5">
                <p className="mb-3 font-serif text-[12px] tracking-[0.2em] text-[#b8955a]/90 italic">
                  — Garnish —
                </p>
                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                  {GARNISH_OPTIONS.map((g) => {
                    const active = g.id === tickedGarnishId;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setDraftGarnishId(g.id)}
                        className={`cursor-pointer border-b pb-0.5 font-serif text-[15px] transition ${
                          active
                            ? "border-[#b8955a] text-[#ebe2d3]"
                            : "border-transparent text-[#ebe2d3]/42 hover:text-[#ebe2d3]/85"
                        }`}
                      >
                        {active ? `✓ ${g.shortName}` : g.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Prepare the Pour Action */}
              <div className="border-t border-white/[0.07] pt-5">
                <button
                  type="button"
                  onClick={handlePreparePour}
                  className={`w-full cursor-pointer border py-3 text-[11px] font-medium tracking-[0.24em] uppercase transition ${
                    hasPendingChanges
                      ? "border-[#b8955a] bg-[#b8955a] text-[#0b0907] hover:bg-[#caa76b]"
                      : "border-[#b8955a]/55 bg-[#b8955a]/10 text-[#ebe2d3] hover:bg-[#b8955a]/22"
                  }`}
                >
                  {hasPendingChanges ? "Prepare the Pour" : "Pour Again"}
                </button>
                <p className="mb-2.5 text-[9px] tracking-[0.22em] text-[#ebe2d3]/38 uppercase">
                  How was the pour
                </p>
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                  {FEEDBACK_TAGS.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => handleFeedback(tag.id, tag.label)}
                      className="cursor-pointer font-serif text-[13px] text-[#ebe2d3]/52 italic transition hover:text-[#b8955a]"
                    >
                      {tag.label}
                    </button>
                  ))}
                </div>
                <AnimatePresence mode="wait">
                  {feedbackMsg ? (
                    <motion.p
                      key="msg"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-3 text-[11px] tracking-[0.06em] text-[#b8955a] italic"
                    >
                      {feedbackMsg}
                    </motion.p>
                  ) : (
                    <motion.button
                      key="details-hint"
                      type="button"
                      onClick={() => setDrawerTab("details")}
                      className="mt-3 cursor-pointer text-[10px] tracking-[0.2em] text-[#ebe2d3]/40 uppercase transition hover:text-[#b8955a]"
                    >
                      Notes &amp; steps →
                    </motion.button>
                  )}
                </AnimatePresence>
                <p className="mt-5 text-[10px] tracking-[0.22em] text-[#ebe2d3]/26 uppercase">
                  Enjoy responsibly · 21+
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Slide-Over Details / Log Drawer */}
      <AnimatePresence>
        {drawerTab && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerTab(null)}
              className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-0 right-0 bottom-0 z-50 flex w-full max-w-md flex-col border-l border-white/10 bg-[#0c0b09]"
            >
              {/* Drawer Tabs */}
              <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
                <div className="flex items-center gap-6">
                  <button
                    type="button"
                    onClick={() => setDrawerTab("details")}
                    className={`cursor-pointer border-b pb-1 text-[11px] tracking-[0.2em] uppercase transition ${
                      drawerTab === "details"
                        ? "border-[#d6b27e] text-[#f7f2ea]"
                        : "border-transparent text-[#f4eee4]/45 hover:text-[#f4eee4]"
                    }`}
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawerTab("log")}
                    className={`cursor-pointer border-b pb-1 text-[11px] tracking-[0.2em] uppercase transition ${
                      drawerTab === "log"
                        ? "border-[#d6b27e] text-[#f7f2ea]"
                        : "border-transparent text-[#f4eee4]/45 hover:text-[#f4eee4]"
                    }`}
                  >
                    Journal ({history.length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerTab(null)}
                  className="cursor-pointer text-[#f4eee4]/55 hover:text-[#f7f2ea]"
                  aria-label="Close drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto px-6 py-6">
                {drawerTab === "details" ? (
                  <div className="space-y-7">
                    {/* Bottle note + ABV balance */}
                    <div>
                      <p className="text-[10px] tracking-[0.22em] text-[#d6b27e] uppercase">
                        Proportion &amp; Balance
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#f4eee4]/75">
                        {mix.explanation}
                      </p>
                      <p className="mt-2 text-[12px] text-[#f4eee4]/50 italic">
                        {mix.abvNote}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#f4eee4]/45">
                        {mix.base.description}
                      </p>
                    </div>

                    {/* Volume & Strength Grid */}
                    <div className="grid grid-cols-3 border border-white/[0.08] text-center tabular-nums">
                      <div className="border-r border-white/[0.08] py-3">
                        <div className="text-[10px] tracking-[0.16em] text-[#f4eee4]/42 uppercase">
                          In-Glass
                        </div>
                        <div className="mt-1 font-serif text-base text-[#d6b27e]">
                          {mix.finalAbv}%
                        </div>
                      </div>
                      <div className="border-r border-white/[0.08] py-3">
                        <div className="text-[10px] tracking-[0.16em] text-[#f4eee4]/42 uppercase">
                          Ice Melt
                        </div>
                        <div className="mt-1 font-serif text-base text-[#f7f2ea]">
                          {mix.dilutionMl} ml
                        </div>
                      </div>
                      <div className="py-3">
                        <div className="text-[10px] tracking-[0.16em] text-[#f4eee4]/42 uppercase">
                          Balance
                        </div>
                        <div className="mt-1 font-serif text-base text-[#f7f2ea]">
                          {mix.balanceScore}%
                        </div>
                      </div>
                    </div>

                    {/* Optional Fine-tune Slider */}
                    {!mix.mixer.isNeat && (
                      <div>
                        <div className="mb-2 flex items-center justify-between text-[12px] text-[#f4eee4]/65 tabular-nums">
                          <span>Fine-tune {mix.mixer.shortName}</span>
                          <span className="font-serif text-[#d6b27e]">{mix.mixerMl} ml</span>
                        </div>
                        <input
                          type="range"
                          min={minSlider}
                          max={maxSlider}
                          step={5}
                          value={mix.mixerMl}
                          onChange={(e) => setCustomMixerMl(Number(e.target.value))}
                          className="amber-slider w-full"
                          aria-label="Mixer volume in milliliters"
                        />
                      </div>
                    )}

                    {/* Unified Interactive Flavor Profile & Note Optimizer */}
                    <div>
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] tracking-[0.22em] text-[#b8955a] uppercase">
                          Sculpt the Notes
                        </p>
                        {hasDraggedNotes && (
                          <button
                            type="button"
                            onClick={() => setTargetNotes({})}
                            className="cursor-pointer text-[10px] tracking-[0.16em] text-[#ebe2d3]/45 uppercase transition hover:text-[#b8955a]"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#ebe2d3]/55">
                        Drag any note right to bring it forward or left to soften it.
                      </p>

                      <div className="mt-4 space-y-3.5">
                        {FLAVOR_AXES.map((axis) => {
                          const currentVal = mix.resultingFlavor[axis.key];
                          const desiredVal = targetNotes[axis.key] ?? currentVal;
                          const isAdjusted = targetNotes[axis.key] !== undefined;
                          return (
                            <div
                              key={axis.key}
                              className="grid grid-cols-[76px_1fr_32px] items-center gap-3 text-xs"
                            >
                              <span
                                className={
                                  isAdjusted
                                    ? "text-[#ebe2d3]"
                                    : "text-[#ebe2d3]/60"
                                }
                              >
                                {axis.label}
                              </span>
                              <div className="relative flex items-center">
                                {/* Ghost marker showing where the current pour sits */}
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute top-1/2 z-0 h-2.5 w-px -translate-y-1/2 bg-white/35"
                                  style={{
                                    left: `${Math.max(2, Math.min(98, (currentVal / 10) * 100))}%`,
                                  }}
                                />
                                <input
                                  type="range"
                                  min={0}
                                  max={10}
                                  step={0.5}
                                  value={Number(desiredVal.toFixed(1))}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setTargetNotes((prev) => ({
                                      ...prev,
                                      [axis.key]: val,
                                    }));
                                  }}
                                  aria-label={`Target ${axis.label.toLowerCase()} note`}
                                  className="amber-slider relative z-10 w-full"
                                />
                              </div>
                              <span
                                className={`text-right font-serif text-[12px] tabular-nums ${
                                  isAdjusted
                                    ? "text-[#c9a66b]"
                                    : "text-[#ebe2d3]/50"
                                }`}
                              >
                                {desiredVal.toFixed(1)}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Quick palate preset links */}
                      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-b border-white/[0.08] py-3">
                        {PALATE_GOALS.map((goal) => {
                          const active =
                            !hasDraggedNotes && goal.id === selectedGoalId;
                          return (
                            <button
                              key={goal.id}
                              type="button"
                              onClick={() => {
                                setTargetNotes({});
                                setSelectedGoalId(goal.id);
                              }}
                              className={`cursor-pointer border-b pb-0.5 font-serif text-[12.5px] transition ${
                                active
                                  ? "border-[#b8955a] text-[#ebe2d3]"
                                  : "border-transparent text-[#ebe2d3]/42 hover:text-[#ebe2d3]/85"
                              }`}
                            >
                              {goal.label}
                            </button>
                          );
                        })}
                      </div>

                      {!hasDraggedNotes && optimization?.noteNotice && (
                        <p className="mt-3 text-[11px] leading-relaxed text-[#c9a66b]/85 italic">
                          {optimization.noteNotice}
                        </p>
                      )}

                      {hasDraggedNotes && (
                        <p className="mt-3 text-[11px] text-[#c9a66b]/85 italic">
                          Closest pours for your dragged profile ({pegMl} ml).
                        </p>
                      )}

                      {/* Ranked suggestions */}
                      <div className="mt-4 space-y-3">
                        {activeSuggestions.map((suggestion) => {
                          const sMix = suggestion.mix;
                          const iceText =
                            suggestion.iceStyle === "none"
                              ? "No ice"
                              : ICE_LABELS[suggestion.iceStyle];
                          const garnishText =
                            sMix.garnish.kind === "none"
                              ? "No garnish"
                              : sMix.garnish.shortName;
                          const measureText = sMix.mixer.isNeat
                            ? `${sMix.baseMl} ml neat`
                            : `${sMix.baseMl} ml · ${sMix.mixerMl} ml (${sMix.ratioLabel})`;
                          const isCurrentDraft =
                            tickedMixerId === suggestion.mixerId &&
                            tickedIceStyle === suggestion.iceStyle &&
                            tickedGarnishId === suggestion.garnishId &&
                            tickedMode === suggestion.mode;

                          return (
                            <div
                              key={`${suggestion.mixerId}-${suggestion.garnishId}-${suggestion.iceStyle}-${suggestion.mode}`}
                              className="border border-[#b8955a]/18 bg-[#110d09] p-3.5"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="flex items-baseline gap-2">
                                    <span className="font-serif text-[11px] text-[#b8955a] italic tabular-nums">
                                      0{suggestion.rank}
                                    </span>
                                    <p className="font-serif text-[15px] leading-snug text-[#ebe2d3]">
                                      {sMix.mixer.isNeat
                                        ? `${sMix.base.shortName}, Neat`
                                        : sMix.mixer.name}
                                    </p>
                                  </div>
                                  <p className="mt-1 text-[11px] text-[#ebe2d3]/55 tabular-nums">
                                    {measureText} · {iceText} · {garnishText} ·{" "}
                                    {MODE_LABELS[suggestion.mode]}
                                  </p>
                                </div>
                              </div>
                              <p className="mt-2 text-[12px] leading-relaxed text-[#ebe2d3]/72">
                                {suggestion.rationale}
                              </p>
                              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5">
                                <span className="text-[11px] text-[#ebe2d3]/42 italic tabular-nums">
                                  {sMix.finalAbv}% ABV in glass
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleApplySuggestion(suggestion)}
                                  className={`cursor-pointer border px-3 py-1 text-[10px] tracking-[0.18em] uppercase transition ${
                                    isCurrentDraft
                                      ? "border-[#b8955a]/45 bg-[#b8955a]/12 text-[#ebe2d3]/80"
                                      : "border-[#b8955a]/55 text-[#b8955a] hover:bg-[#b8955a] hover:text-[#0b0907]"
                                  }`}
                                >
                                  {isCurrentDraft ? "On Order Slip" : "Apply to Order"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Guided Pour Steps */}
                    <div>
                      <p className="mb-3 text-[10px] tracking-[0.22em] text-[#d6b27e] uppercase">
                        Guided Pour
                      </p>
                      <ol className="space-y-2.5 text-xs leading-relaxed text-[#f4eee4]/68">
                        {mix.steps.map((step, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="font-serif text-[11px] text-[#d6b27e]/80 italic tabular-nums">
                              0{i + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-[10px] tracking-[0.18em] text-[#f4eee4]/45 uppercase tabular-nums">
                        {profile.feedbackCount} rating
                        {profile.feedbackCount === 1 ? "" : "s"} saved
                      </span>
                      {profile.feedbackCount > 0 && (
                        <button
                          type="button"
                          onClick={resetProfile}
                          className="inline-flex cursor-pointer items-center gap-1 text-[10px] tracking-[0.16em] text-[#f4eee4]/45 uppercase transition hover:text-[#d6b27e]"
                        >
                          <RotateCcw className="h-3 w-3" /> Reset
                        </button>
                      )}
                    </div>

                    {history.length === 0 ? (
                      <p className="text-xs leading-relaxed text-[#f4eee4]/45">
                        No pours logged yet. Tap any feedback chip on the main
                        screen to save a pour and tune your personal ratio.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {history.map((entry) => {
                          const b = getBaseById(entry.baseId);
                          const m = getMixerById(entry.mixerId);
                          const fbLabel = FEEDBACK_TAGS.find(
                            (t) => t.id === entry.feedback
                          )?.label;
                          return (
                            <div
                              key={entry.id}
                              className="flex items-center justify-between border border-white/[0.08] p-3.5"
                            >
                              <div>
                                <div className="font-serif text-sm text-[#f7f2ea]">
                                  {b.shortName} · {m.shortName}
                                </div>
                                <div className="mt-0.5 text-[11px] text-[#f4eee4]/48 tabular-nums">
                                  {entry.baseMl} ml / {entry.mixerMl} ml ·{" "}
                                  {entry.mode}
                                  {fbLabel ? ` · ${fbLabel}` : ""}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => loadPour(entry)}
                                className="cursor-pointer border border-white/15 px-2.5 py-1 text-[10px] tracking-[0.14em] text-[#d6b27e] uppercase hover:border-[#d6b27e]"
                              >
                                Load
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </main>
  );
}
