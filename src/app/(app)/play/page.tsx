import type { Metadata } from "next";
import Link from "next/link";
import { START_FEN } from "@/lib/chess-utils";
import { SCORECARD_MODES, SCORECARD_TAB_GROUPS, isScorecardMode, type ScorecardMode } from "@/lib/scorecard";
import { PageHeader } from "@/components/ui/page-header";
import { PlayVsEngine } from "@/components/scorecard/PlayVsEngine";
import { SetupBoard } from "@/components/scorecard/SetupBoard";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Play & Scorecard" };

type SearchParams = Promise<{ mode?: string }>;

const PLAY_MODES: ScorecardMode[] = ["play", "analyze", "setup"];

export default async function PlayPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const active: ScorecardMode = isScorecardMode(params.mode) ? params.mode : "play";
  const boardMode = PLAY_MODES.includes(active) ? active : "play";
  const activeMeta = SCORECARD_MODES.find((m) => m.mode === active);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Scorecard"
        title="Play & Train"
        description="Native TempoLab board with the Scorecard engine built in — play the engine, analyse any position, or load a FEN in the editor. Your journal, repertoire and stats stay in the sidebar."
      />

      <div className="space-y-2 rounded-xl border border-line/80 bg-surface p-3">
        {SCORECARD_TAB_GROUPS.map((group) => (
          <div key={group.label} className="flex flex-wrap items-center gap-1.5">
            <span className="w-16 shrink-0 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted/70">
              {group.label}
            </span>
            {group.modes.map((mode) => {
              const meta = SCORECARD_MODES.find((m) => m.mode === mode);
              const isActive = mode === active;
              return (
                <Link
                  key={mode}
                  href={meta?.href ?? `/play?mode=${mode}`}
                  title={meta?.tip}
                  className={cn(
                    "rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition",
                    isActive
                      ? "border-gold/40 bg-gold/10 text-gold-bright"
                      : "border-line/60 bg-[#0C0E11] text-cream/70 hover:border-gold/25 hover:text-cream",
                  )}
                >
                  {meta?.label ?? mode}
                </Link>
              );
            })}
          </div>
        ))}
        <p className="pt-1 text-[10.5px] leading-relaxed text-muted/70">
          {activeMeta?.tip} Puzzles here train the weaknesses TempoLab actually detects in your games — see{" "}
          <Link href="/puzzles" className="text-gold hover:underline">Puzzle Training</Link> and{" "}
          <Link href="/weaknesses" className="text-gold hover:underline">Weakness Analysis</Link>.
        </p>
      </div>

      {boardMode === "setup" ? (
        <SetupBoard />
      ) : (
        <PlayVsEngine initialFen={START_FEN} goal={boardMode === "analyze" ? "analysis — engine panel on the right" : "play vs the engine"} />
      )}
    </div>
  );
}
