"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BOOK } from "@/lib/scorecard/openings";
import { cn } from "@/lib/utils";
import { Brain, Eye, EyeOff, Target, Trophy, Zap, RotateCcw, Clock, CheckCircle, XCircle, ArrowRight, Shield, Zap as ZapIcon } from "lucide-react";
import { saveBlindScore, getBlindHighScores, type BlindMode } from "@/server/actions/blind-actions";

type BlindModeType = "sequence" | "position";

interface BlindSequencePosition {
  fen: string;
  moves: string[];
  color: "w" | "b";
  description: string;
}

const SEQUENCE_POSITIONS: BlindSequencePosition[] = [
  {
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5"],
    color: "w",
    description: "Ruy Lopez opening - 5 moves each side",
  },
  {
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4"],
    color: "w",
    description: "Sicilian Defense - 7 moves",
  },
  {
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    moves: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3"],
    color: "w",
    description: "Queen's Gambit Declined - 9 moves",
  },
  {
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    moves: ["e4", "e6", "d4", "d5", "Nc3", "Nf6", "Bg5", "Be7", "e5", "Nfd7"],
    color: "w",
    description: "French Defense - 10 moves",
  },
  {
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    moves: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "d6"],
    color: "w",
    description: "Sicilian Najdorf - 10 moves",
  },
];

const POSITION_MEMORY_POSITIONS = [
  {
    fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
    description: "After 1. e4 - White's king pawn opening",
    changes: [
      { from: "e2", to: "e4", piece: "P" },
    ],
  },
  {
    fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",
    description: "After 1. e4 e5 - Open game",
    changes: [
      { from: "e7", to: "e5", piece: "p" },
    ],
  },
  {
    fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2",
    description: "After 1. e4 e5 2. Nf3 - King's Knight",
    changes: [
      { from: "g1", to: "f3", piece: "N" },
    ],
  },
  {
    fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3",
    description: "After 1. e4 e5 2. Nf3 Nc6 3. Bb5 - Ruy Lopez",
    changes: [
      { from: "f1", to: "b5", piece: "B" },
    ],
  },
  {
    fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1",
    description: "Starting position - White to play",
    changes: [
      { from: "e2", to: "e4", piece: "P" },
    ],
  },
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateModifiedFen(originalFen: string, change: { from: string; to: string; piece: string }): string {
  const chess = new Chess(originalFen);
  const piece = chess.get(change.from as any);
  if (!piece) return originalFen;
  chess.remove(change.from as any);
  chess.put({ type: piece.type, color: piece.color }, change.to as any);
  return chess.fen();
}

function getRandomPositionChange(fen: string): { from: string; to: string; piece: string } | null {
  const chess = new Chess(fen);
  const board = chess.board();
  const pieces: Array<{ square: string; piece: any }> = [];
  
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const p = board[row][col];
      if (p) {
        const file = String.fromCharCode(97 + col);
        const rank = 8 - row;
        pieces.push({ square: `${file}${rank}`, piece: p });
      }
    }
  }
  
  if (pieces.length === 0) return null;
  
  const piece = pieces[Math.floor(Math.random() * pieces.length)];
  const moves = chess.moves({ square: piece.square as any, verbose: true });
  if (moves.length === 0) return null;
  
  const move = moves[Math.floor(Math.random() * moves.length)];
  return {
    from: piece.square,
    to: move.to,
    piece: (piece as any).type.toUpperCase(),
  };
}

