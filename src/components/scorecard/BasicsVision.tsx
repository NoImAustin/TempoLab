"use client";

import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1] as const;

function randomSquare(): string {
  return `${FILES[Math.floor(Math.random() * 8)]}${1 + Math.floor(Math.random() * 8)}`;
}

/** Tap the named square as fast as you can. */
export function VisionTrainer() {
  // Deterministic initial square so server and first client render agree (H-01);
  // randomise only after mount.
  const [target, setTarget] = useState("e4");
  useEffect(() => {
    setTarget(randomSquare());
  }, []);
  const [hits, setHits] = useState(0);
  const [tries, setTries] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  const pick = (sq: string) => {
    setTries((t) => t + 1);
    setPicked(sq);
    if (sq === target) {
      setHits((h) => h + 1);
      setTimeout(() => {
        setTarget(randomSquare());
        setPicked(null);
      }, 350);
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="mx-auto w-full max-w-[680px]">
        <div className="grid aspect-square w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-xl border border-white/10">
          {RANKS.map((rank, ri) =>
            FILES.map((file, fi) => {
              const sq = `${file}${rank}`;
              const isLight = (fi + ri) % 2 === 0;
              const isPicked = picked === sq;
              const wasRight = isPicked && sq === target;
              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => pick(sq)}
                  aria-label={`Square ${sq}`}
                  className={cn(
                    "flex aspect-square items-center justify-center text-[10px] font-semibold transition",
                    isLight ? "bg-[#f0d9b5] text-[#6b563d]" : "bg-[#b58863] text-[#efe5d2]",
                    wasRight && "!bg-positive/70 !text-white",
                    isPicked && !wasRight && "!bg-negative/70 !text-white",
                  )}
                >
                  {isPicked ? "" : `${file}${rank}`}
                </button>
              );
            }),
          )}
        </div>
      </div>
      <div className="rounded-xl border border-line/80 bg-surface p-4">
        <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Find this square</p>
        <p className="mt-1 font-display text-5xl font-semibold uppercase text-gold">{target}</p>
        <p className="mt-3 text-[11.5px] text-muted">
          {hits} found in {tries} taps. First the file letter, then the rank number — files run a→h left to right,
          ranks run 1→8 bottom to top from White's side.
        </p>
        <Button className="mt-3" size="sm" variant="secondary" onClick={() => { setTarget(randomSquare()); setPicked(null); }}>
          New square
        </Button>
      </div>
    </div>
  );
}

const BASICS: Array<{ piece: string; name: string; fen: string; blurb: string }> = [
  { piece: "pawn", name: "Pawn", fen: "4k3/8/8/8/3P4/8/8/4K3 w - - 0 1", blurb: "Pawns move forward one square (two from the start), capture diagonally, and promote on the last rank." },
  { piece: "knight", name: "Knight", fen: "4k3/8/8/8/3N4/8/8/4K3 w - - 0 1", blurb: "Knights jump in an L: two squares one way, one square sideways. Nothing blocks them." },
  { piece: "bishop", name: "Bishop", fen: "4k3/8/8/8/3B4/8/8/4K3 w - - 0 1", blurb: "Bishops slide diagonally any distance. A bishop never changes colour of square." },
  { piece: "rook", name: "Rook", fen: "4k3/8/8/8/3R4/8/8/4K3 w - - 0 1", blurb: "Rooks slide straight — along ranks and files — any distance until blocked." },
  { piece: "queen", name: "Queen", fen: "4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1", blurb: "The queen combines rook and bishop: straight or diagonal, any distance." },
  { piece: "king", name: "King", fen: "4k3/8/8/8/3K4/8/8/8 w - - 0 1", blurb: "The king moves one square in any direction. Checkmate means the king has no safe square." },
];

/** Collect the dots: make any legal move with the selected piece. */
export function BasicsTrainer() {
  const [idx, setIdx] = useState(1); // knight first, per the original flow
  const [found, setFound] = useState<Set<number>>(new Set());
  const current = BASICS[idx];

  const fen = useMemo(() => current.fen, [current]);
  const legalCount = useMemo(() => {
    try {
      return new Chess(fen).moves({ verbose: true }).filter((m) => m.from === "d4").length;
    } catch {
      return 0;
    }
  }, [fen]);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="mx-auto w-full max-w-[680px]">
        <Chessboard
          key={current.piece}
          fen={fen}
          orientation="white"
          interactive
          onMove={() => setFound((s) => new Set(s).add(idx))}
          ariaLabel={`${current.name} movement board`}
        />
        <p className="mt-2 text-center text-[11px] text-muted">
          Click the {current.name.toLowerCase()} on d4, then click a highlighted square — {legalCount} legal targets.
        </p>
      </div>
      <div className="space-y-3">
        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex flex-wrap gap-1.5">
            {BASICS.map((b, i) => (
              <button
                key={b.piece}
                type="button"
                onClick={() => setIdx(i)}
                className={cn(
                  "rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition",
                  i === idx
                    ? "border-gold/40 bg-gold/10 text-gold-bright"
                    : "border-line/60 bg-[#0C0E11] text-cream/70 hover:text-cream",
                )}
              >
                {b.name} {found.has(i) ? "✓" : ""}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-muted">{current.blurb}</p>
          <p className="mt-2 text-[10.5px] text-muted/70">
            Pieces moved this session: {found.size} of {BASICS.length}.
          </p>
        </div>
      </div>
    </div>
  );
}
