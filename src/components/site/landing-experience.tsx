"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  Check,
  CircleDot,
  FileUp,
  Gauge,
  Lock,
  Menu,
  Monitor,
  Puzzle,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  UserRoundSearch,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import { siteScroll } from "./scroll-state";

const HeroScene = dynamic(() => import("./hero-scene"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_48%,rgba(201,164,92,0.13),transparent_70%)]" />
  ),
});

const primary =
  "group inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-b from-gold-bright to-gold px-6 py-3.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#171208] shadow-[0_14px_50px_-16px_rgba(201,164,92,0.7)] transition duration-300 hover:brightness-110";

const secondary =
  "inline-flex items-center justify-center gap-2 rounded-full border border-white/15 px-6 py-3.5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-cream/75 transition duration-300 hover:border-gold/50 hover:text-gold";

const navLinks = [
  { href: "#method", label: "Method" },
  { href: "#features", label: "Features" },
  { href: "#standard", label: "The standard" },
  { href: "#access", label: "Access" },
];

const features = [
  {
    icon: BookOpen,
    label: "Journal",
    title: "A unified Game Journal",
    body: "Every game in one searchable record — Chess.com, Lichess, PGN files, or an over-the-board scoresheet. Duplicates are rejected, not counted twice.",
  },
  {
    icon: BarChart3,
    label: "Analytics",
    title: "Analytics with sample sizes",
    body: "Results by colour, opening, time control and opponent strength. Platform ratings stay separate and every comparison states how much data supports it.",
  },
  {
    icon: CircleDot,
    label: "Repertoire",
    title: "A repertoire you can rehearse",
    body: "Build lines on a legal board, annotate the ideas, recognise the opening, then practise your moves until they stick.",
  },
  {
    icon: UserRoundSearch,
    label: "Profile",
    title: "A measured chess profile",
    body: "A living summary of the strengths and gaps your games actually show. Missing data stays missing — never filled in with a guess.",
  },
  {
    icon: Search,
    label: "Weaknesses",
    title: "Findings with receipts",
    body: "Each weakness links back to the exact games and positions behind it, with a confidence label based on a stated rule.",
  },
  {
    icon: Puzzle,
    label: "Training",
    title: "Positions drawn from your play",
    body: "Verified mate-in-one chances you missed become puzzles. Rehearse repertoire lines and track goals in the Training Center.",
  },
];

const steps = [
  {
    number: "01",
    icon: FileUp,
    title: "Bring the games together",
    body: "Connect a public Chess.com or Lichess profile, upload PGN collections, or record club and tournament games manually. No passwords, ever.",
  },
  {
    number: "02",
    icon: Gauge,
    title: "Read what is actually measured",
    body: "See real records, rating history and opening results. Every metric explains its source, its sample size, and what is unavailable.",
  },
  {
    number: "03",
    icon: Target,
    title: "Work on the right things",
    body: "Review evidence, practise repertoire lines, and train on verified positions taken from your own play.",
  },
];

const trust = [
  {
    icon: ShieldCheck,
    title: "No invented statistics",
    body: "Every number is calculated from games you own. Sample sizes sit beside comparisons, and unavailable fields stay empty.",
  },
  {
    icon: Check,
    title: "Real, legal chess",
    body: "Positions are validated with a rules engine that handles castling, en passant, promotion, check and mate.",
  },
  {
    icon: Lock,
    title: "Your data stays yours",
    body: "Private by default, isolated per account, exportable as PGN or JSON, and deletable from settings.",
  },
];

const coverage = [
  ["Games & results", "Available", true],
  ["Opening splits", "Available", true],
  ["Sample sizes", "Always shown", true],
  ["Clock data", "Shown when supplied", true],
  ["Engine accuracy", "Labelled only when run", false],
] as const;

const integrations = [
  { name: "Chess.com", note: "Public archives" },
  { name: "Lichess", note: "Public game export" },
  { name: "PGN", note: "Single or collection" },
  { name: "Over the board", note: "Manual scoresheet" },
];

