"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const HeroDrinkScene = dynamic(
  () => import("@/components/three/HeroDrinkScene").then((m) => m.HeroDrinkScene),
  { ssr: false }
);

const CHAPTERS = [
  {
    index: "01",
    label: "Glass",
    title: "Start with the glass.",
    body: "Heavy base, clean lip, generous room for aroma. Scroll slowly to build the pour.",
    align: "items-start text-left",
  },
  {
    index: "02",
    label: "Ice",
    title: "Drop the ice.",
    body: "Clear, dense cubes chill the spirit evenly without drowning its character in sudden meltwater.",
    align: "items-end text-right",
  },
  {
    index: "03",
    label: "Pour",
    title: "Let the rum rise.",
    body: "Aged amber spirit wraps around the ice — measured in proportion, never poured by guesswork.",
    align: "items-start text-left",
  },
  {
    index: "04",
    label: "Peel",
    title: "Finish with lemon.",
    body: "Expressed citrus peel lifts oak, spice, and warmth on the nose. Quiet, balanced, complete.",
    align: "items-end text-right",
  },
];

export function LandingExperience() {
  const scrollProgressRef = useRef(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const updateScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const next = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      scrollProgressRef.current = next;
      setProgress(next);
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, []);

  const activeIdx = Math.min(3, Math.floor(progress * 4));

  return (
    <main className="relative w-full bg-[#0a0908] text-[#f4eee4]">
      {/* Fixed Deconstructed 3D Canvas */}
      <HeroDrinkScene scrollProgressRef={scrollProgressRef} />

      {/* Minimal Wordmark Header */}
      <header className="fixed top-0 right-0 left-0 z-20 flex h-16 items-center justify-between px-6 sm:px-10">
        <span className="text-[11px] font-medium tracking-[0.28em] text-[#f4eee4]/80 uppercase">
          Soda Whiskey
        </span>
        <div className="flex items-center gap-6">
          <Link
            href="/menu"
            className="text-[11px] tracking-[0.22em] text-[#f4eee4]/65 uppercase transition hover:text-[#d6b27e]"
          >
            Menu
          </Link>
          <Link
            href="/mixture"
            className="border-b border-[#d6b27e]/60 pb-0.5 text-[11px] font-medium tracking-[0.22em] text-[#f4eee4]/90 uppercase transition hover:border-[#d6b27e] hover:text-[#d6b27e]"
          >
            Mixture
          </Link>
          <span className="font-mono text-[11px] tracking-[0.2em] text-[#d6b27e]/80">
            {CHAPTERS[activeIdx].index} / 04
          </span>
        </div>
      </header>

      {/* Thin vertical scroll progress hairline */}
      <div className="pointer-events-none fixed top-1/2 right-5 z-20 hidden -translate-y-1/2 flex-col items-center gap-3 sm:flex">
        <div className="relative h-28 w-px bg-white/15">
          <div
            className="w-full bg-[#d6b27e] transition-[height] duration-100"
            style={{ height: `${Math.max(4, progress * 100)}%` }}
          />
        </div>
        <span className="text-[9px] tracking-[0.22em] text-[#f4eee4]/45 uppercase">
          {CHAPTERS[activeIdx].label}
        </span>
      </div>

      {/* Scroll chapters synced to Glass -> Ice -> Pour -> Lemon */}
      <div className="relative z-10">
        {CHAPTERS.map((chapter) => (
          <section
            key={chapter.index}
            className={`mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 sm:px-12 ${chapter.align}`}
          >
            <div className="max-w-xs sm:max-w-sm">
              <p className="mb-3 font-mono text-[11px] tracking-[0.24em] text-[#d6b27e]/80 uppercase">
                {chapter.index} — {chapter.label}
              </p>
              <h1 className="font-serif text-4xl leading-[1.08] font-normal tracking-tight text-[#f7f2ea] sm:text-5xl">
                {chapter.title}
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-[#f4eee4]/60">
                {chapter.body}
              </p>
              {chapter.index === "04" && (
                <Link
                  href="/mixture"
                  className="mt-7 inline-flex items-center gap-2 border border-[#d6b27e]/60 px-5 py-2.5 text-[11px] font-medium tracking-[0.22em] text-[#f7f2ea] uppercase transition hover:bg-[#d6b27e] hover:text-[#0a0908]"
                >
                  Open Mixture →
                </Link>
              )}
            </div>
          </section>
        ))}
      </div>

      <footer className="relative z-10 border-t border-white/[0.06] py-10 text-center text-[11px] tracking-[0.14em] text-[#ebe2d3]/35 uppercase">
        Soda Whiskey · Lemon model CC0 Poly Haven
        <span className="mx-3 text-[#ebe2d3]/20">|</span>
        <span className="text-[#ebe2d3]/30">Enjoy responsibly · 21+</span>
      </footer>
    </main>
  );
}
