"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";

const HeroScene = dynamic(() => import("./hero-scene"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_48%,rgba(201,164,92,0.12),transparent_70%)]" />
  ),
});

export default function QuickHero() {
  return (
    <main className="relative flex min-h-[100svh] flex-col overflow-hidden bg-[#08090B]">
      <div className="absolute inset-0">
        <HeroScene />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(8,9,11,0.85)_0%,transparent_22%,transparent_55%,rgba(8,9,11,0.92)_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_50%_45%,transparent_30%,rgba(8,9,11,0.55)_100%)]" />

      <header className="relative z-20 border-b border-white/[0.06]">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-6 lg:px-12">
          <Logo />
          <div className="flex items-center gap-5">
            <Link
              href="/login"
              className="hidden text-[10px] font-medium uppercase tracking-[0.2em] text-cream/55 transition hover:text-cream sm:block"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="group inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/[0.08] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold transition hover:border-gold/70 hover:bg-gold/[0.14]"
            >
              Open the app
              <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </header>

      <div className="relative z-20 mt-auto px-6 pb-14 sm:pb-20 lg:px-12">
        <div className="max-w-[620px]">
          <div className="mb-5 flex items-center gap-3">
            <span className="h-px w-8 bg-gold/70" />
            <span className="text-[10px] uppercase tracking-[0.28em] text-gold/90">
              Chess improvement, measured
            </span>
          </div>
          <h1 className="font-display text-[clamp(46px,7.6vw,96px)] leading-[0.92] tracking-[-0.02em] text-cream">
            Every game
            <br />
            leaves a <span className="italic text-gold">pattern.</span>
          </h1>
          <p className="mt-6 max-w-[480px] text-[14px] leading-[1.75] text-cream/55">
            TempoLab brings every game you play into one journal, measures what your results
            actually show, and turns the evidence into training.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/register"
              className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-b from-gold-bright to-gold px-6 py-3.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#171208] shadow-[0_14px_50px_-16px_rgba(201,164,92,0.7)] transition hover:brightness-110"
            >
              Create your workspace
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-cream/60">
              <ShieldCheck className="h-3.5 w-3.5 text-gold/60" />
              Private by default
            </span>
          </div>
          <p className="mt-6 text-[10px] uppercase tracking-[0.18em] text-cream/60">
            Live 3D preview · The full scroll experience is being assembled
          </p>
        </div>
      </div>
    </main>
  );
}
