"use client";

import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BOOK } from "@/lib/scorecard/openings";
import { cn } from "@/lib/utils";

type QuizState = "show" | "quiz" | "done";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function BlindTrainer() {
  const [bookIdx, setBookIdx] = useState(0);
  const [stage, setStage] = useState<QuizState>("show");
  const [ply, setPly] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  const book = BOOK[bookIdx % BOOK.length] as unknown as [string, string];
  const line = useMemo(() => {
    const all = book[1].split(/\s+/).filter(Boolean);
    return all.slice(0, Math.min(all.length, 10));
  }, [book]);

  const options = useMemo(() => {
    if (stage !== "quiz") return [];
    const chess = new Chess();
    for (let i = 0; i < ply; i++) {
      try {
        chess.move(line[i]);
      } catch {
        break;
      }
    }
    const legal = chess.moves({ verbose: false });
    const correct = line[ply];
    const wrongs = shuffle(legal.filter((m) => m !== correct)).slice(0, 3);
    return shuffle([correct, ...wrongs]);
  }, [stage, ply, line]);

  const reset = (i: number) => {
    setBookIdx(i);
    setStage("show");
    setPly(0);
    setScore(0);
    setPicked(null);
  };

  const choose = (san: string) => {
    if (picked) return;
    setPicked(san);
    if (san === line[ply]) {
      setScore((s) => s + 1);
      setTimeout(() => {
        setPicked(null);
        if (ply + 1 >= line.length) setStage("done");
        else setPly(ply + 1);
      }, 700);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[620px] space-y-4">
      <div className="rounded-xl border border-line/80 bg-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-semibold text-cream">
            {book[0]} — blindfold recall
          </p>
          <Badge variant="gold">
            {stage === "show" ? "memorise" : stage === "quiz" ? `ply ${ply + 1}/${line.length}` : "complete"}
          </Badge>
        </div>

        {stage === "show" && (
          <>
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              Memorise this move order, then the board hides and you pick each move from options.
            </p>
            <p className="mt-3 rounded-lg border border-line/60 bg-[#0C0E11] px-3 py-2 font-mono text-[12px] leading-relaxed text-cream">
              {line.join(" ")}
            </p>
            <Button className="mt-3" onClick={() => setStage("quiz")}>
              Hide the moves — start recall
            </Button>
          </>
        )}

        {stage === "quiz" && (
          <>
            <p className="mt-3 text-[12px] text-muted">
              Move {ply + 1}: {ply % 2 === 0 ? "White" : "Black"} played…
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => choose(opt)}
                  className={cn(
                    "rounded-lg border px-3 py-2.5 text-[13px] font-medium transition",
                    picked === opt
                      ? opt === line[ply]
                        ? "border-positive/40 bg-positive/10 text-positive"
                        : "border-negative/40 bg-negative/10 text-negative"
                      : "border-line/60 bg-[#0C0E11] text-cream hover:border-gold/30",
                  )}
                >
                  {opt}
                </button>
              ))}
            </div>
            {picked && picked !== line[ply] && (
              <p className="mt-2 text-[11.5px] text-negative">
                That was {picked} — the move was {line[ply]}. Pick again.
              </p>
            )}
          </>
        )}

        {stage === "done" && (
          <p className="mt-3 text-[12.5px] font-medium text-positive">
            Line recalled: {score} of {line.length} moves correct.
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => reset(bookIdx)}>
            Memorise again
          </Button>
          <Button size="sm" onClick={() => reset(bookIdx + 1)}>
            Next opening
          </Button>
        </div>
      </div>
    </div>
  );
}
