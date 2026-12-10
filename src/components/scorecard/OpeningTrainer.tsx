"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ArrowRight, RotateCcw, CheckCircle, XCircle, BookOpen, Zap, Target, ArrowLeft } from "lucide-react";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1] as const;

export interface OpeningLine {
  id: string;
  name: string;
  moves: string[];
  openingName: string;
  eco: string | null;
  color: "white" | "black";
}

export const POPULAR_OPENINGS: OpeningLine[] = [
  {
    id: "london-white",
    name: "London System",
    openingName: "London System",
    eco: "D02",
    color: "white",
    moves: ["d4", "d5", "Bf4", "Nf6", "e3", "e6", "Nf3", "c5", "c3", "Nc6", "Nbd2", "Bd6"],
  },
  {
    id: "caro-kann-black",
    name: "Caro-Kann Defence",
    openingName: "Caro-Kann Defence",
    eco: "B10",
    color: "black",
    moves: ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5"],
  },
  {
    id: "french-black",
    name: "French Defence",
    openingName: "French Defence",
    eco: "C00",
    color: "black",
    moves: ["e4", "e6", "d4", "d5", "Nc3", "Nf6"],
  },
  {
    id: "italian-white",
    name: "Italian Game",
    openingName: "Italian Game",
    eco: "C50",
    color: "white",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3"],
  },
  {
    id: "queens-gambit-white",
    name: "Queen's Gambit",
    openingName: "Queen's Gambit",
    eco: "D06",
    color: "white",
    moves: ["d4", "d5", "c4", "dxc4", "e3", "e6", "Bxc4", "c5", "O-O"],
  },
  {
    id: "ruy-lopez-white",
    name: "Ruy Lopez",
    openingName: "Ruy Lopez",
    eco: "C60",
    color: "white",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "O-O"],
  },
];

type Stage = "learn" | "review" | "play" | "complete";
type Phase = "show" | "test" | "explain";

