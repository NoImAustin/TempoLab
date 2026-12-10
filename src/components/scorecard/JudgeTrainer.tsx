"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { analyzeFen } from "@/lib/scorecard/engine-client";
import { LESSONS } from "@/lib/scorecard/lessons";
import { BOOK } from "@/lib/scorecard/openings";
import { Timer, Flame, Trophy, Target, Zap, Shield, CheckCircle, XCircle, ArrowRight, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

const JUDGE_FENS = [
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  ...LESSONS.map((l) => l.fen),
  ...BOOK.slice(0, 20).map(([, moves]) => {
    const chess = new Chess();
    for (const move of moves.split(/\s+/).filter(Boolean)) {
      chess.move(move);
    }
    return chess.fen();
  }),
];

type Verdict = "white" | "equal" | "black";

function verdictOf(score: number): Verdict {
  if (score > 60) return "white";
  if (score < -60) return "black";
  return "equal";
}

function verdictLabel(v: Verdict): string {
  return v === "white" ? "White better" : v === "black" ? "Black better" : "Equal";
}

function verdictColor(v: Verdict): string {
  return v === "white" ? "text-gold" : v === "black" ? "text-negative" : "text-muted";
}

export function JudgeTrainer() {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Verdict | null>(null);
  const [scoreText, setScoreText] = useState<string | null>(null);
  const [truthLabel, setTruthLabel] = useState<Verdict | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [tried, setTried] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [timerMode, setTimerMode] = useState<"off" | "30s" | "60s">("off");
  const [showExplanation, setShowExplanation] = useState(false);
  const [showModeSelect, setShowModeSelect] = useState(false);

  const timerRef = useRef<number | null>(null);
  const fen = JUDGE_FENS[index % JUDGE_FENS.length];
  const phaseRef = useRef<"idle" | "running" | "review" | "complete">("idle");
  const [phase, setPhase] = useState<"idle" | "running" | "review" | "complete">("idle");

  useEffect(() => { phaseRef.current = phase; }, [phase]);

  const orientation = useMemo(() => {
    try {
      return new Chess(fen).turn() === "b" ? "black" : "white";
    } catch {
      return "white";
    }
  }, [fen]);

  const startTimer = useCallback(() => {
    if (timerMode === "off") return;
    const duration = timerMode === "30s" ? 30 : 60;
    setTimeLeft(duration);
    timerRef.current = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          if (!picked) {
            handleTimeout();
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }, [timerMode, picked]);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const handleTimeout = useCallback(() => {
    setPhase("review");
    const a = analyzeFen(fen, { lines: 1, maxDepth: 20, budgetMs: 500 });
    const best = a.lines[0];
    const truth = best ? verdictOf(best.score) : "equal";
    setPicked(null);
    setScoreText(best?.scoreText ?? "—");
    setTruthLabel(truth);
    setExplanation("Time's up! The engine's verdict is shown above.");
    setTried((t) => t + 1);
    setStreak(0);
    stopTimer();
  }, [fen]);

  const judge = useCallback((v: Verdict) => {
    if (picked || phaseRef.current !== "running") return;
    stopTimer();
    setPhase("review");
    const a = analyzeFen(fen, { lines: 1, maxDepth: 20, budgetMs: 500 });
    const best = a.lines[0];
    const truth = best ? verdictOf(best.score) : "equal";
    const isCorrect = v === truth;
    setPicked(v);
    setScoreText(best?.scoreText ?? "—");
    setTruthLabel(truth);
    setExplanation(generateExplanation(fen, v, truth, best?.score ?? 0));
    setTried((t) => t + 1);
    if (isCorrect) {
      setCorrect((c) => c + 1);
      setStreak((s) => {
        const next = s + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
    }
  }, [fen]);

  const next = useCallback(() => {
    setIndex((i) => i + 1);
    setPicked(null);
    setScoreText(null);
    setTruthLabel(null);
    setExplanation(null);
    setShowExplanation(false);
    setPhase("running");
    startTimer();
  }, [startTimer]);

  const restart = useCallback(() => {
    setIndex(0);
    setCorrect(0);
    setTried(0);
    setStreak(0);
    setPicked(null);
    setScoreText(null);
    setTruthLabel(null);
    setExplanation(null);
    setShowExplanation(false);
    setPhase("idle");
    stopTimer();
  }, []);

  const generateExplanation = (currentFen: string, userPick: Verdict, truth: Verdict, score: number): string => {
    const isCorrect = userPick === truth;
    const pawns = (Math.abs(score) / 100).toFixed(2);
    const side = score > 0 ? "White" : score < 0 ? "Black" : "neither";
    const advantage = pawns === "0.00" ? "no clear advantage" : `${pawns} pawns for ${side}`;

    if (isCorrect) {
      return `Correct! The engine evaluates this as ${advantage}. ${truth === "equal" ? "Both sides have equal chances." : `${verdictLabel(truth)} has the edge.`}`;
    } else {
      return `The engine sees ${advantage}. ${truth === "equal" ? "The position is balanced." : `${verdictLabel(truth)} is better.`} ${userPick === "white" || userPick === "black" ? `You chose ${verdictLabel(userPick)}, but the position favors ${verdictLabel(truth)}.` : "You thought it was equal, but there's a clear advantage."}`;
    }
  };

  useEffect(() => {
    if (phase === "running") {
      startTimer();
    } else {
      stopTimer();
    }
    return stopTimer;
  }, [phase, startTimer, stopTimer]);

  const currentModeLabel = timerMode === "off" ? "Untimed" : timerMode === "30s" ? "30s Challenge" : "60s Challenge";

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="mx-auto w-full max-w-[680px]">
        <div className="relative">
          <Chessboard fen={fen} orientation={orientation as "white" | "black"} ariaLabel="Judge the position" />
          {picked && (
            <div className={cn(
              "absolute top-4 left-1/2 -translate-x-1/2 px-4 py-3 rounded-lg text-sm font-medium transition-all max-w-[90%] z-20",
              picked === truthLabel
                ? "bg-positive/95 text-white shadow-[0_0_20px_rgba(56,189,104,0.4)]"
                : "bg-negative/95 text-white shadow-[0_0_20px_rgba(210,124,124,0.4)]",
            )}
            >
              <div className="flex items-center gap-2 mb-1">
                {picked === truthLabel ? (
                  <CheckCircle className="h-4 w-4 text-gold" />
                ) : (
                  <XCircle className="h-4 w-4 text-gold" />
                )}
                <span className="font-semibold">
                  {picked === truthLabel ? "Correct!" : "Incorrect"}
                </span>
              </div>
              <p className="text-[12px] leading-relaxed">You chose {verdictLabel(picked)}. Truth: {verdictLabel(truthLabel!)}.</p>
            </div>
          )}
        </div>
        <p className="mt-2 text-center text-[11px] text-muted">
          {phaseRef.current === "running" ? (timerMode !== "off" ? `Time: ${timeLeft}s — ` : "") + "Choose: White better / Equal / Black better" : "Review the explanation, then continue"}
        </p>
      </div>

      <div className="h-full space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-[12px] font-semibold text-cream">Judge the Position</p>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowModeSelect(true)}>
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={restart}>
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-line/80 bg-surface p-4 h-full">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[12px] font-semibold text-cream">Who stands better?</p>
            {timerMode !== "off" && phaseRef.current === "running" && (
              <Timer className={cn("h-4 w-4", timeLeft <= 5 ? "text-negative animate-pulse" : "text-gold")} />
            )}
          </div>

          <p className="mt-1 text-[11px] leading-relaxed text-muted mb-3">
            Call it first, then the engine verdict is revealed from its own search. Same judgement the original Scorecard mode uses.
          </p>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {(
              [
                ["white", "White better", Zap],
                ["equal", "Equal", Shield],
                ["black", "Black better", Target],
              ] as Array<[Verdict, string, React.ComponentType<{ className?: string }>]>
            ).map(([v, label, Icon]) => (
              <Button
                key={v}
                variant={picked === v ? "primary" : "secondary"}
                size="sm"
                onClick={() => judge(v)}
                disabled={phaseRef.current !== "running"}
                className={cn(
                  "relative h-auto py-3",
                  picked === v && "bg-gold/20 border-gold/50",
                )}
              >
                <Icon className={cn("h-3.5 w-3.5 mr-1.5", verdictColor(v))} />
                {label}
              </Button>
            ))}
          </div>

          {picked && scoreText && truthLabel && (
            <div className="mt-4 space-y-3">
              <div className={cn(
                "rounded-lg border p-3",
                picked === truthLabel
                  ? "border-positive/30 bg-positive/[0.05]"
                  : "border-negative/30 bg-negative/[0.05]",
              )}>
                <div className="flex items-center gap-2 mb-2">
                  {picked === truthLabel ? (
                    <CheckCircle className="h-5 w-5 text-positive" />
                  ) : (
                    <XCircle className="h-5 w-5 text-negative" />
                  )}
                  <span className="font-semibold text-cream">
                    {picked === truthLabel ? "Correct!" : "Not quite"}
                  </span>
                  <Badge className="ml-auto text-[10px]" variant={picked === truthLabel ? "outline" : "outline"}>
                    Engine: {scoreText}
                  </Badge>
                </div>
                <p className="text-[11px] leading-relaxed text-cream/90">
                  {verdictLabel(truthLabel)} is the engine's verdict ({scoreText}).
                </p>
              </div>

              {explanation && (
                <div className="rounded-lg border border-gold/30 bg-gold/[0.03] p-3">
                  <p className="text-[10px] uppercase tracking-[0.1em] text-gold/70 mb-1">Why?</p>
                  <p className="text-[11px] leading-relaxed text-cream/90">{explanation}</p>
                </div>
              )}

              <div className="flex items-center justify-between text-[10.5px] text-muted">
                <span>Session: {correct} of {tried} correct</span>
                <span className={cn("font-semibold", streak > 0 ? "text-gold" : "text-muted")}>
                  {streak > 0 ? `🔥 Streak: ${streak}` : ""}
                </span>
              </div>
              <Button className="mt-2 w-full" size="sm" onClick={next}>
                Next Position
              </Button>
            </div>
          )}

          <div className="mt-4 rounded-xl border border-line/80 bg-surface p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Timer Mode</p>
              <Badge variant="outline">{currentModeLabel}</Badge>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {(["off", "30s", "60s"] as Array<"off" | "30s" | "60s">).map((m) => (
                <Button
                  key={m}
                  variant={timerMode === m ? "primary" : "outline"}
                  size="sm"
                  onClick={() => { setTimerMode(m); setShowModeSelect(false); }}
                >
                  {m === "off" ? "Untimed" : `${m} Challenge`}
                </Button>
              ))}
            </div>
            <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => setShowModeSelect(false)}>
              Done
            </Button>
          </div>

          <div className="mt-4 rounded-xl border border-line/80 bg-surface p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">Personal Records</p>
              <Trophy className="h-4 w-4 text-gold/70" />
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Best Score</p>
                <p className="font-display text-xl font-bold text-gold">{highScore}</p>
              </div>
              <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Longest Streak</p>
                <p className="font-display text-xl font-bold text-gold">{bestStreak}</p>
              </div>
              <div className="rounded-lg border border-line/60 bg-raised p-3 text-center">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Current Streak</p>
                <p className={cn("font-display text-xl font-bold", streak > 0 ? "text-gold" : "text-cream")}>{streak}</p>
              </div>
            </div>
          </div>
        </div>

        {(phaseRef.current === "idle" || phaseRef.current === "review") && (
          <div className="mt-3 flex gap-2">
            <Button className="flex-1" size="sm" onClick={phaseRef.current === "idle" ? () => setPhase("running") : next} disabled={phaseRef.current === "idle"}>
              {phaseRef.current === "idle" ? "Start" : "Next Position"}
            </Button>
            {phaseRef.current === "review" && (
              <Button size="sm" variant="outline" onClick={restart}>
                Restart
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}