"use client";

import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard, type BoardMove } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import { bestMoveSan } from "@/lib/scorecard/engine-client";
import { EngineAnalysisPanel } from "./EngineAnalysisPanel";

export function PlayVsEngine({
  initialFen,
  goal,
}: {
  initialFen: string;
  goal?: string;
}) {
  const startTurn = useMemo(() => {
    try {
      return new Chess(initialFen).turn();
    } catch {
      return "w";
    }
  }, [initialFen]);

  const [fen, setFen] = useState(initialFen);
  const [moves, setMoves] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);

  const orientation = startTurn === "b" ? "black" : "white";
  const turn = useMemo(() => {
    try {
      return new Chess(fen).turn();
    } catch {
      return startTurn;
    }
  }, [fen, startTurn]);
  const myTurn = turn === startTurn && !thinking;

  const reset = () => {
    setFen(initialFen);
    setMoves([]);
    setMessage(null);
    setThinking(false);
  };

  const handleMove = (move: BoardMove) => {
    if (!myTurn) return;
    try {
      const chess = new Chess(fen);
      const played = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
      if (!played) return;
      setMoves((m) => [...m, played.san]);
      setFen(chess.fen());
      setMessage(null);

      if (chess.isGameOver()) {
        setMessage(chess.isCheckmate() ? "Checkmate." : chess.isDraw() ? "Draw." : "Game over.");
        return;
      }
      setThinking(true);
      setTimeout(() => {
        try {
          const replySan = bestMoveSan(chess.fen());
          if (replySan) {
            const reply = chess.move(replySan);
            if (reply) {
              setMoves((m) => [...m, reply.san]);
              setFen(chess.fen());
            }
          }
          if (chess.isCheckmate()) setMessage("Checkmate.");
          else if (chess.isDraw()) setMessage("Draw.");
        } finally {
          setThinking(false);
        }
      }, 60);
    } catch {
      setMessage("That move isn't legal here.");
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="mx-auto w-full max-w-[680px]">
        <Chessboard
          fen={fen}
          orientation={orientation}
          interactive={myTurn}
          onMove={handleMove}
          ariaLabel="Play against the engine"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[11px] text-muted">
            {thinking ? "Engine is thinking…" : myTurn ? "Your move" : "Engine to move"}
            {goal ? ` · ${goal}` : ""}
          </span>
          <Button variant="ghost" size="sm" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </Button>
        </div>
        {message && <p className="mt-1 text-[11.5px] text-gold">{message}</p>}
        {moves.length > 0 && (
          <p className="mt-2 max-h-[90px] overflow-y-auto rounded-lg border border-line/70 bg-[#0C0E11] px-3 py-2 text-[11px] leading-relaxed text-cream/85">
            {moves.join(" ")}
          </p>
        )}
      </div>
      <EngineAnalysisPanel fen={fen} label="Analyse this position" />
    </div>
  );
}