const faqs = [
  {
    q: "Which platforms can I bring games from?",
    a: "Public Chess.com archives and Lichess game exports, PGN files (single or multiple games), and manual over-the-board records entered move by move. TempoLab never asks for your Chess.com or Lichess password.",
  },
  {
    q: "Does TempoLab use Stockfish?",
    a: "Not yet. The data model reserves space for engine analysis, but the UI states clearly that accuracy, evaluations and blunder classifications are unavailable until that pipeline is actually run. We will not display a decorative engine number.",
  },
  {
    q: "Is my data private?",
    a: "Yes. Every query is scoped to your account, sessions are stored hashed in HTTP-only cookies, and you can export or delete everything from Settings.",
  },
  {
    q: "Is there a desktop or mobile app?",
    a: "The web application is responsive and works in modern desktop and mobile browsers. Native desktop and mobile apps are on the roadmap; there is no download yet.",
  },
  {
    q: "What does it cost?",
    a: "TempoLab is free while the product is in development. No credit card is required to create a workspace.",
  },
];

function SceneFallback() {
  return <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_48%,rgba(201,164,92,0.12),transparent_70%)]" />;
}

function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition duration-500",
        scrolled || open
          ? "border-b border-white/[0.07] bg-[#08090B]/85 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent",
      )}
    >
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:h-[78px] lg:px-12">
        <Logo className="relative z-10" />
        <nav className="hidden items-center gap-9 lg:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[10px] font-medium uppercase tracking-[0.2em] text-cream/70 transition hover:text-gold"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-5 lg:flex">
          <Link
            href="/login"
            className="text-[10px] font-medium uppercase tracking-[0.2em] text-cream/55 transition hover:text-cream"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="group inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/[0.08] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold transition hover:border-gold/70 hover:bg-gold/[0.14]"
          >
            Open the app
            <ArrowRight className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>
        </div>
        <button
          type="button"
          className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/12 text-cream/80 lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>
      {open && (
        <div className="lg:hidden">
          <div className="space-y-1 px-5 pb-6 pt-2 sm:px-8">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between border-b border-white/[0.06] py-4 text-[12px] uppercase tracking-[0.2em] text-cream/65"
              >
                {link.label}
                <ArrowRight className="h-3.5 w-3.5 text-gold/60" />
              </a>
            ))}
            <div className="flex flex-col gap-3 pt-5">
              <Link href="/register" onClick={() => setOpen(false)} className={primary}>
                Create an account
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/login" onClick={() => setOpen(false)} className={secondary}>
                Sign in
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function Beat({
  number,
  label,
  title,
  body,
}: {
  number: string;
  label: string;
  title: ReactNode;
  body: string;
}) {
  return (
    <div className="w-full rounded-2xl border border-white/[0.08] bg-[#08090B]/72 p-5 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] backdrop-blur-md md:max-w-[440px] md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none">
      <div className="flex items-center gap-3">
        <span className="text-[10px] tracking-[0.24em] text-gold">{number}</span>
        <span className="h-px w-7 bg-gold/50" />
        <span className="text-[10px] uppercase tracking-[0.24em] text-cream/70">{label}</span>
      </div>
      <h2 className="mt-4 font-display text-[clamp(32px,4vw,54px)] leading-[1.02] tracking-[-0.01em] text-cream">
        {title}
      </h2>
      <p className="mt-4 max-w-[410px] text-[13px] leading-[1.8] text-cream/55">{body}</p>
    </div>
  );
}

