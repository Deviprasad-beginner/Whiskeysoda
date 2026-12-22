"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getBaseById, getGarnishById, getMixerById } from "@/engine/catalog";
import { BOTTLE_MENU } from "@/engine/menuData";
import { INITIAL_TASTE_PROFILE, computeMix } from "@/engine/mixingEngine";
import type { BaseBeverage, BeverageCategory } from "@/engine/types";
import { useTasteStore } from "@/store/tasteStore";

const BarShelfScene = dynamic(
  () => import("@/components/three/BarShelfScene").then((m) => m.BarShelfScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[460px] items-center justify-center bg-[#120c07] text-xs tracking-[0.2em] text-[#f4eee4]/45 uppercase">
        Lighting the bar shelf
      </div>
    ),
  }
);

const MixtureStage = dynamic(
  () => import("@/components/three/MixtureStage").then((m) => m.MixtureStage),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[260px] items-center justify-center bg-[#120c07] text-xs tracking-[0.2em] text-[#f4eee4]/40 uppercase">
        Preparing glass
      </div>
    ),
  }
);

const TABS: Array<{ id: BeverageCategory | "all"; label: string }> = [
  { id: "all", label: "All (17)" },
  { id: "whisky", label: "Whisky" },
  { id: "rum", label: "Rum" },
  { id: "vodka", label: "Vodka" },
];

