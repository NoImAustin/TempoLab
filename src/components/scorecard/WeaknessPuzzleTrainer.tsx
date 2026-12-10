"use client";

import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ArrowRight, RotateCcw, CheckCircle, XCircle, Target, Shield, Brain, Sparkles, Trophy } from "lucide-react";

interface WeaknessPuzzle {
  id: string;
  gameId: string;
  fen: string;
  solutions: string[];
  solutionSan: string;
  playedMove: string;
  sideToMove: "white" | "black";
  theme: string;
  difficulty: string;
  category: string;
  gameLabel: string;
  gameDetail: string;
}

interface WeaknessCategory {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const WEAKNESS_CATEGORIES: WeaknessCategory[] = [
  {
    id: "missed-mate",
    title: "Missed Mates",
    description: "Mate-in-one opportunities you didn't play",
    icon: Target,
  },
  {
    id: "tactical",
    title: "Tactical Oversights",
    description: "Forks, pins, skewers and other tactics you missed",
    icon: Sparkles,
  },
  {
    id: "defensive",
    title: "Defensive Gaps",
    description: "Missed defensive resources and prophylaxis",
    icon: Shield,
  },
  {
    id: "positional",
    title: "Positional Misjudgments",
    description: "Strategic errors and plan selection",
    icon: Brain,
  },
];

function getPuzzleColor(theme: string): "white" | "black" {
  if (theme.includes("mate")) return "white";
  if (theme.includes("defensive")) return "black";
  return "white";
}

export function WeaknessPuzzleTrainer({ puzzles, onComplete }: { puzzles: WeaknessPuzzle[]; onComplete?: () => void }) {
  const [category, setCategory] = useState<"all" | string>("all");
  const [phase, setPhase] = useState<"menu" | "playing" | "review" | "complete">("menu");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showExplanation, setShowExplanation] = useState(false);
  const [lastResult, setLastResult] = useState<{ correct: boolean; explanation: string; solution: string } | null>(null);
  const [showCategorySelect, setShowCategorySelect] = useState(false);
  const [selectedPuzzles, setSelectedPuzzles] = useState<WeaknessPuzzle[]>([]);

  const phaseRef = useRef(phase);
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  const filteredPuzzles = useMemo(() => {
    if (category === "all") return puzzles;
    return puzzles.filter((p) => p.category === category);
  }, [puzzles, category]);

  const selected = selectedPuzzles.length > 0 ? selectedPuzzles : filteredPuzzles;
  const currentPuzzle = selected[currentIndex];
  const totalPuzzles = selected.length;
  const progress = totalPuzzles > 0 ? Math.round(((currentIndex + 1) / totalPuzzles) * 100) : 0;

  const orientation = useMemo(() => {
    if (!currentPuzzle) return "white";
    try {
      const chess = new Chess(currentPuzzle.fen);
      return chess.turn() === "b" ? "black" : "white";
    } catch {
      return "white";
    }
  }, [currentPuzzle?.fen]);

  const legalMoves = useMemo(() => {
    if (!currentPuzzle) return [];
    try {
      const chess = new Chess(currentPuzzle.fen);
      return chess.moves({ verbose: true, square: undefined });
    } catch {
      return [];
    }
  }, [currentPuzzle?.fen]);

  const startSession = useCallback((cat: string) => {
    setCategory(cat);
    setCurrentIndex(0);
    setScore(0);
    setAttempts(0);
    setStreak(0);
    setPhase("playing");
    setShowCategorySelect(false);
  }, []);

  const handleMove = useCallback((move: { from: string; to: string; promotion?: string }) => {
    if (phaseRef.current !== "playing" || !currentPuzzle) return;

    try {
      const chess = new Chess(currentPuzzle.fen);
      const chessMove = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
      if (!chessMove) return;

      const isCorrect = currentPuzzle.solutions.some((s) => {
        const uci = `${chessMove.from}${chessMove.to}${chessMove.promotion ?? ""}`;
        return s === uci || s === chessMove.san;
      });
      
      setAttempts((a) => a + 1);
      
      if (isCorrect) {
        setScore((s) => s + 1);
        setStreak((s) => {
          const next = s + 1;
          return next;
        });
        setLastResult({
          correct: true,
          explanation: `Correct! ${chessMove.san} is a winning move.`,
          solution: currentPuzzle.solutionSan,
        });
      } else {
        setStreak(0);
        setLastResult({
          correct: false,
          explanation: `The best move was ${currentPuzzle.solutionSan}. ${getThemeExplanation(currentPuzzle.theme)}`,
          solution: currentPuzzle.solutionSan,
        });
      }
      setShowExplanation(true);
    } catch { }
  }, []);

  const nextPuzzle = useCallback(() => {
    if (currentIndex + 1 >= selected.length) {
      setPhase("complete");
    } else {
      setCurrentIndex((i) => i + 1);
      setShowExplanation(false);
      setLastResult(null);
    }
  }, [selected.length]);

  const restart = useCallback(() => {
    setCurrentIndex(0);
    setScore(0);
    setAttempts(0);
    setStreak(0);
    setPhase("playing");
    setShowExplanation(false);
    setLastResult(null);
  }, []);

