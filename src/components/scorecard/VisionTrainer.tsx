"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Timer, Trophy, RotateCcw, Target, Crosshair } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { saveVisionScore, getVisionHighScores, type VisionMode } from "@/server/actions/vision-actions";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1] as const;

const MODES: Array<{ id: VisionMode; label: string; description: string; duration: number | null }> = [
  { id: "1min", label: "1 Minute", description: "As many as you can in 60 seconds", duration: 60 },
  { id: "3min", label: "3 Minutes", description: "Endurance — 180 seconds", duration: 180 },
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
  const [revealTarget, setRevealTarget] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [highScores, setHighScores] = useState<Record<VisionMode, number>>({ "1min": 0, "3min": 0, survival: 0 });

  const scoreRef = useRef(0);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const targetRef = useRef(target);
  targetRef.current = target;
  const timeoutRef = useRef<number | null>(null);

  const loadHighScores = useCallback(async () => {
    try {
      const scores = await getVisionHighScores();
      setHighScores((prev) => {
        const next = { ...prev };
        for (const s of scores) next[s.mode] = s.score;
        return next;
      });
    } catch { /* high scores are best-effort */ }
  }, []);

  useEffect(() => { loadHighScores(); }, [loadHighScores]);
  useEffect(() => () => { if (timeoutRef.current) window.clearTimeout(timeoutRef.current); }, []);

  const endGame = useCallback(() => {
    if (phaseRef.current !== "running") return;
    setPhase("gameover");
    phaseRef.current = "gameover";
    const finalScore = scoreRef.current;
    const finalMode = modeRef.current;
    if (finalScore > 0) {
      saveVisionScore(finalMode, finalScore)
        .then(() => loadHighScores())
        .catch(() => { /* best-effort */ });
    }
  }, [loadHighScores]);

  // Countdown
  useEffect(() => {
    if (phase !== "running" || mode === "survival") return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { window.clearInterval(id); endGame(); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, mode, endGame]);

  const startGame = useCallback((m: VisionMode) => {
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    setMode(m);
    modeRef.current = m;
    scoreRef.current = 0;
    setScore(0); setTries(0); setStreak(0);
    setPicked(null); setRevealTarget(false);
    setTarget(randomSquare());
    setTimeLeft(m === "survival" ? 0 : MODES.find((x) => x.id === m)?.duration ?? 60);
    setPhase("running");
    phaseRef.current = "running";
  }, []);

  const pick = useCallback((sq: string) => {
    if (phaseRef.current !== "running" || picked) return;
    setTries((t) => t + 1);
    setPicked(sq);
    const isCorrect = sq === targetRef.current;

    if (isCorrect) {
      scoreRef.current += 1;
      setScore(scoreRef.current);
      setStreak((s) => s + 1);
      timeoutRef.current = window.setTimeout(() => {
        if (phaseRef.current !== "running") return;
        setTarget(randomSquare()); setPicked(null);
      }, 250);
    } else {
      setStreak(0);
      if (modeRef.current === "survival") {
        timeoutRef.current = window.setTimeout(() => endGame(), 350);
        return;
      }
      setRevealTarget(true);
      timeoutRef.current = window.setTimeout(() => {
        if (phaseRef.current !== "running") return;
        setRevealTarget(false); setPicked(null); setTarget(randomSquare());
      }, 650);
    }
  }, [picked, endGame]);

  const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, "0")}`;
  const currentMode = MODES.find((m) => m.id === mode)!;
  const duration = currentMode.duration;
  const progressPct = duration ? Math.max(0, Math.min(100, ((duration - timeLeft) / duration) * 100)) : 0;

  const rankLabels = (
    <div className="flex w-6 shrink-0 flex-col sm:w-8" aria-hidden="true">
      {RANKS.map((r) => (
        <span key={r} className="flex flex-1 items-center justify-center text-[11px] font-bold text-muted sm:text-xs">{r}</span>
      ))}
    </div>
  );
  const fileLabels = (
    <div className="grid grid-cols-8" aria-hidden="true">
      {FILES.map((f) => (
        <span key={f} className="flex items-center justify-center py-1 text-[11px] font-bold uppercase text-muted sm:text-xs">{f}</span>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Mode selector — always visible */}
      <div className="flex flex-wrap items-center gap-2">
        {MODES.map((m) => (
          <Button
            key={m.id}
            variant={mode === m.id ? "primary" : "outline"}
            size="sm"
            disabled={phase === "running"}
            onClick={() => setMode(m.id)}
          >
            {m.label}
          </Button>
        ))}
        <span className="ml-1 text-[11px] text-muted">{currentMode.description}</span>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="mx-auto w-full max-w-[680px]">
          <div className="relative rounded-2xl border border-white/10 bg-[#101114] p-2 shadow-soft sm:p-3">
            <div className="flex">
              {rankLabels}
              <div className="min-w-0 flex-1">
                {fileLabels}
                <div className="grid aspect-square w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-[7px] border border-white/10">
                  {RANKS.map((rank, ri) =>
                    FILES.map((file, fi) => {
                      const sq = `${file}${rank}`;
                      const isLight = (fi + ri) % 2 === 0;
                      const isPicked = picked === sq;
                      const wasRight = isPicked && sq === target;
                      const isRevealedTarget = revealTarget && sq === target && !wasRight;
                      return (
                        <button
                          key={sq}
                          type="button"
                          onClick={() => pick(sq)}
                          disabled={phase !== "running"}
                          aria-label={`Square ${sq}`}
                          className={cn(
                            "flex aspect-square items-center justify-center transition-colors",
                            isLight ? "bg-[#E6DDCB]" : "bg-[#7B654C]",
                            wasRight && "!bg-positive",
                            isPicked && !wasRight && "!bg-negative",
                            isRevealedTarget && "ring-4 ring-inset ring-gold",
                            phase === "running" && "cursor-pointer hover:brightness-110",
                            phase !== "running" && "cursor-default",
                          )}
                        />
                      );
                    }),
                  )}
                </div>
                {fileLabels}
              </div>
              {rankLabels}
            </div>

            {phase === "idle" && (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/60 backdrop-blur-sm">
                <div className="p-6 text-center">
                  <Crosshair className="mx-auto mb-3 h-12 w-12 text-gold/80" />
                  <p className="text-lg font-medium text-cream">Press Start to begin</p>
                  <p className="mt-1 text-sm text-muted">A square flashes up big — click it on the board using the border coordinates.</p>
                  <Button className="mt-4" size="lg" onClick={() => startGame(mode)}>Start — {currentMode.label}</Button>
                </div>
              </div>
            )}

            {phase === "gameover" && (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/75 backdrop-blur-sm">
                <div className="p-6 text-center">
                  <Trophy className="mx-auto mb-3 h-12 w-12 text-gold" />
                  <p className="text-xl font-semibold text-cream">Game Over</p>
                  <p className="mt-1 font-display text-5xl font-bold text-gold">{score}</p>
                  <p className="mt-2 text-sm text-muted">{tries} attempts • Best ({currentMode.label}): {highScores[mode]}</p>
                  <div className="mt-4 flex justify-center gap-2">
                    <Button size="sm" onClick={() => startGame(mode)}><RotateCcw className="mr-1.5 h-3.5 w-3.5" />Play Again</Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {/* The target pops up big */}
          <div className="rounded-xl border border-gold/30 bg-surface p-4 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Find this square</p>
            <p
              key={target + String(phase === "running")}
              className={cn(
                "mt-1 font-display text-7xl font-bold uppercase leading-none text-gold",
                phase === "running" && "animate-[pop_180ms_ease-out]",
              )}
              style={{ textShadow: "0 0 32px rgba(201,164,92,0.45)" }}
            >
              {target}
            </p>
            <style jsx>{`@keyframes pop { from { transform: scale(0.7); opacity: 0.4; } to { transform: scale(1); opacity: 1; } }`}</style>

            {phase === "running" && mode !== "survival" && (
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span className="flex items-center gap-1"><Timer className="h-3.5 w-3.5" /> Time left</span>
                  <span className="font-display text-base font-bold tabular-nums text-cream">{formatTime(timeLeft)}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-raised">
                  <div className="h-full bg-gold transition-all duration-1000 ease-linear" style={{ width: `${100 - progressPct}%` }} />
                </div>
              </div>
            )}
            {phase === "running" && mode === "survival" && (
              <p className="mt-3 text-[11px] text-muted">Survival — one mistake ends the game. Streak: <span className="font-semibold text-gold">{streak}</span></p>
            )}

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Correct</p>
                <p className="font-display text-3xl font-bold text-positive">{score}</p>
              </div>
              <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Attempts</p>
                <p className="font-display text-3xl font-bold text-cream">{tries}</p>
              </div>
              <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Streak</p>
                <p className="font-display text-3xl font-bold text-gold">{streak}</p>
              </div>
            </div>

            {phase !== "running" ? (
              <Button className="mt-3 w-full" size="lg" onClick={() => startGame(mode)}>
                {phase === "idle" ? "Start" : "Play Again"}
              </Button>
            ) : (
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted">
                <Target className="h-3.5 w-3.5" /> Use the letters (a–h) and numbers (1–8) around the board.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-line/80 bg-surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Personal Bests</p>
              <Trophy className="h-4 w-4 text-gold/70" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {MODES.map((m) => (
                <div key={m.id} className={cn("rounded-lg border p-3 text-center", mode === m.id ? "border-gold/40 bg-gold/[0.05]" : "border-line/60 bg-raised")}>
                  <p className="text-[9px] uppercase tracking-[0.1em] text-muted">{m.label}</p>
                  <p className="font-display text-xl font-bold text-cream">{highScores[m.id]}</p>
                  <p className="text-[9px] text-muted/60">high score</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-line/80 bg-surface p-4 text-[11px] leading-relaxed text-muted">
            <p className="mb-2 font-medium text-cream">How to play</p>
            <ul className="list-inside list-disc space-y-1.5">
              <li>A square name pops up in gold (e.g. “E4”) — find it fast.</li>
              <li>Letters a–h run along the top/bottom, numbers 1–8 along the sides. No letters inside the squares.</li>
              <li>Green = correct. Red = wrong (the right square rings gold).</li>
              <li><strong>{currentMode.label}:</strong> {currentMode.description}.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