export function MenuExperience() {
  const router = useRouter();
  const [category, setCategory] = useState<BeverageCategory | "all">("all");
  const [selectedBaseId, setSelectedBaseId] = useState<string>(BOTTLE_MENU[0].baseId);
  const [hoveredBase, setHoveredBase] = useState<BaseBeverage | null>(null);
  const [pourVersion, setPourVersion] = useState(0);

  const loadPour = useTasteStore((s) => s.loadPour);

  const active = useMemo(() => {
    const serve =
      BOTTLE_MENU.find((item) => item.baseId === selectedBaseId) ?? BOTTLE_MENU[0];
    return {
      serve,
      base: getBaseById(serve.baseId),
      mixer: getMixerById(serve.recommendedMixerId),
      garnish: getGarnishById(serve.recommendedGarnishId),
    };
  }, [selectedBaseId]);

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

  const handleCategoryChange = (next: BeverageCategory | "all") => {
    setCategory(next);
    if (next !== "all" && active.base.category !== next) {
      const first = BOTTLE_MENU.find(
        (s) => getBaseById(s.baseId).category === next
      );
      if (first) handleSelect(first.baseId);
    }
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
          <span className="text-[11px] font-medium tracking-[0.26em] text-[#ebe2d3]/90 uppercase">
            The Cellar
          </span>
        </div>

        <Link
          href="/mixture"
          className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] text-[#b8955a] uppercase transition hover:text-[#ebe2d3]"
        >
          Tasting Room
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </header>

      <div className="grid min-h-[calc(100vh-3.5rem)] lg:grid-cols-[1.28fr_0.72fr]">
        {/* Left: Interactive 3D Backlit Bar Shelf (All 17 Bottles) */}
        <section className="relative flex flex-col border-b border-white/[0.08] lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:border-r lg:border-b-0">
          {/* Top Shelf Filter Overlay */}
          <div className="pointer-events-none absolute top-5 right-6 left-6 z-20 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10px] tracking-[0.24em] text-[#b8955a]/90 uppercase">
                Select a bottle from the cellar
              </p>
              <h1 className="mt-1 font-serif text-2xl font-normal text-[#ebe2d3] sm:text-3xl">
                Private Reserve Shelf
              </h1>
            </div>

            <div className="pointer-events-auto flex items-center gap-5 border-b border-white/15 bg-black/35 px-4 py-2 backdrop-blur-md">
              {TABS.map((t) => {
                const isActive = category === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleCategoryChange(t.id)}
                    className={`cursor-pointer text-[11px] tracking-[0.18em] uppercase transition ${
                      isActive
                        ? "text-[#d6b27e]"
                        : "text-[#f4eee4]/55 hover:text-[#f7f2ea]"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3D Shelf Canvas */}
          <div className="h-[520px] w-full flex-1 lg:h-full">
            <BarShelfScene
              activeCategory={category}
              selectedBaseId={selectedBaseId}
              onSelect={handleSelect}
              onHover={setHoveredBase}
            />
          </div>

          {/* Quiet Hover Readout Bar */}
          <div className="flex items-center justify-between border-t border-white/[0.08] bg-[#0a0908] px-6 py-3 text-[11px] text-[#f4eee4]/58">
            <span>
              {hoveredBase
                ? `${hoveredBase.name} · ${hoveredBase.abvLabel}`
                : "Top: Whisky (6) · Middle: Rum (6) · Bottom: Vodka (5)"}
            </span>
            <span className="hidden text-[#d6b27e]/85 sm:inline">
              Click any bottle to inspect
            </span>
          </div>
        </section>

        {/* Right: Selected Bottle 3D Serve Preview & Details */}
        <aside className="flex flex-col bg-[#0c0b09] lg:h-[calc(100vh-3.5rem)] lg:overflow-y-auto">
          {/* Compact Live 3D Glass Preview */}
          <div className="relative h-[270px] w-full shrink-0 border-b border-white/[0.08]">
            <div className="pointer-events-none absolute top-3.5 right-4 left-4 z-20 flex items-start justify-between">
              <div>
                <p className="text-[10px] tracking-[0.22em] text-[#d6b27e]/90 uppercase">
                  {active.serve.origin}
                </p>
                <p className="font-serif text-lg text-[#f7f2ea]">
                  {active.serve.signatureName}
                </p>
              </div>
              <span className="font-serif text-[12px] text-[#f4eee4]/60 tabular-nums">
                {active.serve.priceBand}
              </span>
            </div>
            <MixtureStage mix={activeMix} pourVersion={pourVersion} />
          </div>

          {/* Clean Bottle Details */}
          <div className="flex flex-1 flex-col justify-between p-6">
            <div className="space-y-5">
              <div className="flex items-end justify-between border-b border-white/[0.08] pb-4">
                <div>
                  <p className="text-[10px] tracking-[0.2em] text-[#f4eee4]/45 uppercase">
                    {active.base.name}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2 font-serif text-3xl text-[#f7f2ea] tabular-nums">
                    <span>{active.serve.pourMl} ml</span>
                    {active.mixer.isNeat ? (
                      <span className="font-serif text-sm tracking-[0.14em] text-[#d6b27e] italic uppercase">
                        neat
                      </span>
                    ) : (
                      <>
                        <span className="text-lg text-[#d6b27e]/75">+</span>
                        <span className="text-[#d6b27e]">
                          {active.serve.mixerMl} ml
                        </span>
                      </>
                    )}
                  </div>
                  <p className="mt-1 text-[12px] text-[#f4eee4]/55">
                    {active.mixer.isNeat ? "No mixer" : active.mixer.shortName}
                    {active.serve.recommendedIce ? " · Ice" : " · No ice"}
                    {active.garnish.kind !== "none"
                      ? ` · ${active.garnish.shortName}`
                      : ""}
                  </p>
                </div>

                <div className="text-right tabular-nums">
                  <div className="font-serif text-sm text-[#d6b27e] italic">
                    {active.serve.ratioLabel}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#f4eee4]/48">
                    {active.base.abvLabel}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-[10px] tracking-[0.16em] text-[#f4eee4]/58 uppercase">
                {active.base.tastingNotes.map((note) => (
                  <span key={note}>{note}</span>
                ))}
              </div>

              <div className="space-y-3 text-xs leading-relaxed">
                <div>
                  <span className="block text-[10px] tracking-[0.2em] text-[#d6b27e]/85 uppercase">
                    Why it works
                  </span>
                  <p className="mt-1 text-[#f4eee4]/75">
                    {active.serve.whyItWorks}
                  </p>
                </div>
                <div>
                  <span className="block text-[10px] tracking-[0.2em] text-[#d6b27e]/85 uppercase">
                    Serve tip
                  </span>
                  <p className="mt-1 text-[#f4eee4]/60">
                    {active.serve.proTip}
                  </p>
                </div>
                <p className="border-t border-white/[0.08] pt-3 text-[12px] text-[#f4eee4]/48 italic">
                  {active.serve.altServe}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenInMixture}
              className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 border border-[#d6b27e]/65 bg-[#d6b27e]/10 py-3 text-[11px] font-medium tracking-[0.22em] text-[#f7f2ea] uppercase transition hover:bg-[#d6b27e] hover:text-[#0a0908]"
            >
              Prepare in Tasting Room
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <p className="mt-4 text-center text-[10px] tracking-[0.22em] text-[#ebe2d3]/28 uppercase">
              Enjoy responsibly · 21+
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
