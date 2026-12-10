"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Chess } from "chess.js";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Crosshair,
  Eye,
  ExternalLink,
  Lightbulb,
  Loader2,
  RotateCcw,
  Target,
  X,
} from "lucide-react";
import { Chessboard, type BoardMove } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/stat";
import { cn } from "@/lib/utils";
import { recordPuzzleAttemptAction } from "@/server/actions/puzzle-actions";

export type TrainerPuzzle = {
  id: string;
  fen: string;
  solutions: string[];
  solutionSan: string;
  playedMove: string;
  sideToMove: "white" | "black";
  gameId: string;
  opponent: string | null;
  ply: number;
  theme: string;
  attempts: number;
  solvedCount: number;
};

export function PuzzleTrainer({ puzzles }: { puzzles: TrainerPuzzle[] }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<"solving" | "correct" | "incorrect" | "revealed">("solving");
  const [boardFen, setBoardFen] = useState(puzzles[0]?.fen ?? "");
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [movesPlayed, setMovesPlayed] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const [solvedIds, setSolvedIds] = useState<Set<string>>(
    () => new Set(puzzles.filter((puzzle) => puzzle.solvedCount > 0).map((puzzle) => puzzle.id)),
  );

  const puzzle = puzzles[index];
  const total = puzzles.length;
  const accuracy = useMemo(() => {
    const attempts = puzzles.reduce((sum, item) => sum + item.attempts, 0);
    const solved = puzzles.reduce((sum, item) => sum + item.solvedCount, 0);
    return attempts > 0 ? (solved / attempts) * 100 : null;
  }, [puzzles]);

  if (!puzzle) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-surface/40 px-6 py-12 text-center">
        <Target className="mx-auto h-6 w-6 text-muted/40" />
        <p className="mt-3 text-[13px] font-medium text-cream">Your puzzle set is empty</p>
        <p className="mx-auto mt-1 max-w-sm text-[11px] leading-relaxed text-muted">
          Puzzles are generated only from verified mate-in-one chances in your own scanned games.
          Import games first, then scan them for positions.
        </p>
        <Link
          href="/weaknesses"
          className="mt-4 inline-flex items-center gap-1 text-[11px] font-medium text-gold hover:underline"
        >
          Go to weakness scanning <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    );
  }

  function resetPuzzle(targetIndex = index) {
    const next = puzzles[targetIndex];
    if (!next) return;
    setIndex(targetIndex);
    setStatus("solving");
    setBoardFen(next.fen);
    setLastMove(null);
    setMessage(null);
    setMovesPlayed([]);
    setStartedAt(Date.now());
  }

  function finishAttempt(correct: boolean, playedUci: string, nextFen: string) {
    setStatus(correct ? "correct" : "incorrect");
    setBoardFen(nextFen);
    setMovesPlayed((current) => [...current, playedUci]);
    if (correct) {
      setSolvedIds((current) => new Set(current).add(puzzle.id));
      setMessage(
        `Correct. ${puzzle.solutionSan} is the mate. The chance came from move ${Math.ceil(puzzle.ply / 2)} of your game.`,
      );
    } else {
      const playedLabel = `${playedUci.slice(0, 2)}→${playedUci.slice(2, 4)}${playedUci.length > 4 ? `=${playedUci.slice(4)}` : ""}`;
      setMessage(
        `${playedLabel} is not mating. The verified solution is ${puzzle.solutionSan}. This attempt has been recorded.`,
      );
    }
    startTransition(async () => {
      await recordPuzzleAttemptAction({
        puzzleId: puzzle.id,
        correct,
        durationMs: Date.now() - startedAt,
        movesPlayed: [...movesPlayed, playedUci],
      });
      router.refresh();
    });
  }

  function handleMove(move: BoardMove) {
    if (status !== "solving") return;
    const uci = `${move.from}${move.to}${move.promotion ?? ""}`;
    let nextFen = puzzle.fen;
    try {
      const chess = new Chess(puzzle.fen);
      const played = chess.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion,
      });
      if (!played) return;
      nextFen = chess.fen();
      const correct = puzzle.solutions.includes(uci);
      setLastMove({ from: move.from, to: move.to });
      finishAttempt(correct, uci, nextFen);
    } catch {
      setMessage("That move could not be played in this position.");
    }
  }

  function next() {
    if (index + 1 >= total) {
      resetPuzzle(0);
      return;
    }
    resetPuzzle(index + 1);
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="mx-auto w-full max-w-[680px]">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="gold">
              Puzzle {index + 1} / {total}
            </Badge>
            <span className="text-[10.5px] capitalize text-muted">
              {puzzle.sideToMove} to move
            </span>
            <span className="text-[10px] text-muted/80">{puzzle.theme}</span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={status !== "solving"}
              onClick={() => {
                setStatus("revealed");
                setMessage(`Solution: ${puzzle.solutionSan}. Replaying the mate on the board.`);
                try {
                  const chess = new Chess(puzzle.fen);
                  const first = puzzle.solutions[0];
                  if (first) {
                    const played = chess.move({
                      from: first.slice(0, 2),
                      to: first.slice(2, 4),
                      promotion: (first[4] as "q" | "r" | "b" | "n" | undefined) ?? undefined,
                    });
                    if (played) {
                      setBoardFen(chess.fen());
                      setLastMove({ from: played.from, to: played.to });
                    }
                  }
                } catch {
                  // Keep the position unchanged if the stored solution is malformed.
                }
              }}
            >
              <Eye className="h-3.5 w-3.5" /> Show solution
            </Button>
            <Button variant="ghost" size="sm" onClick={() => resetPuzzle()}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          </div>
        </div>

        <Chessboard
          fen={boardFen}
          orientation={puzzle.sideToMove}
          interactive={status === "solving"}
          onMove={handleMove}
          lastMove={lastMove}
          ariaLabel="Mate-in-one puzzle board"
        />

        <div className="mt-2 rounded-lg border border-line/70 bg-surface px-3.5 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-medium text-cream">
              Find the legal mate in one.
            </p>
            {status === "correct" && (
              <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-positive">
                <Check className="h-3.5 w-3.5" /> Solved
              </span>
            )}
            {status === "incorrect" && (
              <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-negative">
                <X className="h-3.5 w-3.5" /> Missed
              </span>
            )}
          </div>
          {message && (
            <p
              className={cn(
                "mt-1.5 text-[10.5px] leading-relaxed",
                status === "correct"
                  ? "text-positive"
                  : status === "incorrect"
                    ? "text-negative"
                    : "text-muted",
              )}
            >
              {message}
            </p>
          )}
          {status !== "solving" && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={next} disabled={pending}>
                {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {index + 1 >= total ? "Back to first puzzle" : "Next puzzle"}
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="secondary" onClick={() => resetPuzzle()}>
                <RotateCcw className="h-3.5 w-3.5" /> Try again
              </Button>
              <Link
                href={`/games/${puzzle.gameId}`}
                className="inline-flex items-center gap-1 text-[10.5px] text-muted hover:text-cream"
              >
                Open source game <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          )}
        </div>

        <p className="mt-2 text-[9.5px] leading-relaxed text-muted/80">
          Every position was generated from your own game and verified by legal move generation: a
          checkmating move existed, and a different move was played. This is not a general puzzle
          rating and no difficulty is inferred beyond that fact.
        </p>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-semibold text-cream">Puzzle set</p>
            <span className="text-[10px] text-muted">{total} positions</span>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between text-[10px] text-muted">
              <span>Solved at least once</span>
              <span className="tabular-nums text-cream">
                {solvedIds.size}/{total}
              </span>
            </div>
            <ProgressBar value={total > 0 ? (solvedIds.size / total) * 100 : 0} className="mt-1.5" />
          </div>
          <div className="mt-3 max-h-[300px] space-y-1 overflow-y-auto">
            {puzzles.map((item, itemIndex) => {
              const solved = solvedIds.has(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => resetPuzzle(itemIndex)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition",
                    itemIndex === index
                      ? "border-gold/40 bg-gold/[0.06]"
                      : "border-line/60 bg-[#0C0E11] hover:border-line",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[9px] font-semibold",
                      solved
                        ? "border-positive/30 bg-positive/10 text-positive"
                        : "border-line text-muted",
                    )}
                  >
                    {solved ? <Check className="h-3 w-3" /> : itemIndex + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[10.5px] font-medium text-cream">
                      vs {item.opponent ?? "Unknown"}
                    </span>
                    <span className="block text-[9px] text-muted/80">
                      move {Math.ceil(item.ply / 2)} · {item.attempts} attempt
                      {item.attempts === 1 ? "" : "s"}
                    </span>
                  </span>
                  <ChevronRight className="h-3 w-3 shrink-0 text-muted/40" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="text-[12px] font-semibold text-cream">Your accuracy</p>
          <p className="mt-1.5 text-[24px] font-semibold tabular-nums text-cream">
            {accuracy === null ? "—" : `${Math.round(accuracy)}%`}
          </p>
          <p className="text-[10px] text-muted">
            {puzzles.reduce((sum, item) => sum + item.attempts, 0)} recorded attempts on this set
          </p>
          <div className="mt-3 space-y-1 border-t border-line/60 pt-3 text-[10px] text-muted">
            <p className="flex items-center gap-1.5">
              <Lightbulb className="h-3 w-3 text-gold" /> A miss is recorded once per attempt.
            </p>
            <p className="flex items-center gap-1.5">
              <Crosshair className="h-3 w-3 text-gold" /> Showing the solution does not count as an
              attempt.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-line/70 bg-[#0C0E11] p-4">
          <p className="text-[10.5px] font-medium text-cream">Want more puzzles?</p>
          <p className="mt-1 text-[10px] leading-relaxed text-muted/70">
            Scan more games from the weaknesses page. Positions are deduplicated by game and move.
          </p>
          <Link
            href="/weaknesses"
            className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-gold hover:underline"
          >
            Scan more games <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
