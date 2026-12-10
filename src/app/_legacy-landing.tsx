import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  Check,
  CircleDot,
  FolderUp,
  LineChart,
  Puzzle,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  UserRoundSearch,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Chessboard } from "@/components/chess/chessboard";
import { cn } from "@/lib/utils";

const features = [
  {
    icon: BookOpen,
    title: "A unified Game Journal",
    body: "Every game in one searchable record, whether it came from Chess.com, Lichess, a PGN file, or an over-the-board scoresheet.",
  },
  {
    icon: BarChart3,
    title: "Analytics with sample sizes",
    body: "Results by colour, opening, time control and opponent strength. Platform ratings stay separate and every comparison states how much data backs it.",
  },
  {
    icon: CircleDot,
    title: "An opening repertoire you can use",
    body: "Build lines on a legal board, annotate the ideas, see an opening tree, and rehearse your moves until they stick.",
  },
  {
    icon: UserRoundSearch,
    title: "A Personal Chess Profile",
    body: "A living summary of your measured strengths and gaps. Missing data is shown as missing — never invented.",
  },
  {
    icon: Search,
    title: "Evidence-first weaknesses",
    body: "Each finding links back to the exact games and positions behind it, with a confidence label based on a stated rule.",
  },
  {
    icon: Puzzle,
    title: "Training drawn from your games",
    body: "Verified mate-in-one opportunities you missed become practice positions. No random puzzle feed pretending to know you.",
  },
];

const steps = [
  {
    number: "01",
    title: "Bring the games together",
    body: "Connect a public Chess.com or Lichess profile, upload PGN collections, or record club and tournament games manually.",
    icon: FolderUp,
  },
  {
    number: "02",
    title: "Understand what is measured",
    body: "See your real records, rating history and opening results. Every metric explains its source, its sample size and what is unavailable.",
    icon: LineChart,
  },
  {
    number: "03",
    title: "Work on the right things",
    body: "Review evidence, practise repertoire lines, and train on verified positions taken from your own play.",
    icon: Target,
  },
];

const integrations = [
  { name: "Chess.com", note: "Public archives, no password" },
  { name: "Lichess", note: "Public game export" },
  { name: "PGN files", note: "Single or multi-game" },
  { name: "Over the board", note: "Manual records & moves" },
];

const trustPoints = [
  {
    title: "No invented statistics",
    body: "Every number is calculated from games you own. Sample sizes sit beside comparisons, and unavailable fields stay empty.",
    icon: ShieldCheck,
  },
  {
    title: "Real legal chess",
    body: "Positions are validated with a chess rules engine that handles castling, en passant, promotion, check and mate.",
    icon: Check,
  },
  {
    title: "Your data stays yours",
    body: "Private by default, isolated per account, exportable as PGN, and deletable from settings.",
    icon: ShieldCheck,
  },
];

