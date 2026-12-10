"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { Chess, type Square } from "chess.js";
import { Brain, Target, Shield, Crown, RotateCcw, Trophy, Zap, Sparkles } from "lucide-react";
import { Chessboard } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getGuessPositions, saveGuessScore, getGuessHighScores, type GuessMode } from "@/server/actions/guess-actions";

type GuessPosition = {
  id: string;
  fen: string;
  bestMove: string;
  bestMoveSan: string;
  explanation: string;
  category: "tactical" | "positional" | "endgame" | "defensive";
  difficulty: "easy" | "medium" | "hard";
  sourceGame?: string;
};

const MODES: Array<{ id: GuessMode; label: string; icon: React.ComponentType<{ className?: string }>; description: string }> = [
  { id: "random", label: "Mixed", icon: Brain, description: "All position types mixed" },
  { id: "tactical", label: "Tactical", icon: Zap, description: "Find winning tactics" },
  { id: "defensive", label: "Defensive", icon: Shield, description: "Find the best defensive move" },
  { id: "endgame", label: "Endgame", icon: Crown, description: "Convert winning endgames" },
  { id: "daily", label: "Daily", icon: Sparkles, description: "One special position per day" },
];

const DIFFICULTY_COLORS: Record<"easy" | "medium" | "hard", string> = {
  easy: "text-positive border-positive/30 bg-positive/[0.05]",
  medium: "text-gold border-gold/30 bg-gold/[0.05]",
  hard: "text-negative border-negative/30 bg-negative/[0.05]",
};