export function OpeningTrainer({ opening }: { opening: OpeningLine }) {
  const [stage, setStage] = useState<Stage>("learn");
  const [phase, setPhase] = useState<Phase>("show");
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [userMoves, setUserMoves] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [showExplanation, setShowExplanation] = useState(false);
  const [lastResult, setLastResult] = useState<{ correct: boolean; explanation: string } | null>(null);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [playMoves, setPlayMoves] = useState<string[]>([]);

  const fen = useMemo(() => {
    const chess = new Chess();
    const movesToApply = stage === "play" ? playMoves : userMoves;
    for (const move of movesToApply) {
      try {
        chess.move(move);
      } catch { }
    }
    return chess.fen();
  }, [stage, userMoves, playMoves]);

  const orientation = useMemo(() => {
    try {
      const chess = new Chess(fen);
      return chess.turn() === "b" ? "black" : "white";
    } catch {
      return "white";
    }
  }, [fen]);

  const totalMoves = opening.moves.length;
  const progress = totalMoves > 0 ? Math.round(((currentMoveIndex + (stage === "review" ? reviewIndex : 0)) / totalMoves) * 100) : 0;

  const handleMove = useCallback((move: { from: string; to: string; promotion?: string }) => {
    if (stage !== "learn" || phase !== "test") return;
    
    try {
      const chess = new Chess(fen);
      const chessMove = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
      if (!chessMove) return;

      const expectedMove = opening.moves[currentMoveIndex];
      const isCorrect = chessMove.san === expectedMove;

      setLastResult({
        correct: isCorrect,
        explanation: isCorrect 
          ? `Correct! ${chessMove.san} is the main line move.`
          : `The main line continues with ${expectedMove}. ${getMoveExplanation(chessMove.san, expectedMove)}`,
      });

      if (isCorrect) {
        setUserMoves((prev) => [...prev, chessMove.san]);
        setCurrentMoveIndex((i) => i + 1);
        setScore((s) => s + 1);
        
        if (currentMoveIndex + 1 >= opening.moves.length) {
          setStage("review");
          setPhase("show");
        } else {
          setPhase("explain");
        }
      } else {
        setPhase("explain");
      }
    } catch { }
  }, [fen, currentMoveIndex, opening.moves]);

  const handleReviewClick = useCallback((move: string) => {
    if (phase !== "test") return;
    
    const expectedMove = opening.moves[reviewIndex];
    const isCorrect = move === expectedMove;
    
    setLastResult({
      correct: isCorrect,
      explanation: isCorrect 
        ? `Correct! ${move} is the right move.`
        : `The move was ${expectedMove}. ${getMoveExplanation(move, expectedMove)}`,
    });

    if (isCorrect) {
      setReviewIndex((i) => i + 1);
      setScore((s) => s + 1);
      if (reviewIndex + 1 >= opening.moves.length) {
        setStage("play");
        setPhase("show");
      } else {
        setPhase("explain");
      }
    } else {
      setPhase("explain");
    }
  }, [opening.moves, reviewIndex]);

  const handlePlayMove = useCallback((move: { from: string; to: string; promotion?: string }) => {
    if (stage !== "play") return;
    
    try {
      const chess = new Chess(fen);
      const chessMove = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
      if (!chessMove) return;

      // For play stage, we just record the move and let the engine respond
      setPlayMoves((prev) => [...prev, chessMove.san]);
      
      // Engine makes a response move (simplified - just pick a legal move)
      const response = chess.moves({ verbose: true })[0];
      if (response) {
        chess.move(response);
        setPlayMoves((prev) => [...prev, response.san]);
      }
    } catch { }
  }, [fen]);

  const nextStep = useCallback(() => {
    if (phase === "explain") {
      if (stage === "learn") {
        setPhase("test");
        setShowExplanation(false);
      } else if (stage === "review") {
        setPhase("test");
        setShowExplanation(false);
      }
    }
  }, []);

  const nextStage = useCallback(() => {
    if (stage === "learn") {
      setStage("review");
      setPhase("show");
      setReviewIndex(0);
    } else if (stage === "review") {
      setStage("play");
      setPhase("show");
    } else if (stage === "play") {
      setStage("complete");
    }
  }, []);

  const restart = useCallback(() => {
    setStage("learn");
    setPhase("show");
    setCurrentMoveIndex(0);
    setUserMoves([]);
    setScore(0);
    setReviewIndex(0);
    setPlayMoves([]);
    setLastResult(null);
  }, []);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="mx-auto w-full max-w-[680px]">
        <div className="relative">
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="mx-auto w-full max-w-[680px]">
              <div className="relative">
                <Chessboard
                  key={opening.id + stage}
                  fen={fen}
                  orientation={orientation as "white" | "black"}
                  interactive={phase === "test" && (stage === "learn" || stage === "review") || stage === "play"}
                  onMove={stage === "learn" ? handleMove : stage === "review" ? undefined : handlePlayMove}
                  onSquareClick={stage === "review" && phase === "test" ? undefined : undefined}
                  ariaLabel={`Opening trainer - ${opening.name}`}
                  coordinates={true}
                />
                {phase === "explain" && lastResult && (
                  <div className={cn(
                    "absolute top-4 left-1/2 -translate-x-1/2 px-4 py-3 rounded-lg text-sm font-medium transition-all max-w-[90%] z-20",
                    lastResult.correct
                      ? "bg-positive/95 text-white shadow-[0_0_20px_rgba(56,189,104,0.4)]"
                      : "bg-negative/95 text-white shadow-[0_0_20px_rgba(210,124,124,0.4)]",
                  )}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      {lastResult.correct ? (
                        <CheckCircle className="h-4 w-4 text-gold" />
                      ) : (
                        <XCircle className="h-4 w-4 text-gold" />
                      )}
                      <span className="font-semibold">
                        {lastResult.correct ? "Correct!" : "Not quite"}
                      </span>
                    </div>
                    <p className="text-[12px] leading-relaxed">{lastResult.explanation}</p>
                  </div>
                )}
              </div>
              <p className="mt-2 text-center text-[11px] text-muted">
                {stage === "learn" ? `Learn move ${currentMoveIndex + 1} of ${totalMoves}` : 
                 stage === "review" ? `Review move ${reviewIndex + 1} of ${totalMoves}` :
                 stage === "play" ? "Play the position" : "Complete!"}
              </p>
            </div>

            <div className="h-full space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold text-cream">{opening.name}</p>
                <div className="flex items-center gap-2">
                  <Badge variant="gold">{opening.eco}</Badge>
                  <Badge variant="outline">{opening.color === "white" ? "White" : "Black"} repertoire</Badge>
                </div>
              </div>

              <div className="h-2 bg-raised rounded-full overflow-hidden mb-3">
                <div className="h-full bg-gold transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>

              {stage === "learn" && (
                <div className="rounded-xl border border-line/80 bg-surface p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[12px] font-semibold text-cream">Stage 1: Learn</p>
                    <Badge variant="gold">Move {currentMoveIndex + 1} of {totalMoves}</Badge>
                  </div>

                  <p className="text-[12px] text-muted mb-3">
                    {phase === "show" 
                      ? `Study the position. The next move is <strong>${opening.moves[currentMoveIndex]}</strong>. Click the piece and make the move.`
                      : phase === "explain"
                      ? "Review the explanation, then continue."
                      : "Make the move on the board."}
                  </p>

                  {phase === "explain" && lastResult && (
                    <div className={cn(
                      "mt-3 rounded-lg border p-3",
                      lastResult.correct
                        ? "border-positive/30 bg-positive/[0.05]"
                        : "border-negative/30 bg-negative/[0.05]",
                    )}>
                      <div className="flex items-center gap-2 mb-2">
                        {lastResult.correct ? (
                          <CheckCircle className="h-4 w-4 text-positive" />
                        ) : (
                          <XCircle className="h-4 w-4 text-negative" />
                        )}
                        <span className="font-semibold">
                          {lastResult.correct ? "Correct!" : "Not quite"}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-cream/90">{lastResult.explanation}</p>
                    </div>
                  )}

                  <div className="mt-4 flex gap-2">
                    {phase === "show" && (
                      <Button className="flex-1" size="sm" onClick={() => setPhase("test")}>
                        Test Me
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {phase === "explain" && (
                      <Button className="flex-1" size="sm" onClick={() => { setPhase("test"); setShowExplanation(false); }}>
                        Next Move
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {phase === "test" && (
                      <Button className="flex-1" size="sm" variant="secondary" disabled>
                        Make your move...
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {stage === "review" && (
                <div className="rounded-xl border border-line/80 bg-surface p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[12px] font-semibold text-cream">Stage 2: Review</p>
                    <Badge variant="gold">Move {reviewIndex + 1} of {totalMoves}</Badge>
                  </div>

                  <p className="text-[12px] text-muted mb-3">
                    {phase === "show" 
                      ? `Review the move. Click the correct move from the options.`
                      : phase === "explain"
                      ? "Review the explanation, then continue."
                      : "Choose the correct move."}
                  </p>

                  {phase === "test" && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {(() => {
                        try {
                          const chess = new Chess(fen);
                          const legal = chess.moves({ verbose: false });
                          const correct = opening.moves[reviewIndex];
                          const wrongs = legal.filter((m) => m !== correct).slice(0, 3);
                          const options = [correct, ...wrongs].sort(() => Math.random() - 0.5);
                          return options.map((opt) => (
                            <Button
                              key={opt}
                              variant="outline"
                              size="sm"
                              className="h-auto py-3"
                              onClick={() => handleReviewClick(opt)}
                            >
                              {opt}
                            </Button>
                          ));
                        } catch { return []; }
                      })()}
                    </div>
                  )}

                  {phase === "explain" && lastResult && (
                    <div className={cn(
                      "mt-3 rounded-lg border p-3",
                      lastResult.correct
                        ? "border-positive/30 bg-positive/[0.05]"
                        : "border-negative/30 bg-negative/[0.05]",
                    )}>
                      <div className="flex items-center gap-2 mb-2">
                        {lastResult.correct ? (
                          <CheckCircle className="h-4 w-4 text-positive" />
                        ) : (
                          <XCircle className="h-4 w-4 text-negative" />
                        )}
                        <span className="font-semibold">
                          {lastResult.correct ? "Correct!" : "Not quite"}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-cream/90">{lastResult.explanation}</p>
                    </div>
                  )}

                  <div className="mt-4 flex gap-2">
                    {phase === "show" && (
                      <Button className="flex-1" size="sm" onClick={() => setPhase("test")}>
                        Start Review
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {phase === "explain" && reviewIndex + 1 < totalMoves && (
                      <Button className="flex-1" size="sm" onClick={() => { setReviewIndex((i) => i + 1); setPhase("test"); }}>
                        Next Move
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {phase === "explain" && reviewIndex + 1 >= totalMoves && (
                      <Button className="flex-1" size="sm" onClick={() => setStage("play")}>
                        Continue to Practice
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {phase === "test" && (
                      <Button className="flex-1" size="sm" variant="secondary" disabled>
                        Choose a move...
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {stage === "play" && (
                <div className="rounded-xl border border-line/80 bg-surface p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[12px] font-semibold text-cream">Stage 3: What Would You Play?</p>
                    <Badge variant="gold">Free play</Badge>
                  </div>

                  <p className="text-[12px] text-muted mb-3">
                    Play the position freely. The engine will respond. Try to follow the main line!
                  </p>

                  <div className="mt-4 flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => { setPlayMoves([]); }}>
                      <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                      Restart
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setStage("complete")}>
                      Finish
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}

              {stage === "complete" && (
                <div className="rounded-xl border border-gold/30 bg-gold/[0.03] p-4 text-center">
                  <CheckCircle className="h-12 w-12 mx-auto text-gold mb-2" />
                  <p className="font-display text-xl font-semibold text-cream">Opening Mastered!</p>
                  <p className="mt-1 text-muted">You've completed all three stages for {opening.name}.</p>
                  <p className="mt-2 text-[11px] text-muted">Score: {score} / {totalMoves * 2}</p>
                  <div className="mt-4 flex gap-2 justify-center">
                    <Button size="sm" variant="secondary" onClick={restart}>
                      <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                      Repeat
                    </Button>
                    <Button size="sm" onClick={() => setStage("learn")}>
                      New Opening
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function getMoveExplanation(played: string, expected: string): string {
  if (played[0] === expected[0]) {
    return "Same piece, different square.";
  }
  return `You played ${played} (${pieceName(played)}), but the main line is ${expected} (${pieceName(expected)}).`;
}

function pieceName(san: string): string {
  const piece = san.charAt(0);
  if (piece === "N") return "Knight";
  if (piece === "B") return "Bishop";
  if (piece === "R") return "Rook";
  if (piece === "Q") return "Queen";
  if (piece === "K") return "King";
  return "Pawn";
}