  if (phase === "menu") {
    return (
      <div className="mx-auto max-w-[680px] space-y-6">
        <div className="rounded-2xl border border-gold/30 bg-gold/[0.05] p-8 text-center">
          <Target className="h-16 w-16 mx-auto text-gold mb-4" />
          <h1 className="font-display text-3xl font-semibold text-cream">Weakness Puzzle Training</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-cream/80 max-w-[500px] mx-auto">
            Practice the exact positions where you went wrong. Each puzzle comes from your own games.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WEAKNESS_CATEGORIES.map((cat) => (
            <Button
              key={cat.id}
              className="h-40 flex flex-col items-center justify-center gap-3 text-left"
              size="lg"
              onClick={() => startSession(cat.id)}
            >
              <cat.icon className="h-8 w-8 text-gold" />
              <span className="font-semibold text-lg">{cat.title}</span>
              <span className="text-sm text-muted">{cat.description}</span>
            </Button>
          ))}
          <Button
            key="all"
            className="h-40 flex flex-col items-center justify-center gap-3 text-left"
            size="lg"
            onClick={() => startSession("all")}
            variant="secondary"
          >
            <Sparkles className="h-8 w-8 text-gold" />
            <span className="font-semibold text-lg">All Weaknesses</span>
            <span className="text-sm text-muted">Mixed practice from all categories</span>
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
            key={currentPuzzle?.id ?? currentIndex}
            fen={currentPuzzle?.fen ?? ""}
            orientation="white"
            interactive={phase === "playing"}
            onMove={handleMove}
            ariaLabel={`Weakness puzzle - ${currentPuzzle?.theme ?? "tactical"}`}
            coordinates={true}
          />
          {phase === "playing" && lastResult && (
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
              <p className="mt-1 text-[11px] opacity-80">Solution: <span className="font-mono font-bold text-gold">{lastResult.solution}</span></p>
            </div>
          )}
        </div>
        <p className="mt-2 text-center text-[11px] text-muted">
          {phase === "playing" ? "Find the best move" : "Review the explanation, then continue"}
        </p>
      </div>

      <div className="h-full space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-semibold text-cream">Weakness Training</p>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowCategorySelect(true)}>
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={restart}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[12px] font-semibold text-cream">
              {currentPuzzle?.category ?? "Weakness"} Puzzle
            </p>
            <Badge variant="gold">
              {currentIndex + 1} / {selected.length}
            </Badge>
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
            <p className="text-[10px] uppercase tracking-[0.1em] text-muted mb-1">Theme</p>
            <p className="font-medium text-cream">{currentPuzzle?.theme ?? "Tactical"}</p>
          </div>

          <div className="mt-3 p-3 rounded-lg bg-raised border border-line/60">
            <p className="text-[10px] uppercase tracking-[0.1em] text-muted mb-1">From Game</p>
            <p className="text-[11px] text-cream font-medium">{currentPuzzle?.gameLabel ?? "Unknown"}</p>
            <p className="text-[10px] text-muted/70">{currentPuzzle?.gameDetail}</p>
          </div>

          {phase === "playing" && lastResult && (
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
              <p className="mt-1 text-[11px] leading-relaxed text-gold">
                Solution: <span className="font-mono font-bold">{lastResult.solution}</span>
              </p>
            </div>
          )}

          <div className="mt-4 flex gap-2">
            {phase === "playing" && (
              <Button className="flex-1" size="sm" disabled>
                Make your move...
              </Button>
            )}
            {(phase === "review" || phase === "complete") && (
              <Button className="flex-1" size="sm" onClick={nextPuzzle}>
                Next Puzzle
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
            {phase === "complete" && (
              <Button className="flex-1" size="sm" variant="secondary" onClick={restart}>
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                Play Again
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={() => setPhase("menu")}>
              Menu
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Personal Stats</p>
            <Trophy className="h-4 w-4 text-gold/70" />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Session Score</p>
              <p className="font-display text-xl font-bold text-gold">{score}</p>
              <p className="text-[9px] text-muted/60">correct</p>
            </div>
            <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Longest Streak</p>
              <p className="font-display text-xl font-bold text-gold">{streak}</p>
              <p className="text-[9px] text-muted/60">in a row</p>
            </div>
            <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Accuracy</p>
              <p className="font-display text-xl font-bold text-cream">{attempts > 0 ? Math.round((score / attempts) * 100) : 0}%</p>
              <p className="text-[9px] text-muted/60">{attempts} attempts</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-line/80 bg-surface p-4 text-[11px] leading-relaxed text-muted">
          <p className="font-medium text-cream mb-2">How it works</p>
          <ul className="space-y-1.5 list-disc list-inside">
            <li>Puzzles are generated from <strong>your own games</strong> where you missed a mate or tactical opportunity.</li>
            <li>Play the position on the board — the engine validates your move instantly.</li>
            <li>Explanations show <strong>why</strong> the move works and what you missed.</li>
            <li>Track your progress per category to see where you improve.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function getThemeExplanation(theme: string): string {
  switch (theme) {
    case "mate-in-one":
      return "You had a forced checkmate in one move.";
    case "fork":
      return "A fork attacks two pieces at once.";
    case "pin":
      return "A pinned piece cannot move without exposing a more valuable piece.";
    case "skewer":
      return "A skewer attacks a valuable piece behind a less valuable one.";
    case "discovered attack":
      return "Moving one piece reveals an attack from another.";
    default:
      return "This is a tactical opportunity.";
  }
}