export function GuessTrainer() {
  const [mode, setMode] = useState<GuessMode>("random");
  const [phase, setPhase] = useState<"idle" | "running" | "review" | "complete">("idle");
  // Use a ref to avoid TypeScript control flow narrowing issues
  const phaseRef = useRef(phase);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  const [positions, setPositions] = useState<GuessPosition[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [streak, setStreak] = useState(0);
  const [highScores, setHighScores] = useState<Record<GuessMode, number>>({
    random: 0,
    tactical: 0,
    defensive: 0,
    endgame: 0,
    daily: 0,
  });
  const [showModeSelect, setShowModeSelect] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [lastResult, setLastResult] = useState<{ correct: boolean; explanation: string; san: string } | null>(null);

  const currentPosition = positions[currentIndex];
  const isLast = currentIndex === positions.length - 1;
  const progress = positions.length > 0 ? Math.round(((currentIndex + 1) / positions.length) * 100) : 0;

  const loadPositions = useCallback(async () => {
    const loaded = await getGuessPositions(mode, mode === "daily" ? 1 : 10);
    setPositions(loaded);
    setCurrentIndex(0);
    setScore(0);
    setAttempts(0);
    setStreak(0);
    setLastResult(null);
    setShowExplanation(false);
  }, [mode]);

  const loadHighScores = useCallback(async () => {
    try {
      const scores = await getGuessHighScores();
      setHighScores((prev) => {
        const next = { ...prev };
        for (const [key, value] of Object.entries(scores)) {
          if (value > next[key as GuessMode]) next[key as GuessMode] = value;
        }
        return next;
      });
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    loadPositions();
    loadHighScores();
  }, [loadPositions, loadHighScores]);

  const startGame = useCallback(() => {
    setPhase("running");
    setScore(0);
    setAttempts(0);
    setStreak(0);
    setCurrentIndex(0);
    setLastResult(null);
    setShowExplanation(false);
    setShowModeSelect(false);
  }, []);

  const handleMove = useCallback(async (move: { from: Square; to: Square; promotion?: string }) => {
    if (phase !== "running" || !currentPosition) return;

    try {
      const chess = new Chess(currentPosition.fen);
      const played = chess.move({ from: move.from as never, to: move.to as never, promotion: move.promotion as never });
      if (!played) return;

      const isCorrect = played.san === currentPosition.bestMoveSan;
      setAttempts((a) => a + 1);
      setLastResult({
        correct: isCorrect,
        explanation: currentPosition.explanation,
        san: currentPosition.bestMoveSan,
      });

      if (isCorrect) {
        setScore((s) => s + 1);
        setStreak((s) => s + 1);
        setShowExplanation(true);
      } else {
        setStreak(0);
        setShowExplanation(true);
      }
    } catch {
      // Illegal move - ignore
    }
  }, [phase, currentPosition]);

  const nextPosition = useCallback(() => {
    if (isLast) {
      setPhase("complete");
      saveGuessScore(mode, score, positions.length);
      loadHighScores();
    } else {
      setCurrentIndex((i) => i + 1);
      setLastResult(null);
      setShowExplanation(false);
    }
  }, [isLast, mode, score, positions.length]);

  const orientation = useMemo(() => {
    try {
      return new Chess(currentPosition?.fen ?? "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1").turn() === "b" ? "black" : "white";
    } catch {
      return "white";
    }
  }, [currentPosition?.fen]);

  const currentMode = MODES.find((m) => m.id === mode)!;
  const highScore = highScores[mode];

  if (phase === "idle") {
    return (
      <div className="mx-auto max-w-[680px] space-y-6">
        <div className="rounded-2xl border border-gold/30 bg-gold/[0.05] p-8 text-center">
          <Brain className="h-16 w-16 mx-auto text-gold mb-4" />
          <h1 className="font-display text-3xl font-semibold text-cream">Guess the Best Move</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-cream/80 max-w-[500px] mx-auto">
            Identify the best move in real chess positions. Tactical shots, quiet positional moves, defensive resources, and endgame technique.
          </p>
        </div>
        <Button className="w-full" size="lg" onClick={startGame}>
          Start Session
          <Sparkles className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="mx-auto w-full max-w-[680px]">
        <div className="relative">
          <Chessboard
            key={currentPosition?.id ?? currentIndex}
            fen={currentPosition?.fen ?? ""}
            orientation={orientation as "white" | "black"}
            interactive={phase === "running"}
            onMove={handleMove}
            highlightSquares={phase === "review" && lastResult?.correct ? [] : undefined}
            ariaLabel={`Guess the move - ${currentPosition?.category ?? "position"}`}
          />
          {phase === "review" && lastResult && (
            <div
              className={cn(
                "absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-3 rounded-lg text-sm font-medium transition-all max-w-[90%]",
                lastResult.correct
                  ? "bg-positive/95 text-white shadow-[0_0_20px_rgba(56,189,104,0.4)]"
                  : "bg-negative/95 text-white shadow-[0_0_20px_rgba(210,124,124,0.4)]",
              )}
            >
              <div className="flex items-center gap-2 mb-1">
                {lastResult.correct ? (
                  <Trophy className="h-4 w-4 text-gold" />
                ) : (
                  <Brain className="h-4 w-4 text-gold" />
                )}
                <span className="font-semibold">
                  {lastResult.correct ? "Correct!" : "Not quite"}
                </span>
                <Badge className={cn("text-[10px]", DIFFICULTY_COLORS[currentPosition?.difficulty ?? "easy"])}>
                  {currentPosition?.difficulty ?? "easy"}
                </Badge>
              </div>
              <p className="text-[12px] leading-relaxed">{lastResult.explanation}</p>
              <p className="mt-1 text-[11px] opacity-80">The move was: <span className="font-mono font-semibold">{lastResult.san}</span></p>
            </div>
          )}
        </div>
        <p className="mt-2 text-center text-[11px] text-muted">
          {phaseRef.current === "running" ? "Click a piece, then click its destination square" : phaseRef.current === "idle" ? "Press Start to begin" : "Review the explanation, then continue"}
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-semibold text-cream">{currentMode.label} Mode</p>
          <Button variant="ghost" size="sm" onClick={() => setShowModeSelect(true)}>
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>

        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[12px] font-semibold text-cream">{currentPosition?.category ?? "Position"}</p>
            <Badge className={cn(DIFFICULTY_COLORS[currentPosition?.difficulty ?? "easy"])}>{currentPosition?.difficulty ?? "easy"}</Badge>
          </div>

          <div className="h-2 bg-raised rounded-full overflow-hidden mb-3">
            <div className="h-full bg-gold transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Correct</p>
              <p className="font-display text-2xl font-bold text-positive">{score}</p>
            </div>
            <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Attempts</p>
              <p className="font-display text-2xl font-bold text-cream">{attempts}</p>
            </div>
            <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Streak</p>
              <p className="font-display text-2xl font-bold text-gold">{streak}</p>
            </div>
          </div>

          <div className="mt-3 p-3 rounded-lg bg-raised border border-line/60">
            <p className="text-[10px] uppercase tracking-[0.1em] text-muted mb-1">Best Score ({currentMode.label})</p>
            <p className="font-display text-xl font-bold text-gold">{highScore} / {mode === "daily" ? 1 : 10}</p>
          </div>

          {(() => {
            const currentPhase = phaseRef.current;
            if (currentPhase === "idle") {
              return (
                <Button className="mt-3 w-full" size="lg" onClick={startGame}>
                  Start Session
                </Button>
              );
            }
            if (currentPhase === "review" || currentPhase === "complete") {
              return (
                <div className="mt-3 flex gap-2">
                  <Button size="sm" onClick={nextPosition} className="flex-1">
                    {isLast ? "Finish" : "Next Position"}
                  </Button>
                  {currentPhase === "complete" && (
                    <Button size="sm" variant="outline" onClick={startGame}>
                      Play Again
                    </Button>
                  )}
                </div>
              );
            }
            return (
              <Button className="mt-3 w-full" size="sm" disabled>
                Position {currentIndex + 1} of {positions.length}
              </Button>
            );
          })()}
        </div>

        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Personal Bests</p>
            <Trophy className="h-4 w-4 text-gold/70" />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {MODES.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "rounded-lg border p-3 text-center transition",
                  mode === m.id
                    ? "border-gold/40 bg-gold/[0.05]"
                    : "border-line/60 bg-raised",
                )}
              >
                <m.icon className="h-5 w-5 mx-auto text-gold/70 mb-1" />
                <p className="text-[9px] uppercase tracking-[0.1em] text-muted">{m.label}</p>
                <p className="font-display text-xl font-bold text-cream">{highScores[m.id]}</p>
                <p className="text-[9px] text-muted/60">best</p>
              </div>
            ))}
          </div>
        </div>

        {showModeSelect && (
          <div className="rounded-xl border border-line/80 bg-surface p-4 space-y-3">
            <p className="text-[11px] font-medium text-cream">Select Mode</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {MODES.map((m) => (
                <Button
                  key={m.id}
                  variant={mode === m.id ? "primary" : "outline"}
                  className="h-auto py-3 text-left gap-2"
                  onClick={() => { setMode(m.id); setShowModeSelect(false); }}
                >
                  <m.icon className="h-4 w-4" />
                  <div className="flex flex-col items-start">
                    <span className="font-medium">{m.label}</span>
                    <span className="text-[10px] text-muted/70">{m.description}</span>
                  </div>
                </Button>
              ))}
            </div>
            <Button variant="ghost" size="sm" onClick={() => setShowModeSelect(false)}>Done</Button>
          </div>
        )}
      </div>
    </div>
  );
}