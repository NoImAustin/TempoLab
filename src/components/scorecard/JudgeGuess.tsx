"use client";

import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { analyzeFen } from "@/lib/scorecard/engine-client";
import { LESSONS } from "@/lib/scorecard/lessons";
import { BOOK } from "@/lib/scorecard/openings";

const JUDGE_FENS = [
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  ...LESSONS.map((l) => l.fen),
];

type Verdict = "white" | "equal" | "black";

function verdictOf(score: number): Verdict {
  if (score > 60) return "white";
  if (score < -60) return "black";
  return "equal";
}

export function JudgeTrainer() {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Verdict | null>(null);
  const [scoreText, setScoreText] = useState<string | null>(null);
  const [truthLabel, setTruthLabel] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [tried, setTried] = useState(0);

  const fen = JUDGE_FENS[index % JUDGE_FENS.length];
  const orientation = useMemo(() => {
    try {
      return new Chess(fen).turn() === "b" ? "black" : "white";
    } catch {
      return "white";
    }
  }, [fen]);

  const judge = (v: Verdict) => {
    if (picked) return;
    const a = analyzeFen(fen, { lines: 1, maxDepth: 20, budgetMs: 500 });
    const best = a.lines[0];
    const truth = best ? verdictOf(best.score) : "equal";
    setPicked(v);
    setScoreText(best?.scoreText ?? "—");
    setTruthLabel(truth);
    setTried((t) => t + 1);
    if (v === truth) setCorrect((c) => c + 1);
  };

  const next = () => {
    setIndex((i) => i + 1);
    setPicked(null);
    setScoreText(null);
    setTruthLabel(null);
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="mx-auto w-full max-w-[680px]">
        <Chessboard fen={fen} orientation={orientation as "white" | "black"} ariaLabel="Judge the position" />
      </div>
      <div className="rounded-xl border border-line/80 bg-surface p-4">
        <p className="text-[12px] font-semibold text-cream">Who stands better?</p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          Call it first, then the engine verdict is revealed from its own search — the same judgement the original
          Scorecard mode uses.
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {(
            [
              ["white", "White better"],
              ["equal", "Equal"],
              ["black", "Black better"],
            ] as Array<[Verdict, string]>
          ).map(([v, label]) => (
            <Button key={v} variant={picked === v ? "primary" : "secondary"} size="sm" onClick={() => judge(v)} disabled={!!picked}>
              {label}
            </Button>
          ))}
        </div>
        {picked && scoreText && (
          <div className="mt-3 rounded-lg border border-line/60 bg-[#0C0E11] px-3 py-2">
            <p className="text-[11.5px] text-cream">
              Engine: <span className="font-semibold text-gold">{scoreText}</span>
              {truthLabel && (
                <span className="text-muted">
                  {" "}
                  — within ±0.60 pawns counts as Equal, so the graded answer here is{" "}
                  <span className="font-medium text-cream">
                    {truthLabel === "white" ? "White better" : truthLabel === "black" ? "Black better" : "Equal"}
                  </span>
                  .
                </span>
              )}
            </p>
            <p className="mt-0.5 text-[10.5px] text-muted">
              {tried > 0 ? `${correct} of ${tried} correct this session.` : ""}
            </p>
            <Button className="mt-2" size="sm" onClick={next}>
              Next position
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function GuessTrainer() {
  const [bookIdx, setBookIdx] = useState(0);
  const [ply, setPly] = useState(0);
  const [fen, setFen] = useState("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
  const [message, setMessage] = useState<string | null>(null);
  const [hits, setHits] = useState(0);
  const [done, setDone] = useState(false);

  const book = BOOK[bookIdx % BOOK.length] as unknown as [string, string];
  const line = useMemo(() => book[1].split(/\s+/).filter(Boolean), [book]);

  const reset = (i: number) => {
    setBookIdx(i);
    setPly(0);
    setFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    setMessage(null);
    setDone(false);
  };

  const handleMove = (move: { from: string; to: string; promotion?: string }) => {
    if (done) return;
    try {
      const chess = new Chess(fen);
      const played = chess.move({ from: move.from as never, to: move.to as never, promotion: move.promotion as never });
      if (!played) return;
      const expected = line[ply];
      if (played.san === expected) {
        setFen(chess.fen());
        setHits((h) => h + 1);
        setMessage(`Correct — ${played.san}.`);
        if (ply + 1 >= line.length) setDone(true);
        else setPly(ply + 1);
      } else {
        setMessage(`Not the played move — the game went ${expected}. Try again.`);
      }
    } catch {
      setMessage("That move isn't legal here.");
    }
  };

  const orientation = (() => {
    try {
      return new Chess(fen).turn() === "b" ? "black" : "white";
    } catch {
      return "white";
    }
  })();

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="mx-auto w-full max-w-[680px]">
        <Chessboard
          fen={fen}
          orientation={orientation as "white" | "black"}
          interactive={!done}
          onMove={handleMove}
          ariaLabel="Guess the master's move"
        />
        <p className="mt-2 text-center text-[11px] text-muted">
          Move {ply + 1} of {line.length} · {hits} guessed correctly this session
        </p>
      </div>
      <div className="rounded-xl border border-line/80 bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-semibold text-cream">{book[0]}</p>
          <Badge variant="outline">
            ply {ply + 1}/{line.length}
          </Badge>
        </div>
        <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
          Play every move of this recorded line, both sides. TempoLab checks your move against the actual game order —
          no engine opinion involved.
        </p>
        {message && <p className="mt-2 text-[11.5px] text-cream/85">{message}</p>}
        {done && <p className="mt-2 text-[11.5px] font-medium text-positive">Line complete.</p>}
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => reset(bookIdx)}>
            Restart line
          </Button>
          <Button size="sm" onClick={() => reset(bookIdx + 1)}>
            Next opening
          </Button>
        </div>
        <p className="mt-3 text-[10.5px] text-muted/70">
          Opening: {book[0]} · {line.length} plies · source lines from the Scorecard openings book.
        </p>
      </div>
    </div>
  );
}