export default function LandingPage() {
  return (
    <div className="relative overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[800px] bg-hero-glow" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[800px] bg-grid-faint bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_80%_65%_at_50%_0%,black,transparent_78%)]" />

      <header className="relative z-20 border-b border-white/[0.06]">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-5 sm:px-8">
          <Logo />
          <nav className="hidden items-center gap-7 md:flex">
            <a href="#features" className="text-[13px] text-muted transition hover:text-cream">
              Features
            </a>
            <a href="#how-it-works" className="text-[13px] text-muted transition hover:text-cream">
              How it works
            </a>
            <a href="#principles" className="text-[13px] text-muted transition hover:text-cream">
              Principles
            </a>
            <a href="#sources" className="text-[13px] text-muted transition hover:text-cream">
              Sources
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              Sign in
            </Link>
            <Link href="/register" className={buttonVariants({ size: "sm" })}>
              Get started
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        <section className="mx-auto max-w-6xl px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:pb-28">
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
            <div className="animate-fade-up">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold/20 bg-gold/[0.06] px-3 py-1.5">
                <Sparkles className="h-3.5 w-3.5 text-gold" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                  Chess intelligence, not guesswork
                </span>
              </div>
              <h1 className="max-w-[620px] font-display text-[clamp(44px,7.4vw,72px)] leading-[0.98] tracking-[-0.02em] text-cream">
                Understand your game.
                <br />
                Find your weaknesses.
                <br />
                <span className="italic text-gold">Improve with purpose.</span>
              </h1>
              <p className="mt-6 max-w-[540px] text-[15px] leading-[1.7] text-muted sm:text-base">
                Your personal chess improvement platform. Bring your games together, understand
                your performance, build a repertoire, and train around what you actually need to
                improve.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/register" className={buttonVariants({ size: "lg" })}>
                  Get started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#features" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                  Explore features
                </a>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-gold/80" /> Chess.com &amp; Lichess
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-gold/80" /> PGN &amp; over-the-board
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-gold/80" /> Export anytime
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[470px] animate-fade-up [animation-delay:120ms]">
              <div className="absolute -inset-10 rounded-full bg-gold/[0.055] blur-3xl" />
              <div className="relative">
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded border border-gold/25 bg-gold/10">
                      <Target className="h-3 w-3 text-gold" />
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
                      Position review
                    </span>
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.16em] text-muted/70">
                    Illustrative
                  </span>
                </div>

                <div className="relative rounded-2xl border border-gold/15 bg-[#0D0E10]/90 p-2 shadow-gold backdrop-blur sm:p-3">
                  <Chessboard
                    fen="6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1"
                    coordinates={false}
                    highlightSquares={["e8"]}
                    ariaLabel="Illustrative chess position with a back-rank mate available"
                  />
                  <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-3">
                    <div className="flex items-center gap-2 text-[11px] text-muted">
                      <ShieldCheck className="h-3.5 w-3.5 text-gold/80" />
                      Verified with legal move generation
                    </div>
                    <Badge variant="gold">Mate in 1</Badge>
                  </div>
                </div>

                <div className="absolute -left-6 bottom-20 hidden w-[220px] rounded-xl border border-white/10 bg-[#14171C]/95 p-3.5 shadow-soft backdrop-blur sm:block">
                  <div className="flex items-center gap-2">
                    <Search className="h-3.5 w-3.5 text-gold" />
                    <p className="text-[11px] font-semibold text-cream">Evidence first</p>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                    Every insight links back to the games and positions behind it.
                  </p>
                </div>

                <div className="absolute -right-4 top-24 hidden rounded-lg border border-positive/20 bg-[#101812]/95 px-3 py-2 shadow-soft backdrop-blur sm:block">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Detection</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[12px] font-medium text-positive">
                    <Check className="h-3.5 w-3.5" /> Legal mate found
                  </p>
                </div>
              </div>
              <p className="mt-4 text-center text-[10px] tracking-wide text-muted/80">
                Illustration only. Your dashboard uses only your imported data.
              </p>
            </div>
          </div>
        </section>

        <section id="features" className="relative border-t border-white/[0.06] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="eyebrow">Built around the player</p>
              <h2 className="mt-3 font-display text-[38px] leading-[1.05] tracking-[-0.01em] text-cream sm:text-[46px]">
                A complete record, a clearer picture
              </h2>
              <p className="mt-4 text-[14px] leading-relaxed text-muted">
                TempoLab is not another place to play chess. It is the place where the games you
                already play become an organised improvement plan.
              </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="group rounded-xl border border-line/70 bg-surface/70 p-5 transition duration-200 hover:-translate-y-0.5 hover:border-gold/25 hover:bg-surface"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-raised text-gold transition group-hover:border-gold/25 group-hover:bg-gold/[0.07]">
                    <feature.icon className="h-[17px] w-[17px]" strokeWidth={1.7} />
                  </div>
                  <h3 className="mt-4 text-[14px] font-semibold tracking-tight text-cream">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{feature.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-t border-white/[0.06] bg-[#0C0D10] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
              <div>
                <p className="eyebrow">How it works</p>
                <h2 className="mt-3 font-display text-[38px] leading-[1.05] text-cream sm:text-[44px]">
                  From scattered games to a plan
                </h2>
                <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-muted">
                  The loop is deliberately simple. Collect the evidence, read it honestly, then work
                  on the part that matters.
                </p>
                <div className="mt-8 hidden items-center gap-3 text-[11px] text-muted lg:flex">
                  <RefreshCw className="h-3.5 w-3.5 text-gold" />
                  Sync new games when you choose
                </div>
              </div>
              <div className="space-y-3">
                {steps.map((step) => (
                  <div
                    key={step.number}
                    className="flex gap-5 rounded-xl border border-line/70 bg-surface/60 p-5 transition hover:border-line"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-gold/20 bg-gold/[0.06]">
                      <step.icon className="h-[18px] w-[18px] text-gold" strokeWidth={1.7} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-[10px] font-semibold tracking-[0.18em] text-gold/70">
                          {step.number}
                        </span>
                        <h3 className="text-[14px] font-semibold text-cream">{step.title}</h3>
                      </div>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{step.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="principles" className="border-t border-white/[0.06] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
              <div>
                <p className="eyebrow">The standard</p>
                <h2 className="mt-3 max-w-xl font-display text-[38px] leading-[1.05] text-cream sm:text-[46px]">
                  Evidence over assumptions.
                  <br />
                  <span className="italic text-gold">Improvement over engagement.</span>
                </h2>
                <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-muted">
                  A chess platform should earn your trust. That means never making a claim the data
                  cannot support, never replacing real analysis with a confident-looking chart, and
                  never locking your own games away.
                </p>
                <div className="mt-8 space-y-4">
                  {trustPoints.map((point) => (
                    <div key={point.title} className="flex gap-3.5">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-gold/20 bg-gold/[0.05]">
                        <point.icon className="h-3.5 w-3.5 text-gold" strokeWidth={1.8} />
                      </div>
                      <div>
                        <h3 className="text-[13px] font-medium text-cream">{point.title}</h3>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{point.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="relative mx-auto w-full max-w-md">
                <div className="rounded-xl border border-line bg-surface p-5 shadow-soft">
                  <div className="flex items-center justify-between border-b border-line/80 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-positive" />
                      <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                        Data coverage
                      </span>
                    </div>
                    <Badge variant="gold">Transparent</Badge>
                  </div>
                  <div className="mt-4 space-y-3">
                    {[
                      ["Games & results", "Available", true],
                      ["Opening splits", "Available", true],
                      ["Sample sizes", "Always shown", true],
                      ["Clock data", "Shown when supplied", true],
                      ["Engine accuracy", "Only when actually run", false],
                    ].map(([label, value, positive]) => (
                      <div key={String(label)} className="flex items-center justify-between gap-4">
                        <span className="text-[12px] text-muted">{label}</span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px]",
                            positive
                              ? "border-positive/20 bg-positive/[0.07] text-positive"
                              : "border-line bg-raised text-muted",
                          )}
                        >
                          <span
                            className={cn(
                              "h-1 w-1 rounded-full",
                              positive ? "bg-positive" : "bg-muted/70",
                            )}
                          />
                          {value}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 rounded-lg border border-line/70 bg-[#0C0E11] p-3">
                    <p className="flex items-start gap-2 text-[10.5px] leading-relaxed text-muted">
                      <Brain className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold/80" />
                      Engine analysis is a dedicated pipeline, not a decorative number. It will be
                      clearly labelled whenever it is used.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="sources" className="border-t border-white/[0.06] bg-[#0C0D10] py-16">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Bring what you already play</p>
                <h2 className="mt-2 font-display text-[30px] text-cream sm:text-[34px]">
                  One journal, every source
                </h2>
              </div>
              <p className="max-w-sm text-[11.5px] leading-relaxed text-muted">
                Public platform data only. TempoLab never asks for your Chess.com or Lichess
                password.
              </p>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {integrations.map((integration) => (
                <div
                  key={integration.name}
                  className="flex items-center justify-between rounded-lg border border-line/70 bg-surface/70 px-4 py-3"
                >
                  <span className="text-[13px] font-medium text-cream">{integration.name}</span>
                  <span className="text-[10px] text-muted">{integration.note}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-white/[0.06] py-20">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="relative overflow-hidden rounded-2xl border border-gold/20 bg-[#11120F] px-6 py-12 text-center sm:px-12 sm:py-16">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(201,164,92,0.16),transparent_70%)]" />
              <div className="relative">
                <div className="mx-auto mb-5 flex h-10 w-10 items-center justify-center rounded-lg border border-gold/30 bg-gold/10">
                  <Sparkles className="h-4 w-4 text-gold" />
                </div>
                <h2 className="mx-auto max-w-2xl font-display text-[36px] leading-[1.08] text-cream sm:text-[44px]">
                  Your games should tell you what to do next.
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-[13px] leading-relaxed text-muted">
                  Start with your real games. Build a measured picture of your play, then use it.
                </p>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <Link href="/register" className={buttonVariants({ size: "lg" })}>
                    Create your workspace
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/login" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                    Sign in
                  </Link>
                </div>
                <p className="mt-5 text-[10.5px] text-muted/80">
                  Free to use while the product is in development.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="text-[11px] text-muted/80">Chess improvement, measured.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3 w-3" /> Private by default
            </span>
            <span className="text-muted/40">© {new Date().getFullYear()} TempoLab</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