function ScrollStory() {
  const story = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const cue = useRef<HTMLDivElement>(null);
  const beat1 = useRef<HTMLDivElement>(null);
  const beat2 = useRef<HTMLDivElement>(null);
  const beat3 = useRef<HTMLDivElement>(null);
  const beat4 = useRef<HTMLDivElement>(null);
  const beat5 = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    siteScroll.reducedMotion = reduce;
    siteScroll.target = 0;

    const onPointer = (event: PointerEvent) => {
      siteScroll.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      siteScroll.pointerY = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    const context = gsap.context(() => {
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: story.current,
          start: "top top",
          end: "bottom bottom",
          scrub: reduce ? 0.15 : 0.25,
          onUpdate: (self) => {
            siteScroll.target = self.progress;
          },
        },
      });

      const enter = (
        element: HTMLDivElement | null,
        start: number,
        leave: number,
      ) => {
        if (!element) return;
        timeline
          .fromTo(
            element,
            { autoAlpha: 0, y: 46 },
            { autoAlpha: 1, y: 0, duration: 0.055 },
            start,
          )
          .to(element, { autoAlpha: 0, y: -26, duration: 0.045 }, leave);
      };

      timeline
        .to(hero.current, { autoAlpha: 0, y: -48, duration: 0.06 }, 0.015)
        .to(cue.current, { autoAlpha: 0, duration: 0.035 }, 0.01);

      enter(beat1.current, 0.12, 0.245);
      enter(beat2.current, 0.32, 0.435);
      enter(beat3.current, 0.49, 0.605);
      enter(beat4.current, 0.655, 0.775);
      timeline.fromTo(
        beat5.current,
        { autoAlpha: 0, y: 40 },
        { autoAlpha: 1, y: 0, duration: 0.06 },
        0.85,
      );
      timeline.fromTo(
        progress.current,
        { scaleY: 0 },
        { scaleY: 1, duration: 1, ease: "none" },
        0,
      );
    });

    const revealElements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const element = entry.target as HTMLElement;
          element.style.opacity = "1";
          element.style.transform = "translateY(0)";
          observer.unobserve(element);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );

    revealElements.forEach((element) => {
      if (reduce) {
        element.style.opacity = "1";
        element.style.transform = "none";
        return;
      }
      const rect = element.getBoundingClientRect();
      const inView = rect.top < window.innerHeight * 0.95 && rect.bottom > 0;
      if (inView) {
        element.style.opacity = "1";
        element.style.transform = "none";
        return;
      }
      element.style.opacity = "0";
      element.style.transform = "translateY(30px)";
      element.style.transition =
        "opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1), transform 0.9s cubic-bezier(0.16, 1, 0.3, 1)";
      observer.observe(element);
    });

    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh).catch(() => undefined);

    return () => {
      observer.disconnect();
      window.removeEventListener("pointermove", onPointer);
      context.revert();
      siteScroll.target = 0;
      siteScroll.smooth = 0;
    };
  }, []);

  return (
    <div ref={story} className="relative h-[560vh] md:h-[660vh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute inset-0">
          <HeroScene />
        </div>

        <div className="pointer-events-none absolute inset-0 z-10 hidden bg-[#08090B]/20 backdrop-blur-[2px] [mask-image:linear-gradient(to_right,black,transparent_64%)] md:block" />
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-[62%] bg-[linear-gradient(90deg,rgba(8,9,11,0.86)_0%,rgba(8,9,11,0.7)_42%,rgba(8,9,11,0.24)_76%,transparent_100%)] md:block" />
        <div className="pointer-events-none absolute inset-0 z-10 hidden bg-[linear-gradient(90deg,rgba(8,9,11,0.97)_0%,rgba(8,9,11,0.88)_28%,rgba(8,9,11,0.55)_50%,transparent_72%)] md:block" />
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-40 bg-[linear-gradient(180deg,rgba(8,9,11,0.68),transparent)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[52vh] bg-[linear-gradient(180deg,transparent,rgba(8,9,11,0.55)_55%,rgba(8,9,11,0.95))] md:h-64" />
        <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_70%_60%_at_50%_45%,transparent_35%,rgba(8,9,11,0.45)_100%)]" />

        <div
          ref={hero}
          className="absolute inset-0 z-20 flex items-end px-5 pb-[7vh] sm:px-8 md:items-center md:px-[7vw] md:pb-0"
        >
          <div className="w-full max-w-[640px] max-md:rounded-2xl max-md:bg-[#08090B]/60 max-md:p-4 max-md:backdrop-blur-sm">
            <div className="mb-5 flex items-center gap-3">
              <span className="h-px w-8 bg-gold/70" />
              <span className="text-[9px] uppercase tracking-[0.3em] text-gold/90 sm:text-[10px]">
                Chess improvement, measured
              </span>
            </div>
            <h1 className="font-display text-[clamp(46px,8vw,104px)] leading-[0.92] tracking-[-0.025em] text-cream">
              Every game
              <br />
              leaves a <span className="italic text-gold">pattern.</span>
            </h1>
            <p className="mt-5 max-w-[470px] text-[13px] leading-[1.8] text-cream/55 sm:mt-6 sm:text-[14.5px]">
              TempoLab brings every game you play into one journal, measures what your results
              actually show, and turns the evidence into training.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8">
              <Link href="/register" className={primary}>
                Create your workspace
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
              <a href="#method" className={secondary}>
                Explore the method
              </a>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[9.5px] uppercase tracking-[0.16em] text-cream/60 sm:mt-6">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-gold/60" />
                Private by default
              </span>
              <span className="hidden h-3 w-px bg-white/15 sm:block" />
              <span>Chess.com · Lichess · PGN · OTB</span>
            </div>
          </div>
        </div>

        <div ref={beat1} style={{ opacity: 0 }} className="absolute inset-x-5 bottom-[9vh] z-20 md:inset-y-0 md:left-[7vw] md:right-auto md:flex md:items-center">
          <Beat
            number="01"
            label="Gather"
            title={<>One journal. <span className="italic text-gold">Every game.</span></>}
            body="Chess.com archives, Lichess exports, PGN collections and over-the-board scoresheets normalise into one searchable record. Fingerprints reject duplicates before they distort your numbers."
          />
        </div>

        <div ref={beat2} style={{ opacity: 0 }} className="absolute inset-x-5 bottom-[9vh] z-20 md:inset-y-0 md:left-[7vw] md:right-auto md:flex md:items-center">
          <Beat
            number="02"
            label="Read"
            title={<>Read the results, not a <span className="italic text-gold">highlight reel.</span></>}
            body="Results by colour, opening, time control and opponent strength — with the sample size attached. Platform ratings stay separate, and unavailable fields stay empty."
          />
        </div>

        <div ref={beat3} style={{ opacity: 0 }} className="absolute inset-x-5 bottom-[9vh] z-20 md:inset-y-0 md:left-[7vw] md:right-auto md:flex md:items-center">
          <Beat
            number="03"
            label="Understand"
            title={<>Weaknesses <span className="italic text-gold">with receipts.</span></>}
            body="Every finding links back to the exact games and positions behind it, with a confidence label based on a stated rule. If the data is not there, TempoLab says so instead of inventing a number."
          />
        </div>

        <div ref={beat4} style={{ opacity: 0 }} className="absolute inset-x-5 bottom-[9vh] z-20 md:inset-y-0 md:left-[7vw] md:right-auto md:flex md:items-center">
          <Beat
            number="04"
            label="Train"
            title={<>Practise the positions that <span className="italic text-gold">beat you.</span></>}
            body="Rehearse repertoire lines on a legal board. Re-solve verified mate-in-one chances you missed in your own games — then track the work in the Training Center."
          />
        </div>

        <div ref={beat5} style={{ opacity: 0 }} className="absolute inset-x-0 bottom-[6vh] z-20 flex justify-center px-5 md:bottom-[7vh]">
          <div className="w-full max-w-[680px] rounded-2xl border border-white/[0.08] bg-[#08090B]/72 px-6 py-6 text-center backdrop-blur-md md:border-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-none">
            <div className="flex items-center justify-center gap-3">
              <span className="h-px w-7 bg-gold/50" />
              <span className="text-[9px] uppercase tracking-[0.3em] text-gold">The whole picture</span>
              <span className="h-px w-7 bg-gold/50" />
            </div>
            <h2 className="mt-4 font-display text-[clamp(30px,4.5vw,58px)] leading-[1.02] text-cream">
              Put your game <span className="italic text-gold">back together.</span>
            </h2>
            <p className="mx-auto mt-3 max-w-[430px] text-[12.5px] leading-[1.75] text-cream/50">
              One workspace built on your own games — measured honestly, and pointed at what to
              improve next.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link href="/register" className={primary}>
                Create your workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/login" className={secondary}>
                Sign in
              </Link>
            </div>
            <p className="mt-4 text-[9.5px] uppercase tracking-[0.16em] text-cream/60">
              Free while in development · No credit card
            </p>
          </div>
        </div>

        <div
          ref={cue}
          className="pointer-events-none absolute bottom-7 left-1/2 z-20 hidden -translate-x-1/2 flex-col items-center gap-3 md:flex"
        >
          <span className="text-[8.5px] uppercase tracking-[0.32em] text-cream/60">
            Scroll to disassemble
          </span>
          <span className="relative h-10 w-px overflow-hidden bg-white/10">
            <span className="absolute inset-x-0 top-0 h-4 animate-pulse bg-gold/70" />
          </span>
        </div>

        <div className="absolute right-7 top-1/2 z-20 hidden h-32 w-px -translate-y-1/2 bg-white/10 md:block">
          <div ref={progress} className="h-full w-px origin-top scale-y-0 bg-gold/70" />
        </div>
      </div>
    </div>
  );
}

