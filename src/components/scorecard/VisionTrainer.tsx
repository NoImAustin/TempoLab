"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Timer, Trophy, RotateCcw, Target, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { saveVisionScore, getVisionHighScores, type VisionMode } from "@/server/actions/vision-actions";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1] as const;

const MODES: Array<{ id: VisionMode; label: string; description: string; duration: number | null }> = [
  { id: "1min", label: "1 Minute", description: "Score as many as possible in 60 seconds", duration: 60 },
  { id: "3min", label: "3 Minutes", description: "Endurance test — 180 seconds", duration: 180 },
  { id: "survival", label: "Survival", description: "One mistake ends the game", duration: null },
];

function randomSquare(): string {
  return `${FILES[Math.floor(Math.random() * 8)]}${1 + Math.floor(Math.random() * 8)}`;
}

export function VisionTrainer() {
  const [mode, setMode] = useState<VisionMode>("1min");
  const [phase, setPhase] = useState<"idle" | "running" | "gameover">("idle");
  const [target, setTarget] = useState("e4");
  const [score, setScore] = useState(0);
  const [tries, setTries] = useState(0);
  const [streak, setStreak] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(60);
  const [highScores, setHighScores] = useState<Record<VisionMode, number>>({
    "1min": 0,
    "3min": 0,
    survival: 0,
  });
  const [showModeSelect, setShowModeSelect] = useState(false);

  const timerRef = useRef<number | null>(null);
  const targetRef = useRef(target);
  targetRef.current = target;

  const loadHighScores = useCallback(async () => {
    try {
      const scores = await getVisionHighScores();
      setHighScores((prev) => {
        const next = { ...prev };
        for (const s of scores) next[s.mode] = s.score;
        return next;
      });
    } catch {
      // Ignore errors for high scores
    }
  }, []);

  useEffect(() => {
    loadHighScores();
  }, [loadHighScores]);

  const saveScore = useCallback(async () => {
    try {
      await saveVisionScore(mode, score);
      loadHighScores();
    } catch {
      // Ignore save errors
    }
  }, [mode, score, loadHighScores]);

  const startGame = useCallback(() => {
    setPhase("running");
    setScore(0);
    setTries(0);
    setStreak(0);
    setTarget(randomSquare());
    setPicked(null);
    setTimeLeft(mode === "survival" ? 0 : MODES.find((m) => m.id === mode)?.duration ?? 60);
    setShowModeSelect(false);
  }, [mode]);

  const endGame = useCallback(() => {
    setPhase("gameover");
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    saveScore();
  }, [saveScore]);

  useEffect(() => {
    if (phase !== "running") return;
    if (mode === "survival") return;

    timerRef.current = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          endGame();
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase, mode, endGame]);

  const pick = useCallback((sq: string) => {
    if (phase !== "running") return;
    if (picked) return;

    setTries((t) => t + 1);
    setPicked(sq);

    const isCorrect = sq === targetRef.current;

    if (isCorrect) {
      setScore((s) => s + 1);
      setStreak((s) => s + 1);
      setTimeout(() => {
        setTarget(randomSquare());
        setPicked(null);
      }, 200);
    } else {
      setStreak(0);
      if (mode === "survival") {
        endGame();
      } else {
        setTimeout(() => {
          setTarget(randomSquare());
          setPicked(null);
        }, 500);
      }
    }
  }, [phase, mode, picked, endGame]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const currentMode = MODES.find((m) => m.id === mode)!;
  const highScore = highScores[mode];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Vision Training</p>
          <p className="font-display text-2xl font-semibold text-cream">Find the Square</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowModeSelect(true)}
          className="text-muted hover:text-cream"
        >
          <Settings className="h-4 w-4" />
        </Button>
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
                onClick={() => setMode(m.id)}
              >
                <div className="flex flex-col items-start">
                  <span className="font-medium">{m.label}</span>
                  <span className="text-[10px] text-muted/70">{m.description}</span>
                </div>
              </Button>
            ))}
          </div>
          <Button variant="ghost" size="sm" onClick={() => setShowModeSelect(false)}>
            Done
          </Button>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="mx-auto w-full max-w-[680px]">
          <div className="relative">
            <div className="grid aspect-square w-full grid-cols-10 grid-rows-10 overflow-hidden rounded-xl border border-white/10">
              {/* Top coordinate labels (files a-h) */}
              <div className="col-start-2 col-end-9 row-start-1 flex justify-between px-1 text-[9px] font-semibold text-muted/60">
                {FILES.map((f) => (
                  <span key={f} className="w-[11.1%] text-center">{f}</span>
                ))}
              </div>
              {/* Left coordinate labels (ranks 8-1) */}
              <div className="col-start-1 row-start-2 row-end-9 flex flex-col justify-between py-1 text-[9px] font-semibold text-muted/60">
                {RANKS.map((r) => (
                  <span key={r} className="h-[11.1%] flex items-center justify-center">{r}</span>
                ))}
              </div>
              {/* Right coordinate labels (ranks 8-1) */}
              <div className="col-start-10 row-start-2 row-end-9 flex flex-col justify-between py-1 text-[9px] font-semibold text-muted/60">
                {RANKS.map((r) => (
                  <span key={r} className="h-[11.1%] flex items-center justify-center">{r}</span>
                ))}
              </div>
              {/* Bottom coordinate labels (files a-h) */}
              <div className="col-start-2 col-end-9 row-start-10 flex justify-between px-1 text-[9px] font-semibold text-muted/60">
                {FILES.map((f) => (
                  <span key={f} className="w-[11.1%] text-center">{f}</span>
                ))}
              </div>

              {/* Board squares */}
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
                      disabled={phase !== "running"}
                      aria-label={`Square ${sq}`}
                      className={cn(
                        "col-start-2 col-end-10 row-start-2 row-end-10 flex aspect-square items-center justify-center text-[10px] font-semibold transition",
                        isLight ? "bg-[#f0d9b5] text-[#6b563d]" : "bg-[#b58863] text-[#efe5d2]",
                        wasRight && "!bg-positive/70 !text-white",
                        isPicked && !wasRight && "!bg-negative/70 !text-white",
                        phase !== "running" && "opacity-50 cursor-not-allowed",
                      )}
                      style={{ gridColumn: fi + 2, gridRow: ri + 2 }}
                    >
                      {isPicked ? "" : `${file}${rank}`}
                    </button>
                  );
                }),
              )}
            </div>

            {phase === "idle" && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-xl">
                <div className="text-center p-6">
                  <Target className="h-12 w-12 mx-auto text-gold/80 mb-3" />
                  <p className="text-lg font-medium text-cream">Press Start to begin</p>
                  <p className="text-sm text-muted mt-1">Find the highlighted square as fast as you can</p>
                </div>
              </div>
            )}

            {phase === "gameover" && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/75 backdrop-blur-sm rounded-xl">
                <div className="text-center p-6">
                  <Trophy className="h-12 w-12 mx-auto text-gold mb-3" />
                  <p className="text-xl font-semibold text-cream">Game Over</p>
                  <p className="font-display text-4xl font-bold text-gold mt-1">{score}</p>
                  <p className="text-sm text-muted mt-2">{tries} attempts • {mode === "survival" ? `Streak: ${streak}` : `Time: ${formatTime(MODES.find((m) => m.id === mode)?.duration ?? 0 - timeLeft)}`}</p>
                  <div className="mt-4 flex gap-2 justify-center">
                    <Button size="sm" onClick={startGame}>
                      <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                      Play Again
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setShowModeSelect(true)}>
                      Change Mode
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-xl border border-line/80 bg-surface p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Find this square</p>
              {phase === "running" && mode !== "survival" && (
                <span className="font-display text-xl font-semibold text-gold tabular-nums">{formatTime(timeLeft)}</span>
              )}
            </div>
            <p className="mt-1 font-display text-5xl font-semibold uppercase text-gold">{target}</p>

            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Correct</p>
                <p className="font-display text-2xl font-bold text-positive">{score}</p>
              </div>
              <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Attempts</p>
                <p className="font-display text-2xl font-bold text-cream">{tries}</p>
              </div>
              <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Streak</p>
                <p className="font-display text-2xl font-bold text-gold">{streak}</p>
              </div>
            </div>

            {phase === "running" && mode === "survival" && (
              <p className="mt-3 text-[11px] text-muted">
                Survival mode — one mistake ends the game. Current streak: <span className="font-semibold text-gold">{streak}</span>
              </p>
            )}

            {phase === "idle" || phase === "gameover" ? (
              <Button className="mt-3 w-full" size="lg" onClick={startGame}>
                {phase === "idle" ? "Start" : "Play Again"}
              </Button>
            ) : null}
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
                  <p className="text-[9px] uppercase tracking-[0.1em] text-muted">{m.label}</p>
                  <p className="font-display text-xl font-bold text-cream">{highScores[m.id]}</p>
                  <p className="text-[9px] text-muted/60">high score</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-line/80 bg-surface p-4 text-[11px] leading-relaxed text-muted">
            <p className="font-medium text-cream mb-2">How to play</p>
            <ul className="space-y-1.5 list-disc list-inside">
              <li>A square name appears (e.g., "e4") — find it on the board.</li>
              <li>Click the correct square. Green = correct, Red = wrong.</li>
              <li><strong>{currentMode.label}:</strong> {currentMode.description}</li>
              <li>Coordinates: files a–h (left to right), ranks 1–8 (bottom to top from White's side).</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}