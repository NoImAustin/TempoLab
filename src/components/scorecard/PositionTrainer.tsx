"use client";

import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard, type BoardMove } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function sentenceCase(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export type TrainerPosition = {
  name: string;
  idea?: string;
  fen: string;
  ok: string[];
  why: string;
};

export function PositionTrainer({
  positions,
  prompt,
}: {
  positions: TrainerPosition[];
  prompt: string;
}) {
  const [index, setIndex] = useState(0);
  const [fen, setFen] = useState(positions[0]?.fen ?? "");
  const [status, setStatus] = useState<"solving" | "correct" | "incorrect">("solving");
  const [message, setMessage] = useState<string | null>(null);
  const [solved, setSolved] = useState<Set<number>>(new Set());

  const pos = positions[index];
  const orientation = useMemo(() => {
    try {
      return new Chess(pos?.fen ?? "").turn() === "b" ? "black" : "white";
    } catch {
      return "white";
    }
  }, [pos]);

  if (!pos) return null;

  const reset = (i: number) => {
    setIndex(i);
    setFen(positions[i].fen);
    setStatus("solving");
    setMessage(null);
  };

  const handleMove = (move: BoardMove) => {
    if (status !== "solving") return;
    try {
      const chess = new Chess(pos.fen);
      const played = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
      if (!played) return;
      setFen(chess.fen());
      if (pos.ok.includes(played.san)) {
        setStatus("correct");
        setSolved((s) => new Set(s).add(index));
        setMessage(sentenceCase(pos.why));
      } else {
        setStatus("incorrect");
        setMessage(`${played.san} isn't it. ${sentenceCase(pos.why)}`);
      }
    } catch {
      setMessage("That move isn't legal here.");
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="mx-auto w-full max-w-[680px]">
        <Chessboard
          fen={fen}
          orientation={orientation as "white" | "black"}
          interactive={status === "solving"}
          onMove={handleMove}
          ariaLabel={`${pos.name} trainer board`}
        />
        <div className="mt-3 rounded-lg border border-line/70 bg-surface px-4 py-3">
          <p className="text-[12px] font-medium text-cream">{prompt}</p>
          {message && (
            <p className={status === "correct" ? "mt-1 text-[11.5px] text-positive" : "mt-1 text-[11.5px] text-negative"}>
              {message}
            </p>
          )}
          {status !== "solving" && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => reset((index + 1) % positions.length)}>
                Next position
              </Button>
              <Button size="sm" variant="secondary" onClick={() => reset(index)}>
                Try again
              </Button>
            </div>
          )}
        </div>
      </div>
      <div className="space-y-4">
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold text-cream">{pos.name}</p>
            <Badge variant="gold">
              {index + 1} / {positions.length}
            </Badge>
          </div>
          {pos.idea && <p className="mt-2 text-[11.5px] leading-relaxed text-muted">{sentenceCase(pos.idea)}</p>}
          <p className="mt-3 text-[10.5px] text-muted/70">
            Solved this session: {solved.size} of {positions.length}. Session only — nothing here is written to your profile.
          </p>
        </div>
        <div className="max-h-[320px] space-y-1 overflow-y-auto rounded-xl border border-line/80 bg-surface p-2">
          {positions.map((p, i) => (
            <button
              key={p.name}
              type="button"
              onClick={() => reset(i)}
              className={
                i === index
                  ? "flex w-full items-center justify-between rounded-lg border border-gold/40 bg-gold/[0.06] px-3 py-2 text-left text-[11.5px] text-cream"
                  : "flex w-full items-center justify-between rounded-lg border border-transparent px-3 py-2 text-left text-[11.5px] text-muted transition hover:bg-white/[0.04]"
              }
            >
              <span>{p.name}</span>
              {solved.has(i) && <span className="text-positive">solved</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