function Manifesto() {
  return (
    <section className="relative border-t border-white/[0.06] px-5 py-24 sm:px-8 md:py-36">
      <div className="mx-auto max-w-[1240px]">
        <div className="grid gap-14 lg:grid-cols-[1.35fr_0.65fr] lg:gap-24">
          <div data-reveal>
            <p className="eyebrow">The premise</p>
            <h2 className="mt-5 max-w-[880px] font-display text-[clamp(38px,5.6vw,74px)] leading-[0.99] tracking-[-0.015em] text-cream">
              Most players don&apos;t need more content. They need a clear reading of{" "}
              <span className="italic text-gold">their own games.</span>
            </h2>
          </div>
          <div data-reveal className="flex flex-col justify-end gap-5">
            <p className="text-[13.5px] leading-[1.85] text-cream/55">
              TempoLab is not another place to play chess. It is the workspace where the games you
              already play become a record you can search, a picture you can trust, and a plan you
              can act on.
            </p>
            <p className="text-[13.5px] leading-[1.85] text-cream/70">
              No engagement mechanics. No invented accuracy. Just your games, measured carefully.
            </p>
            <div className="mt-2 flex items-center gap-3 border-t border-white/[0.08] pt-5 text-[9.5px] uppercase tracking-[0.2em] text-cream/60">
              <span className="h-1.5 w-1.5 rounded-full bg-gold/70" />
              Evidence first · Numbers with sources
            </div>
          </div>
        </div>

        <div className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06] sm:grid-cols-3 md:mt-24">
          {[
            {
              number: "01",
              title: "Collect",
              body: "Every source lands in one journal. Duplicates are rejected before they count.",
            },
            {
              number: "02",
              title: "Measure",
              body: "Real sample sizes, honest gaps, and platform ratings that stay separate.",
            },
            {
              number: "03",
              title: "Train",
              body: "Repertoire rehearsal and practice positions drawn from your own play.",
            },
          ].map((pillar) => (
            <div key={pillar.number} data-reveal className="bg-[#0B0C0F] p-7 md:p-8">
              <div className="flex items-baseline justify-between">
                <span className="text-[9px] uppercase tracking-[0.24em] text-gold/80">
                  {pillar.number}
                </span>
                <span className="h-px w-8 bg-white/10" />
              </div>
              <h3 className="mt-8 font-display text-[28px] text-cream">{pillar.title}</h3>
              <p className="mt-2 max-w-[280px] text-[12.5px] leading-[1.75] text-cream/70">
                {pillar.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Method() {
  return (
    <section
      id="method"
      className="scroll-mt-24 border-t border-white/[0.06] bg-[#090A0C] px-5 py-24 sm:px-8 md:py-32"
    >
      <div className="mx-auto max-w-[1240px]">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
          <div data-reveal>
            <p className="eyebrow">How it works</p>
            <h2 className="mt-4 max-w-[660px] font-display text-[clamp(36px,4.6vw,58px)] leading-[1.02] text-cream">
              From archive to <span className="italic text-gold">intent.</span>
            </h2>
          </div>
          <p data-reveal className="max-w-[420px] text-[13px] leading-[1.8] text-cream/70 lg:justify-self-end">
            The loop is deliberately simple: collect the evidence, read it honestly, then work on
            the part that matters. Nothing is skipped to make a chart look better.
          </p>
        </div>

        <div className="mt-14 grid gap-3 lg:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.number}
              data-reveal
              className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0C0E11] p-7 transition duration-500 hover:border-gold/20 md:p-9"
            >
              <div className="flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/20 bg-gold/[0.06] text-gold">
                  <step.icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
                </span>
                <span className="font-display text-[54px] leading-none text-white/[0.06]">
                  {step.number}
                </span>
              </div>
              <p className="mt-10 text-[9px] uppercase tracking-[0.24em] text-cream/60">
                Step {step.number}
              </p>
              <h3 className="mt-3 font-display text-[27px] leading-tight text-cream">
                {step.title}
              </h3>
              <p className="mt-3 text-[12.5px] leading-[1.8] text-cream/70">{step.body}</p>
              <span className="absolute inset-x-7 bottom-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent opacity-0 transition duration-500 group-hover:opacity-100" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureGrid() {
  return (
    <section
      id="features"
      className="scroll-mt-24 border-t border-white/[0.06] px-5 py-24 sm:px-8 md:py-32"
    >
      <div className="mx-auto max-w-[1240px]">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div data-reveal>
            <p className="eyebrow">Inside the workspace</p>
            <h2 className="mt-4 max-w-[680px] font-display text-[clamp(36px,4.6vw,58px)] leading-[1.02] text-cream">
              A complete improvement loop,{" "}
              <span className="italic text-gold">not a feature list.</span>
            </h2>
          </div>
          <p data-reveal className="max-w-[360px] text-[12.5px] leading-[1.8] text-cream/70">
            Six connected surfaces. Each one reads from the same journal, so the evidence travels
            with you from review to repertoire to training.
          </p>
        </div>

        <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06] sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              data-reveal
              className="group relative bg-[#0B0D10] p-7 transition duration-500 hover:bg-[#101216] md:p-8"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold/20 bg-gold/[0.06] text-gold transition duration-500 group-hover:border-gold/40">
                  <feature.icon className="h-[17px] w-[17px]" strokeWidth={1.6} />
                </span>
                <span className="text-[8.5px] uppercase tracking-[0.24em] text-cream/60">
                  {feature.label}
                </span>
              </div>
              <h3 className="mt-8 text-[14.5px] font-medium tracking-tight text-cream">
                {feature.title}
              </h3>
              <p className="mt-3 text-[12.5px] leading-[1.8] text-cream/70">{feature.body}</p>
              <span className="absolute bottom-0 left-0 h-px w-0 bg-gold/60 transition-all duration-500 group-hover:w-full" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Standard() {
  return (
    <section
      id="standard"
      className="scroll-mt-24 border-t border-white/[0.06] bg-[#090A0C] px-5 py-24 sm:px-8 md:py-32"
    >
      <div className="mx-auto grid max-w-[1240px] gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-20">
        <div data-reveal>
          <p className="eyebrow">The standard</p>
          <h2 className="mt-4 max-w-[600px] font-display text-[clamp(36px,4.8vw,62px)] leading-[1.01] text-cream">
            Evidence over assumptions.{" "}
            <span className="italic text-gold">Always.</span>
          </h2>
          <p className="mt-5 max-w-[520px] text-[13px] leading-[1.85] text-cream/70">
            A chess platform should earn your trust. That means never making a claim the data
            cannot support, never replacing real analysis with a confident-looking chart, and never
            locking your own games away.
          </p>
          <div className="mt-9 space-y-5">
            {trust.map((point) => (
              <div key={point.title} className="flex gap-4">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gold/20 bg-gold/[0.05] text-gold">
                  <point.icon className="h-4 w-4" strokeWidth={1.7} />
                </span>
                <div>
                  <h3 className="text-[13px] font-medium text-cream">{point.title}</h3>
                  <p className="mt-1 max-w-[440px] text-[12px] leading-[1.75] text-cream/70">
                    {point.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div data-reveal className="relative">
          <div className="absolute -inset-8 rounded-full bg-gold/[0.045] blur-3xl" />
          <div className="relative rounded-2xl border border-white/[0.09] bg-[#0C0E11] p-6 shadow-[0_40px_100px_-50px_rgba(0,0,0,1)] md:p-7">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-positive" />
                <span className="text-[9.5px] font-medium uppercase tracking-[0.22em] text-cream/55">
                  Data coverage
                </span>
              </div>
              <span className="rounded-md border border-gold/25 bg-gold/[0.07] px-2 py-1 text-[8.5px] uppercase tracking-[0.16em] text-gold">
                Transparent
              </span>
            </div>
            <div className="mt-5 space-y-3.5">
              {coverage.map(([label, value, positive]) => (
                <div key={label} className="flex items-center justify-between gap-4">
                  <span className="text-[12px] text-cream/50">{label}</span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[9.5px]",
                      positive
                        ? "border-positive/20 bg-positive/[0.06] text-positive"
                        : "border-white/10 bg-white/[0.03] text-cream/70",
                    )}
                  >
                    <span
                      className={cn(
                        "h-1 w-1 rounded-full",
                        positive ? "bg-positive" : "bg-cream/30",
                      )}
                    />
                    {value}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-xl border border-white/[0.07] bg-[#08090B] p-4">
              <p className="flex items-start gap-2.5 text-[10.5px] leading-[1.7] text-cream/65">
                <Brain className="mt-0.5 h-4 w-4 shrink-0 text-gold/70" />
                Engine review is a dedicated pipeline, deliberately not faked. It will be clearly
                labelled when it ships — not filled in with a decorative number before then.
              </p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                ["Rules engine", "Legal move validation"],
                ["Exports", "PGN + structured JSON"],
              ].map(([title, detail]) => (
                <div key={title} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                  <p className="text-[9px] uppercase tracking-[0.18em] text-cream/60">{title}</p>
                  <p className="mt-1 text-[11px] text-cream/60">{detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Sources() {
  return (
    <section className="border-y border-white/[0.06] bg-[#08090B] px-5 py-14 sm:px-8">
      <div className="mx-auto max-w-[1240px]">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="eyebrow">One journal, every source</p>
            <h2 className="mt-2 font-display text-[clamp(26px,3vw,36px)] text-cream">
              Bring what you already play.
            </h2>
          </div>
          <p className="max-w-[360px] text-[11.5px] leading-[1.75] text-cream/65">
            Public platform data only. TempoLab never asks for your Chess.com or Lichess password.
          </p>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {integrations.map((integration) => (
            <div
              key={integration.name}
              className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#0B0C0F] px-4 py-4"
            >
              <span className="text-[12.5px] font-medium text-cream/90">{integration.name}</span>
              <span className="text-[9px] uppercase tracking-[0.12em] text-cream/60">
                {integration.note}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Access() {
  return (
    <section
      id="access"
      className="relative scroll-mt-24 overflow-hidden border-t border-white/[0.06] px-5 py-24 sm:px-8 md:py-32"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(201,164,92,0.12),transparent_68%)]" />
      <div className="relative mx-auto max-w-[1100px]">
        <div data-reveal className="text-center">
          <div className="mb-5 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-gold/50" />
            <span className="text-[9px] uppercase tracking-[0.3em] text-gold">Access</span>
            <span className="h-px w-8 bg-gold/50" />
          </div>
          <h2 className="mx-auto max-w-[760px] font-display text-[clamp(38px,5.2vw,66px)] leading-[1.0] text-cream">
            The lab is <span className="italic text-gold">open.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[500px] text-[13px] leading-[1.85] text-cream/70">
            The web workspace is live in development. Bring your real games and start building a
            picture you can trust.
          </p>
        </div>

        <div className="mt-14 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <div
            data-reveal
            className="relative overflow-hidden rounded-3xl border border-gold/25 bg-[linear-gradient(155deg,#15130D_0%,#0C0D10_62%)] p-7 md:p-10"
          >
            <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-gold/[0.08] blur-3xl" />
            <div className="relative">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-positive/25 bg-positive/[0.07] px-3 py-1.5 text-[8.5px] uppercase tracking-[0.18em] text-positive">
                  <span className="h-1.5 w-1.5 rounded-full bg-positive" />
                  Open · development build
                </span>
                <span className="text-[8.5px] uppercase tracking-[0.18em] text-cream/60">
                  No credit card
                </span>
              </div>
              <h3 className="mt-7 font-display text-[clamp(32px,3.6vw,44px)] leading-[1.03] text-cream">
                The web workspace.
              </h3>
              <p className="mt-3 max-w-[430px] text-[12.5px] leading-[1.8] text-cream/70">
                Sign in from any modern browser. Your journal, repertoire, analytics and training
                live together, scoped to your account.
              </p>
              <ul className="mt-6 space-y-2.5">
                {[
                  "Bring games from Chess.com, Lichess, PGN or a scoresheet",
                  "Measured analytics with sample sizes attached",
                  "Export as PGN or JSON; delete your data at any time",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[11.5px] text-cream/55">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/register" className={primary}>
                  Create your workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/login" className={secondary}>
                  Sign in
                </Link>
              </div>
              <p className="mt-4 text-[9px] uppercase tracking-[0.16em] text-cream/20">
                Free while in development
              </p>
            </div>
          </div>

          <div data-reveal className="rounded-3xl border border-white/[0.08] bg-[#0B0C0F] p-7 md:p-9">
            <div className="flex items-start justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-cream/50">
                <Monitor className="h-[18px] w-[18px]" strokeWidth={1.6} />
              </span>
              <span className="rounded-full border border-white/10 px-3 py-1.5 text-[8.5px] uppercase tracking-[0.18em] text-cream/65">
                Planned
              </span>
            </div>
            <h3 className="mt-7 font-display text-[30px] leading-tight text-cream">
              Desktop &amp; mobile
            </h3>
            <p className="mt-3 text-[12px] leading-[1.8] text-cream/70">
              Native apps are on the roadmap. There is no download yet — we won&apos;t publish a
              button that doesn&apos;t work.
            </p>
            <div className="mt-7 divide-y divide-white/[0.07] border-y border-white/[0.07]">
              {[
                ["Web workspace", "Available", true],
                ["Native desktop", "Planned", false],
                ["Mobile apps", "Planned", false],
                ["Engine pipeline", "In development", false],
              ].map(([label, value, live]) => (
                <div key={String(label)} className="flex items-center justify-between py-3">
                  <span className="text-[11px] text-cream/50">{label}</span>
                  <span className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[0.1em] text-cream/65">
                    <span
                      className={cn(
                        "h-1 w-1 rounded-full",
                        live ? "bg-positive" : "bg-gold/60",
                      )}
                    />
                    {value}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-6 flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold/70" />
              <p className="text-[10px] leading-[1.7] text-cream/60">
                Planned features stay clearly labelled until they are built and verified.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section className="border-t border-white/[0.06] bg-[#090A0C] px-5 py-20 sm:px-8 md:py-28">
      <div className="mx-auto grid max-w-[1240px] gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20">
        <div data-reveal>
          <p className="eyebrow">Questions</p>
          <h2 className="mt-4 font-display text-[clamp(34px,4.2vw,50px)] leading-[1.02] text-cream">
            Answered <span className="italic text-gold">honestly.</span>
          </h2>
          <p className="mt-4 max-w-[300px] text-[12px] leading-[1.8] text-cream/65">
            If something isn&apos;t built, it is labelled as not built. That includes engine
            analysis and native apps.
          </p>
        </div>
        <div data-reveal>
          {faqs.map((item) => (
            <details key={item.q} className="group border-b border-white/[0.08]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[13px] font-medium text-cream/80 transition hover:text-cream [&::-webkit-details-marker]:hidden">
                {item.q}
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/10 text-[13px] font-normal text-gold/80 transition duration-300 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="max-w-[620px] pb-6 text-[12px] leading-[1.85] text-cream/70">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-white/[0.07] bg-[#08090B] px-5 pb-8 pt-16 sm:px-8">
      <div className="mx-auto max-w-[1240px]">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.5fr_0.8fr_0.8fr_0.8fr]">
          <div>
            <Logo />
            <p className="mt-5 max-w-[300px] text-[12px] leading-[1.8] text-cream/65">
              The chess improvement workspace. Your games, measured honestly, turned into practice
              that matters.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[8.5px] uppercase tracking-[0.18em] text-cream/65">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" />
              In development
            </div>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-[0.24em] text-cream/60">Product</p>
            <div className="mt-5 space-y-3">
              {[
                ["Game Journal", "/games"],
                ["Analytics", "/analytics"],
                ["Repertoire", "/repertoire"],
                ["Puzzle Training", "/puzzles"],
                ["Training Center", "/training"],
              ].map(([label, href]) => (
                <Link
                  key={label}
                  href={href}
                  className="block text-[11.5px] text-cream/70 transition hover:text-gold"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-[0.24em] text-cream/60">Explore</p>
            <div className="mt-5 space-y-3">
              {[
                ["Method", "#method"],
                ["Features", "#features"],
                ["The standard", "#standard"],
                ["Access", "#access"],
              ].map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  className="block text-[11.5px] text-cream/70 transition hover:text-gold"
                >
                  {label}
                </a>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-[0.24em] text-cream/60">Account</p>
            <div className="mt-5 space-y-3">
              {[
                ["Create account", "/register"],
                ["Sign in", "/login"],
                ["Settings", "/settings"],
                ["Custom Sync", "/sync"],
              ].map(([label, href]) => (
                <Link
                  key={label}
                  href={href}
                  className="block text-[11.5px] text-cream/70 transition hover:text-gold"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/[0.07] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] uppercase tracking-[0.16em] text-cream/60">
            © {year} TempoLab. Chess improvement, measured.
          </p>
          <div className="flex flex-wrap items-center gap-5 text-[9.5px] uppercase tracking-[0.14em] text-cream/60">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3 w-3 text-gold/60" />
              Private by default
            </span>
            <span>Legal move validation</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function LandingExperience() {
  return (
    <div className="relative overflow-clip bg-[#0A0B0D]">
      <SiteNav />
      <main>
        <ScrollStory />
        <Manifesto />
        <Method />
        <FeatureGrid />
        <Standard />
        <Sources />
        <Access />
        <Faq />
      </main>
      <Footer />
      <div className="pointer-events-none fixed inset-0 z-[60] noise opacity-25" />
    </div>
  );
}