export function BlindTrainer() {
  const [mode, setMode] = useState<BlindModeType>("sequence");
  const [phase, setPhase] = useState<"intro" | "memorize" | "recall" | "result">("intro");
  const [sequenceIdx, setSequenceIdx] = useState(0);
  const [positionIdx, setPositionIdx] = useState(0);
  const [memorizeTime, setMemorizeTime] = useState(10);
  const [recallStep, setRecallStep] = useState(0);
  const [userMoves, setUserMoves] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [highScores, setHighScores] = useState<Record<BlindModeType, number>>({
    sequence: 0,
    position: 0,
  });
  const [showModeSelect, setShowModeSelect] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [timer, setTimer] = useState(memorizeTime);

  const timerRef = useRef<number | null>(null);
  const phaseRef = useRef(phase);
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  const currentSequence = SEQUENCE_POSITIONS[sequenceIdx % SEQUENCE_POSITIONS.length];
  const currentPosition = POSITION_MEMORY_POSITIONS[positionIdx % POSITION_MEMORY_POSITIONS.length];

  const loadHighScores = useCallback(async () => {
    try {
      const scores = await getBlindHighScores();
      setHighScores((prev) => {
        const next = { ...prev };
        for (const [key, value] of Object.entries(scores)) {
          if (value > next[key as BlindModeType]) next[key as BlindModeType] = value;
        }
        return next;
      });
    } catch { }
  }, []);

  useEffect(() => {
    loadHighScores();
  }, [loadHighScores]);

  const startTimer = useCallback(() => {
    setTimer(memorizeTime);
    timerRef.current = window.setInterval(() => {
      setTimer((prevTime: number) => {
        if (prevTime <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setPhase("recall");
          setRecallStep(0);
          setUserMoves([]);
          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);
  }, [memorizeTime]);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (phase === "memorize") {
      startTimer();
    } else {
      stopTimer();
    }
    return stopTimer;
  }, [phase, startTimer, stopTimer]);

  const startSequence = useCallback(() => {
    setPhase("memorize");
    setShowInstructions(false);
    setRecallStep(0);
    setUserMoves([]);
    setTimer(memorizeTime);
  }, []);

  const startPosition = useCallback(() => {
    setPhase("memorize");
    setShowInstructions(false);
    setRecallStep(0);
    setUserMoves([]);
    setTimer(memorizeTime);
  }, []);

  const handleSequenceMove = useCallback((move: string) => {
    if (phaseRef.current !== "recall") return;
    const expected = currentSequence.moves[recallStep];
    const isCorrect = move === expected;
    setUserMoves((prev) => [...prev, move]);
    if (isCorrect) {
      setScore((s) => s + 1);
    }
    setTimeout(() => {
      if (recallStep + 1 >= currentSequence.moves.length) {
        stopTimer();
        setPhase("result");
      } else {
        setRecallStep((s) => s + 1);
      }
    }, 500);
  }, [currentSequence, recallStep]);

  const handlePositionClick = useCallback((square: string) => {
    if (phaseRef.current !== "recall") return;
    const change = getRandomPositionChange(currentPosition.fen);
    if (!change) return;
    
    const expectedFrom = change.from;
    const expectedTo = change.to;
    const isCorrect = square === expectedFrom || square === expectedTo;
    
    setUserMoves((prev) => [...prev, square]);
    if (isCorrect) {
      setScore((s) => s + 1);
    }
    setTimeout(() => {
      stopTimer();
      setPhase("result");
    }, 500);
  }, [currentPosition]);

  const nextSequence = useCallback(() => {
    setSequenceIdx((i) => i + 1);
    setPhase("intro");
    setScore(0);
    setRecallStep(0);
    setUserMoves([]);
    stopTimer();
  }, [stopTimer]);

  const nextPosition = useCallback(() => {
    setPositionIdx((i) => i + 1);
    setPhase("intro");
    setScore(0);
    setRecallStep(0);
    setUserMoves([]);
    stopTimer();
  }, [stopTimer]);

  const currentHighScore = highScores[mode];

  if (showInstructions) {
    return (
      <div className="mx-auto max-w-[680px] space-y-6">
        <div className="rounded-2xl border border-gold/30 bg-gold/[0.05] p-8">
          <Brain className="h-16 w-16 mx-auto text-gold mb-4" />
          <h1 className="font-display text-3xl font-semibold text-cream">Board Memory Training</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-cream/80 max-w-[500px] mx-auto">
            Two modes to sharpen your board visualization. No engines, no guesswork — just pure memory.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Button
            className="h-40 flex flex-col items-center justify-center gap-3 text-left"
            size="lg"
            onClick={() => { setMode("sequence"); startSequence(); }}
          >
            <ZapIcon className="h-8 w-8 text-gold" />
            <span className="font-semibold text-lg">Move Sequence</span>
            <span className="text-sm text-muted">Memorize a move sequence, then replay it from memory</span>
          </Button>
          <Button
            className="h-40 flex flex-col items-center justify-center gap-3 text-left"
            size="lg"
            onClick={() => { setMode("position"); startPosition(); }}
          >
            <Eye className="h-8 w-8 text-gold" />
            <span className="font-semibold text-lg">Position Memory</span>
            <span className="text-sm text-muted">Study a position, then spot what changed</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="mx-auto w-full max-w-[680px]">
        <div className="relative">
          <Chessboard
            key={mode === "sequence" ? `seq-${sequenceIdx}` : `pos-${positionIdx}`}
            fen={mode === "sequence" ? currentSequence.fen : currentPosition.fen}
            orientation="white"
            interactive={phase === "recall"}
            onMove={mode === "sequence" ? (move) => {
              // Convert BoardMove to SAN
              try {
                const chess = new Chess(currentSequence.fen);
                const chessMove = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
                if (chessMove) handleSequenceMove(chessMove.san);
              } catch { }
            } : undefined}
            onSquareClick={mode === "position" ? (square: string) => handlePositionClick(square) : undefined}
            ariaLabel={mode === "sequence" ? "Sequence memory board" : "Position memory board"}
            coordinates={false}
          />
          {phase === "memorize" && mode === "sequence" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm">
              <div className="text-center p-6">
                <Brain className="h-12 w-12 mx-auto text-gold mb-2 animate-pulse" />
                <p className="text-xl font-semibold text-cream">Memorize the moves</p>
                <p className="text-muted mt-1">{currentSequence.moves.join(" ")}</p>
                <p className="text-muted mt-2">Time: <span className="font-mono font-bold text-gold">{timer}s</span></p>
              </div>
            </div>
          )}
          {phase === "memorize" && mode === "position" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm">
              <div className="text-center p-6">
                <Eye className="h-12 w-12 mx-auto text-gold mb-2 animate-pulse" />
                <p className="text-xl font-semibold text-cream">Memorize the position</p>
                <p className="text-muted mt-2">Time: <span className="font-mono font-bold text-gold">{timer}s</span></p>
              </div>
            </div>
          )}
          {phase === "recall" && mode === "position" && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-black/80 text-white text-sm z-20">
              Click the square that changed
            </div>
          )}
        </div>
        <p className="mt-2 text-center text-[11px] text-muted">
          {phase === "memorize" ? `Memorize... ${timer}s` : phase === "recall" ? "Your turn — recall from memory" : phase === "result" ? "Review your result" : "Ready to start?"}
        </p>
      </div>

      <div className="h-full space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-semibold text-cream">{mode === "sequence" ? "Move Sequence" : "Position Memory"}</p>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowModeSelect(true)}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {mode === "sequence" && (
          <>
            <div className="rounded-xl border border-line/80 bg-surface p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[12px] font-semibold text-cream">{currentSequence.description}</p>
                <Badge variant="gold">
                  {phase === "memorize" ? `Memorize (${timer}s)` : phase === "recall" ? `Recall ${recallStep + 1}/${currentSequence.moves.length}` : "Complete"}
                </Badge>
              </div>

              {phase === "memorize" && (
                <div className="rounded-lg border border-line/60 bg-[#0C0E11] px-3 py-2 font-mono text-[12px] leading-relaxed text-cream">
                  {currentSequence.moves.join(" ")}
                </div>
              )}

              {phase === "recall" && (
                <p className="mt-3 text-[12px] text-muted">
                  Move {recallStep + 1}: {recallStep % 2 === 0 ? "White" : "Black"} to play
                </p>
              )}

              {phase === "result" && (
                <div className="mt-3">
                  <p className="text-[12.5px] font-medium text-positive">
                    Sequence complete: {score} of {currentSequence.moves.length} moves correct.
                  </p>
                  {score > highScores.sequence && (
                    <p className="mt-1 text-[11px] text-gold">New personal best! 🎉</p>
                  )}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => { setSequenceIdx(sequenceIdx); startSequence(); }}>
                  Try Again
                </Button>
                <Button size="sm" onClick={nextSequence}>
                  Next Sequence
                </Button>
              </div>
            </div>
          </>
        )}

        {mode === "position" && (
          <>
            <div className="rounded-xl border border-line/80 bg-surface p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[12px] font-semibold text-cream">{currentPosition.description}</p>
                <Badge variant="gold">
                  {phase === "memorize" ? `Memorize (${timer}s)` : phase === "recall" ? "Find the change" : "Complete"}
                </Badge>
              </div>

              {phase === "recall" && (
                <p className="mt-3 text-[12px] text-muted">
                  Click the square where a piece moved or appeared/disappeared
                </p>
              )}

              {phase === "result" && (
                <div className="mt-3">
                  <p className="text-[12.5px] font-medium text-positive">
                    {score > 0 ? "Correct! You spotted the change." : "Missed it. The board changed."}
                  </p>
                  {score > highScores.position && (
                    <p className="mt-1 text-[11px] text-gold">New personal best! 🎉</p>
                  )}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => { setPositionIdx(positionIdx); startPosition(); }}>
                  Try Again
                </Button>
                <Button size="sm" onClick={nextPosition}>
                  Next Position
                </Button>
              </div>
            </div>
          </>
        )}

        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Personal Bests</p>
            <Trophy className="h-4 w-4 text-gold/70" />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Move Sequence</p>
              <p className="font-display text-xl font-bold text-gold">{highScores.sequence}</p>
              <p className="text-[9px] text-muted/60">moves recalled</p>
            </div>
            <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Position Memory</p>
              <p className="font-display text-xl font-bold text-gold">{highScores.position}</p>
              <p className="text-[9px] text-muted/60">changes spotted</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-line/80 bg-surface p-4 text-[11px] leading-relaxed text-muted">
          <p className="font-medium text-cream mb-2">How it works</p>
          <ul className="space-y-1.5 list-disc list-inside">
            <li><strong>Move Sequence:</strong> Study a real opening line, then replay each move from memory.</li>
            <li><strong>Position Memory:</strong> Study a position, then identify which piece moved when the board changes.</li>
            <li>Difficulty increases as you progress through sequences/positions.</li>
            <li>High scores are saved automatically.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}