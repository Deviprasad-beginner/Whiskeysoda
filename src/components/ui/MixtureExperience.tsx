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
  X,
} from "lucide-react";
import {
  GARNISH_OPTIONS,
  MIXER_OPTIONS,
  getBaseById,
  getMixerById,
} from "@/engine/catalog";
import { computeMix } from "@/engine/mixingEngine";
import type {
  FeedbackTag,
  FlavorVector,
  MixingMode,
} from "@/engine/types";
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

const MODES: Array<{ id: MixingMode; label: string }> = [
  { id: "classic", label: "Traditional" },
  { id: "golden", label: "Measured" },
  { id: "personal", label: "Personal" },
];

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
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const {
    baseId,
    mixerId,
    garnishId,
    mode,
    withIce,
    customMixerMl,
    profile,
    history,
    pourVersion,
    pourKind,
    setMixerId,
    setGarnishId,
    setMode,
    toggleIce,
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
        profile,
        customMixerMl,
      }),
    [baseId, mixerId, garnishId, mode, withIce, profile, customMixerMl]
  );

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
          <div className="pointer-events-none absolute top-5 right-6 left-6 z-10 flex items-start justify-between">
            <div>
              <p className="font-mono text-[10px] tracking-[0.24em] text-[#b8955a]/85 uppercase">
                {mix.base.category} · {mix.base.abvLabel}
              </p>
              <h1 className="mt-1 font-serif text-2xl font-normal text-[#ebe2d3] sm:text-3xl">
                {mix.base.name}
              </h1>
              <Link
                href="/menu"
                className="pointer-events-auto mt-1.5 inline-block border-b border-white/20 pb-0.5 font-mono text-[10px] tracking-[0.18em] text-[#ebe2d3]/55 uppercase transition hover:border-[#b8955a] hover:text-[#b8955a]"
              >
                Change bottle →
              </Link>
            </div>
            <button
              type="button"
              onClick={triggerPour}
              className="pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 border border-white/15 bg-black/45 px-3 py-1.5 text-[10px] tracking-[0.2em] text-[#f4eee4]/80 uppercase transition hover:border-[#d6b27e]/60 hover:text-[#d6b27e]"
            >
              <Droplets className="h-3 w-3" />
              Pour
            </button>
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
                      <p className="font-mono text-[9px] tracking-[0.22em] text-[#b8955a] uppercase">
                        {inspectTarget === "bottle"
                          ? `Pure Bottle · ${mix.base.abvLabel}`
                          : `In the Glass · ${mix.finalAbv}% ABV`}
                      </p>
                      <p className="mt-0.5 font-serif text-base text-[#ebe2d3]">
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
                      aria-label="Close taste profile"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 space-y-2">
                    {FLAVOR_AXES.map((axis) => {
                      const val =
                        inspectTarget === "bottle"
                          ? mix.base.flavor[axis.key]
                          : mix.resultingFlavor[axis.key];
                      return (
                        <div
                          key={axis.key}
                          className="grid grid-cols-[64px_1fr_24px] items-center gap-2.5 text-[11px]"
                        >
                          <span className="text-[#ebe2d3]/60">{axis.label}</span>
                          <div className="h-px bg-white/15">
                            <motion.div
                              className="h-[2px] -translate-y-[0.5px] bg-[#b8955a]"
                              initial={false}
                              animate={{
                                width: `${Math.max(4, (val / 10) * 100)}%`,
                              }}
                              transition={{ duration: 0.35, ease: "easeOut" }}
                            />
                          </div>
                          <span className="text-right font-mono text-[10px] text-[#ebe2d3]/50">
                            {val.toFixed(1)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <p className="mt-3 border-t border-white/[0.08] pt-2.5 font-mono text-[10px] text-[#ebe2d3]/45">
                    {inspectTarget === "bottle"
                      ? mix.base.tastingNotes.join(" · ")
                      : `${mix.ratioLabel}${withIce ? " · Ice" : ""}${
                          mix.garnish.kind !== "none"
                            ? ` · ${mix.garnish.shortName}`
                            : ""
                        }`}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {!inspectTarget && (
              <p className="pointer-events-none absolute bottom-4 left-6 z-10 font-mono text-[10px] tracking-[0.18em] text-[#ebe2d3]/38 uppercase">
                Tap bottle or glass for taste profile
              </p>
            )}
          </div>

          {/* Quiet single-line readout under the glass */}
          <div className="flex items-center justify-between border-t border-white/[0.08] bg-[#0b0907] px-6 py-3 font-mono text-[11px] text-[#ebe2d3]/55">
            <span>{mix.ratioLabel}</span>
            <span>{mix.totalMl} ml served</span>
            <span className="text-[#b8955a]">{mix.finalAbv}% ABV in glass</span>
          </div>
        </section>

        {/* Right: Zero-Reading 3-Second Pour Controls */}
        <section className="flex flex-col justify-between divide-y divide-white/[0.08] bg-[#0c0b09]">
          {/* Hero Pour Readout + Mode Switch */}
          <div className="px-6 py-6 sm:px-9">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] tracking-[0.24em] text-[#f4eee4]/40 uppercase">
                  Pour
                </p>
                <div className="mt-1 flex items-baseline gap-2.5 font-serif text-4xl font-normal tracking-tight text-[#f7f2ea] sm:text-5xl">
                  <span>{mix.baseMl} ml</span>
                  {mix.mixer.isNeat ? (
                    <span className="font-mono text-sm tracking-[0.18em] text-[#d6b27e] uppercase">
                      neat
                    </span>
                  ) : (
                    <>
                      <span className="text-2xl text-[#d6b27e]/75">+</span>
                      <span className="text-[#d6b27e]">{mix.mixerMl} ml</span>
                    </>
                  )}
                </div>
                <p className="mt-1.5 font-mono text-[11px] text-[#f4eee4]/45">
                  {mix.base.shortName}
                  {mix.mixer.isNeat ? "" : ` + ${mix.mixer.shortName}`}
                  {withIce ? " · Ice" : ""}
                  {mix.garnish.kind !== "none" ? ` · ${mix.garnish.shortName}` : ""}
                </p>
              </div>

              {/* Mode Switch */}
              <div className="inline-flex border border-white/[0.12]">
                {MODES.map((m, idx) => {
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`cursor-pointer px-3.5 py-2 font-mono text-[11px] tracking-[0.12em] uppercase transition ${
                        idx < MODES.length - 1 ? "border-r border-white/[0.12]" : ""
                      } ${
                        active
                          ? "bg-[#f4eee4] font-medium text-[#0a0908]"
                          : "text-[#f4eee4]/60 hover:bg-white/[0.04] hover:text-[#f7f2ea]"
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Mixer */}
          <div className="px-6 py-6 sm:px-8">
            <p className="mb-3 font-mono text-[10px] tracking-[0.22em] text-[#ebe2d3]/40 uppercase">
              Mixer
            </p>
            <div className="grid grid-cols-3 gap-2">
              {MIXER_OPTIONS.map((m) => {
                const active = m.id === mixerId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMixerId(m.id)}
                    className={`cursor-pointer border px-2.5 py-2.5 text-center text-xs transition ${
                      active
                        ? "border-[#b8955a]/80 bg-[#b8955a]/[0.1] text-[#ebe2d3]"
                        : "border-white/[0.08] text-[#ebe2d3]/60 hover:border-white/25 hover:text-[#ebe2d3]"
                    }`}
                  >
                    {m.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ice + Garnish Chips */}
          <div className="px-6 py-6 sm:px-8">
            <p className="mb-3 font-mono text-[10px] tracking-[0.22em] text-[#ebe2d3]/40 uppercase">
              Ice &amp; Accompaniments
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleIce}
                className={`cursor-pointer border px-3 py-1.5 font-mono text-[10px] tracking-[0.16em] uppercase transition ${
                  withIce
                    ? "border-[#d6b27e]/80 bg-[#d6b27e]/[0.1] text-[#d6b27e]"
                    : "border-white/15 text-[#f4eee4]/45 hover:border-white/30"
                }`}
              >
                Ice {withIce ? "On" : "Off"}
              </button>
              <span className="mx-1 h-4 w-px bg-white/10" />
              {GARNISH_OPTIONS.map((g) => {
                const active = g.id === garnishId;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGarnishId(g.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 text-xs transition ${
                      active
                        ? "border-[#d6b27e]/80 bg-[#d6b27e]/[0.09] text-[#f7f2ea]"
                        : "border-white/[0.08] text-[#f4eee4]/60 hover:border-white/25"
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: g.color }}
                    />
                    {g.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact 1-Tap Feedback Row */}
          <div className="px-6 py-5 sm:px-9">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {FEEDBACK_TAGS.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => handleFeedback(tag.id, tag.label)}
                    className="cursor-pointer border border-white/[0.1] px-2.5 py-1.5 text-[11px] text-[#f4eee4]/70 transition hover:border-[#d6b27e] hover:text-[#d6b27e]"
                  >
                    {tag.label}
                  </button>
                ))}
              </div>
              <AnimatePresence mode="wait">
                {feedbackMsg ? (
                  <motion.span
                    key="msg"
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="font-mono text-[10px] tracking-[0.12em] text-[#d6b27e]"
                  >
                    {feedbackMsg}
                  </motion.span>
                ) : (
                  <motion.button
                    key="details-hint"
                    type="button"
                    onClick={() => setDrawerTab("details")}
                    className="cursor-pointer font-mono text-[10px] tracking-[0.14em] text-[#f4eee4]/35 uppercase transition hover:text-[#d6b27e]"
                  >
                    Math &amp; steps →
                  </motion.button>
                )}
              </AnimatePresence>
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
                    className={`cursor-pointer border-b pb-1 font-mono text-[11px] tracking-[0.2em] uppercase transition ${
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
                    className={`cursor-pointer border-b pb-1 font-mono text-[11px] tracking-[0.2em] uppercase transition ${
                      drawerTab === "log"
                        ? "border-[#d6b27e] text-[#f7f2ea]"
                        : "border-transparent text-[#f4eee4]/45 hover:text-[#f4eee4]"
                    }`}
                  >
                    Log ({history.length})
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
                    {/* Bottle note + ABV math */}
                    <div>
                      <p className="font-mono text-[10px] tracking-[0.22em] text-[#d6b27e] uppercase">
                        ABV &amp; Ratio Math
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#f4eee4]/75">
                        {mix.explanation}
                      </p>
                      <p className="mt-2 font-mono text-[11px] text-[#f4eee4]/50">
                        {mix.abvNote}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#f4eee4]/45">
                        {mix.base.description}
                      </p>
                    </div>

                    {/* Volume & Strength Grid */}
                    <div className="grid grid-cols-3 border border-white/[0.08] text-center">
                      <div className="border-r border-white/[0.08] py-3">
                        <div className="text-[10px] tracking-[0.16em] text-[#f4eee4]/40 uppercase">
                          In-Glass
                        </div>
                        <div className="mt-1 font-mono text-sm text-[#d6b27e]">
                          {mix.finalAbv}%
                        </div>
                      </div>
                      <div className="border-r border-white/[0.08] py-3">
                        <div className="text-[10px] tracking-[0.16em] text-[#f4eee4]/40 uppercase">
                          Ice Melt
                        </div>
                        <div className="mt-1 font-mono text-sm text-[#f7f2ea]">
                          {mix.dilutionMl} ml
                        </div>
                      </div>
                      <div className="py-3">
                        <div className="text-[10px] tracking-[0.16em] text-[#f4eee4]/40 uppercase">
                          Balance
                        </div>
                        <div className="mt-1 font-mono text-sm text-[#f7f2ea]">
                          {mix.balanceScore}%
                        </div>
                      </div>
                    </div>

                    {/* Optional Fine-tune Slider */}
                    {!mix.mixer.isNeat && (
                      <div>
                        <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-[#f4eee4]/60">
                          <span>Fine-tune {mix.mixer.shortName}</span>
                          <span className="text-[#d6b27e]">{mix.mixerMl} ml</span>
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

                    {/* Flavor Profile */}
                    <div>
                      <p className="mb-3 font-mono text-[10px] tracking-[0.22em] text-[#d6b27e] uppercase">
                        Resulting Flavor
                      </p>
                      <div className="space-y-2.5">
                        {FLAVOR_AXES.map((axis) => {
                          const value = mix.resultingFlavor[axis.key];
                          return (
                            <div
                              key={axis.key}
                              className="grid grid-cols-[76px_1fr_28px] items-center gap-3 text-xs"
                            >
                              <span className="text-[#f4eee4]/60">
                                {axis.label}
                              </span>
                              <div className="h-px bg-white/15">
                                <motion.div
                                  className="h-[2px] -translate-y-[0.5px] bg-[#d6b27e]"
                                  initial={false}
                                  animate={{
                                    width: `${Math.max(4, (value / 10) * 100)}%`,
                                  }}
                                  transition={{
                                    type: "spring",
                                    stiffness: 180,
                                    damping: 26,
                                  }}
                                />
                              </div>
                              <span className="text-right font-mono text-[11px] text-[#f4eee4]/50">
                                {value.toFixed(1)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Guided Pour Steps */}
                    <div>
                      <p className="mb-3 font-mono text-[10px] tracking-[0.22em] text-[#d6b27e] uppercase">
                        Guided Pour
                      </p>
                      <ol className="space-y-2.5 text-xs leading-relaxed text-[#f4eee4]/65">
                        {mix.steps.map((step, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="font-mono text-[10px] text-[#d6b27e]/75">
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
                      <span className="font-mono text-[10px] tracking-[0.16em] text-[#f4eee4]/45 uppercase">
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
                                <div className="text-xs font-medium text-[#f7f2ea]">
                                  {b.shortName} · {m.shortName}
                                </div>
                                <div className="mt-0.5 font-mono text-[10px] text-[#f4eee4]/45">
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
