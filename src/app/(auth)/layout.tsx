import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[1fr_1.05fr]">
      <div className="relative flex min-h-screen flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <Link
            href="/"
            className="text-[11px] text-muted transition hover:text-cream"
          >
            Back to home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-12">{children}</div>
        <p className="text-center text-[10.5px] tracking-wide text-muted/80">
          © {new Date().getFullYear()} TempoLab · Chess improvement, measured.
        </p>
      </div>

      <div className="relative hidden overflow-hidden border-l border-white/[0.06] bg-[#0B0C0F] lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 bg-grid-faint bg-[size:52px_52px] opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        <div className="pointer-events-none absolute -right-24 top-1/4 h-[420px] w-[420px] rounded-full bg-gold/[0.07] blur-3xl" />
        <div className="relative flex items-center justify-between p-10">
          <span className="eyebrow">The player&apos;s workspace</span>
          <span className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-muted/80">
            <span className="h-1 w-1 rounded-full bg-positive" />
            Private by default
          </span>
        </div>

        <div className="relative mx-auto max-w-md px-10">
          <div className="relative mx-auto mb-12 w-[280px] opacity-90">
            <div className="grid grid-cols-8 overflow-hidden rounded-lg border border-white/10 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]">
              {Array.from({ length: 64 }).map((_, index) => {
                const row = Math.floor(index / 8);
                const col = index % 8;
                const light = (row + col) % 2 === 0;
                const piece =
                  row === 0 && col === 4
                    ? "♚"
                    : row === 7 && col === 4
                      ? "♔"
                      : row === 1 && col === 2
                        ? "♟"
                        : row === 6 && col === 5
                          ? "♙"
                          : row === 4 && col === 3
                            ? "♞"
                            : row === 3 && col === 4
                              ? "♞"
                              : "";
                return (
                  <div
                    key={index}
                    className="relative flex aspect-square items-center justify-center"
                    style={{ backgroundColor: light ? "#E6DDCB" : "#7B654C" }}
                  >
                    {piece && (
                      <span
                        className="chess-glyph text-[22px] leading-none"
                        style={{
                          color: "♔♙".includes(piece) ? "#FAF6EC" : "#17191C",
                          textShadow: "0 1px 2px rgba(0,0,0,0.4)",
                        }}
                      >
                        {piece}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="absolute -bottom-3 left-1/2 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-gold/50 to-transparent" />
          </div>
          <blockquote className="font-display text-[32px] leading-[1.14] tracking-[-0.01em] text-cream">
            “The most useful chess statistic is the one that changes what you{" "}
            <span className="italic text-gold">practise next</span>.”
          </blockquote>
          <p className="mt-5 flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted">
            <span className="h-px w-6 bg-gold/60" />
            A TempoLab principle
          </p>
        </div>

        <div className="relative grid grid-cols-3 gap-3 p-10">
          {[
            ["Unified journal", "One source of truth"],
            ["Measured insights", "Sample sizes included"],
            ["Purposeful training", "Built from your games"],
          ].map(([title, detail]) => (
            <div key={title} className="rounded-lg border border-white/[0.06] bg-white/[0.015] p-3">
              <p className="text-[11px] font-medium text-cream">{title}</p>
              <p className="mt-0.5 text-[10px] text-muted">{detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
