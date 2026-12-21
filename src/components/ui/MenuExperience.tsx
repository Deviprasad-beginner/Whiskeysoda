"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getBaseById, getGarnishById, getMixerById } from "@/engine/catalog";
import { BOTTLE_MENU } from "@/engine/menuData";
import { INITIAL_TASTE_PROFILE, computeMix } from "@/engine/mixingEngine";
import type { BeverageCategory } from "@/engine/types";
import { useTasteStore } from "@/store/tasteStore";

const MixtureStage = dynamic(
  () => import("@/components/three/MixtureStage").then((m) => m.MixtureStage),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[340px] items-center justify-center bg-[#0a0908] text-xs tracking-[0.2em] text-[#f4eee4]/40 uppercase">
        Loading 3D glass
      </div>
    ),
  }
);

const TABS: Array<{ id: BeverageCategory | "all"; label: string }> = [
  { id: "all", label: "All (17)" },
  { id: "whisky", label: "Whisky (6)" },
  { id: "rum", label: "Rum (6)" },
  { id: "vodka", label: "Vodka (5)" },
];

export function MenuExperience() {
  const router = useRouter();
  const [category, setCategory] = useState<BeverageCategory | "all">("all");
  const [selectedBaseId, setSelectedBaseId] = useState<string>(BOTTLE_MENU[0].baseId);
  const [pourVersion, setPourVersion] = useState(0);

  const loadPour = useTasteStore((s) => s.loadPour);

  const items = useMemo(() => {
    return BOTTLE_MENU.map((serve) => ({
      serve,
      base: getBaseById(serve.baseId),
      mixer: getMixerById(serve.recommendedMixerId),
      garnish: getGarnishById(serve.recommendedGarnishId),
    })).filter((item) => category === "all" || item.base.category === category);
  }, [category]);

  const active = useMemo(() => {
    return items.find((i) => i.base.id === selectedBaseId) ?? items[0];
  }, [items, selectedBaseId]);

  const activeMix = useMemo(
    () =>
      computeMix({
        baseId: active.base.id,
        mixerId: active.serve.recommendedMixerId,
        garnishId: active.serve.recommendedGarnishId,
        mode: "classic",
        withIce: active.serve.recommendedIce,
        profile: INITIAL_TASTE_PROFILE,
        customBaseMl: active.serve.pourMl,
        customMixerMl: active.serve.mixerMl,
      }),
    [active]
  );

  const handleSelect = (baseId: string) => {
    setSelectedBaseId(baseId);
    setPourVersion((v) => v + 1);
  };

  const handleOpenInMixture = () => {
    loadPour({
      id: `menu-${Date.now()}`,
      timestamp: Date.now(),
      baseId: active.base.id,
      mixerId: active.serve.recommendedMixerId,
      garnishId: active.serve.recommendedGarnishId,
      withIce: active.serve.recommendedIce,
      mode: "classic",
      baseMl: active.serve.pourMl,
      mixerMl: active.serve.mixerMl,
    });
    router.push("/mixture");
  };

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
          <span className="text-[11px] font-medium tracking-[0.26em] text-[#f4eee4]/90 uppercase">
            Menu
          </span>
        </div>

        <Link
          href="/mixture"
          className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] text-[#d6b27e] uppercase transition hover:text-[#f7f2ea]"
        >
          Mixture
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </header>

      <div className="grid min-h-[calc(100vh-3.5rem)] lg:grid-cols-[1.08fr_0.92fr]">
        {/* Left: Editorial Bottle Menu List */}
        <section className="border-b border-white/[0.08] lg:border-r lg:border-b-0">
          {/* Header & Tabs */}
          <div className="border-b border-white/[0.08] px-6 pt-8 pb-5 sm:px-10">
            <p className="font-mono text-[10px] tracking-[0.24em] text-[#d6b27e]/85 uppercase">
              Signature Serve Directory
            </p>
            <h1 className="mt-2 font-serif text-3xl font-normal text-[#f7f2ea] sm:text-4xl">
              17 bottles, properly poured.
            </h1>
            <p className="mt-2 max-w-lg text-xs leading-relaxed text-[#f4eee4]/50">
              Select any bottle to preview its bartender-recommended serve, ratio,
              and garnish in 3D.
            </p>

            <div className="mt-6 flex flex-wrap gap-6">
              {TABS.map((t) => {
                const isActive = category === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCategory(t.id)}
                    className={`cursor-pointer border-b pb-2 text-[11px] tracking-[0.2em] uppercase transition ${
                      isActive
                        ? "border-[#d6b27e] text-[#f7f2ea]"
                        : "border-transparent text-[#f4eee4]/45 hover:text-[#f4eee4]/80"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hairline Bottle List */}
          <div className="divide-y divide-white/[0.06]">
            {items.map(({ serve, base, mixer }) => {
              const isSelected = active.base.id === base.id;
              return (
                <button
                  key={base.id}
                  type="button"
                  onClick={() => handleSelect(base.id)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left transition sm:px-10 ${
                    isSelected
                      ? "bg-[#d6b27e]/[0.07]"
                      : "hover:bg-white/[0.025]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        isSelected ? "ring-2 ring-[#d6b27e] ring-offset-2 ring-offset-[#0a0908]" : ""
                      }`}
                      style={{ backgroundColor: base.color }}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2.5">
                        <span className="truncate font-serif text-lg text-[#f7f2ea]">
                          {base.name}
                        </span>
                        <span className="font-mono text-[10px] text-[#f4eee4]/40">
                          {base.abvLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#f4eee4]/45">
                        {serve.origin} · {serve.signatureName}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="font-mono text-xs text-[#d6b27e]">
                      {mixer.isNeat
                        ? `${serve.pourMl} ml neat`
                        : `${serve.pourMl} + ${serve.mixerMl} ml`}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-[#f4eee4]/40">
                      {serve.ratioLabel}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Sticky Live 3D Glass + Researched Details */}
        <aside className="flex flex-col bg-[#0c0b09] lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:overflow-y-auto">
          {/* 3D Preview Stage */}
          <div className="relative h-[340px] w-full shrink-0 border-b border-white/[0.08] bg-[#0a0908] sm:h-[380px]">
            <div className="pointer-events-none absolute top-4 right-5 left-5 z-10 flex items-start justify-between">
              <div>
                <p className="font-mono text-[10px] tracking-[0.22em] text-[#d6b27e]/85 uppercase">
                  {active.serve.origin}
                </p>
                <p className="mt-0.5 font-serif text-xl text-[#f7f2ea]">
                  {active.serve.signatureName}
                </p>
              </div>
              <span className="font-mono text-[10px] text-[#f4eee4]/45">
                {active.serve.priceBand}
              </span>
            </div>
            <MixtureStage mix={activeMix} pourVersion={pourVersion} />
          </div>

          {/* Crisp Researched Spec Sheet */}
          <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
            <div className="space-y-6">
              {/* Big Ratio Readout */}
              <div className="flex items-end justify-between border-b border-white/[0.08] pb-5">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.22em] text-[#f4eee4]/40 uppercase">
                    Recommended Pour
                  </p>
                  <div className="mt-1 flex items-baseline gap-2 font-serif text-3xl text-[#f7f2ea] sm:text-4xl">
                    <span>{active.serve.pourMl} ml</span>
                    {active.mixer.isNeat ? (
                      <span className="font-mono text-xs tracking-[0.18em] text-[#d6b27e] uppercase">
                        neat
                      </span>
                    ) : (
                      <>
                        <span className="text-xl text-[#d6b27e]/70">+</span>
                        <span className="text-[#d6b27e]">
                          {active.serve.mixerMl} ml
                        </span>
                      </>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-[#f4eee4]/50">
                    {active.mixer.isNeat ? "Served neat" : active.mixer.name}
                    {active.serve.recommendedIce ? " · Ice" : " · No ice"}
                    {active.garnish.kind !== "none"
                      ? ` · ${active.garnish.shortName}`
                      : ""}
                  </p>
                </div>

                <div className="text-right font-mono">
                  <div className="text-xs text-[#d6b27e]">
                    {active.serve.ratioLabel}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#f4eee4]/40">
                    {active.base.abvLabel}
                  </div>
                </div>
              </div>

              {/* Tasting Notes */}
              <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] tracking-[0.16em] text-[#f4eee4]/55 uppercase">
                {active.base.tastingNotes.map((note) => (
                  <span key={note}>{note}</span>
                ))}
              </div>

              {/* Why it works & Pro tip */}
              <div className="space-y-4 text-xs leading-relaxed">
                <div>
                  <span className="block font-mono text-[10px] tracking-[0.2em] text-[#d6b27e]/80 uppercase">
                    Why it works
                  </span>
                  <p className="mt-1 text-[#f4eee4]/75">
                    {active.serve.whyItWorks}
                  </p>
                </div>

                <div>
                  <span className="block font-mono text-[10px] tracking-[0.2em] text-[#d6b27e]/80 uppercase">
                    Serve tip
                  </span>
                  <p className="mt-1 text-[#f4eee4]/60">
                    {active.serve.proTip}
                  </p>
                </div>

                <p className="border-t border-white/[0.08] pt-3 font-mono text-[11px] text-[#f4eee4]/45">
                  {active.serve.altServe}
                </p>
              </div>
            </div>

            {/* Action Button */}
            <button
              type="button"
              onClick={handleOpenInMixture}
              className="mt-7 flex w-full cursor-pointer items-center justify-center gap-2 border border-[#d6b27e]/65 bg-[#d6b27e]/10 py-3 text-[11px] font-medium tracking-[0.22em] text-[#f7f2ea] uppercase transition hover:bg-[#d6b27e] hover:text-[#0a0908]"
            >
              Load in Mixture
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}
