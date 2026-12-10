"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Chess } from "chess.js";
import {
  BookOpen,
  Check,
  ChevronRight,
  Eye,
  GitBranch,
  Lightbulb,
  Loader2,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { Chessboard, type BoardMove } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Textarea } from "@/components/ui/field";
import { ProgressBar } from "@/components/ui/stat";
import { START_FEN } from "@/lib/chess-utils";
import { identifyOpening } from "@/lib/openings";
import { cn } from "@/lib/utils";
import {
  deleteLineAction,
  deleteRepertoireAction,
  recordRepertoirePracticeAction,
  saveLineAction,
} from "@/server/actions/repertoire-actions";

type StudioLine = {
  id: string;
  name: string;
  moves: string[];
  notes: string;
  openingName: string | null;
  eco: string | null;
  attempts: number;
  studiedMoves: number;
  correctMoves: number;
  lastPracticedAt: number | null;
};

type Step = {
  san: string;
  color: "white" | "black";
  from: string;
  to: string;
  fenBefore: string;
  fenAfter: string;
};

function timelineOf(sans: string[]): Step[] {
  const chess = new Chess();
  const steps: Step[] = [];
  for (const san of sans) {
    try {
      const move = chess.move(san);
      if (!move) break;
      steps.push({
        san: move.san,
        color: move.color === "w" ? "white" : "black",
        from: move.from,
        to: move.to,
        fenBefore: move.before,
        fenAfter: move.after,
      });
    } catch {
      break;
    }
  }
  return steps;
}

export function RepertoireStudio({
  repertoire,
  lines,
}: {
  repertoire: { id: string; name: string; color: "white" | "black"; description: string | null };
  lines: StudioLine[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"lines" | "practice">("lines");
  const [editingLineId, setEditingLineId] = useState<string | null>(null);
  const [moves, setMoves] = useState<string[]>([]);
  const [fen, setFen] = useState(START_FEN);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [deletePending, startDelete] = useTransition();
  const [practiceLineId, setPracticeLineId] = useState<string | null>(
    lines[0]?.id ?? null,
  );

  const detected = useMemo(() => {
    if (moves.length === 0) return null;
    return identifyOpening(moves);
  }, [moves]);

  const selectedPracticeLine = lines.find((line) => line.id === practiceLineId) ?? null;

  function loadLine(line: StudioLine) {
    setEditingLineId(line.id);
    setMoves(line.moves);
    setName(line.name);
    setNotes(line.notes);
    const steps = timelineOf(line.moves);
    setFen(steps[steps.length - 1]?.fenAfter ?? START_FEN);
    setLastMove(steps[steps.length - 1] ? { from: steps[steps.length - 1].from, to: steps[steps.length - 1].to } : null);
    setError(null);
    setMessage(null);
  }

  function newLine() {
    setEditingLineId(null);
    setMoves([]);
    setFen(START_FEN);
    setLastMove(null);
    setName("");
    setNotes("");
    setError(null);
    setMessage(null);
  }

  function playMove(move: BoardMove) {
    try {
      const chess = new Chess(fen);
      const played = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
      if (!played) return;
      setMoves((current) => [...current, played.san]);
      setFen(chess.fen());
      setLastMove({ from: move.from, to: move.to });
      setError(null);
    } catch {
      setError("That move is not legal in the current position.");
    }
  }

  function undo() {
    if (moves.length === 0) return;
    const next = moves.slice(0, -1);
    const steps = timelineOf(next);
    setMoves(next);
    setFen(steps[steps.length - 1]?.fenAfter ?? START_FEN);
    const last = steps[steps.length - 1];
    setLastMove(last ? { from: last.from, to: last.to } : null);
  }

  function saveLine() {
    setError(null);
    setMessage(null);
    if (moves.length === 0) {
      setError("Play at least one move on the board.");
      return;
    }
    startTransition(async () => {
      const result = await saveLineAction({
        lineId: editingLineId ?? undefined,
        repertoireId: repertoire.id,
        name,
        moves,
        notes,
      });
      if (!result.ok) {
        setError(result.error ?? "The line could not be saved.");
        return;
      }
      setEditingLineId(result.lineId ?? null);
      setMessage("Line saved.");
      router.refresh();
    });
  }

  function removeLine(line: StudioLine) {
    if (!window.confirm(`Delete "${line.name}"? This removes its practice history too.`)) return;
    startDelete(async () => {
      const result = await deleteLineAction(line.id);
      if (result.ok) {
        if (editingLineId === line.id) newLine();
        if (practiceLineId === line.id) setPracticeLineId(null);
        router.refresh();
      }
    });
  }

  function removeRepertoire() {
    if (!window.confirm(`Delete the entire repertoire "${repertoire.name}" and all its lines?`)) return;
    startDelete(async () => {
      const result = await deleteRepertoireAction(repertoire.id);
      if (result.ok) router.push("/repertoire");
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-lg border border-line/70 bg-[#0C0E11] p-1">
          {[
            { key: "lines", label: "Build lines", icon: GitBranch },
            { key: "practice", label: "Practise", icon: Play },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as "lines" | "practice")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11.5px] font-medium transition",
                tab === item.key ? "bg-gold text-[#17130A]" : "text-muted hover:text-cream",
              )}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          ))}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-negative/80 hover:text-negative"
          onClick={removeRepertoire}
          disabled={deletePending}
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete repertoire
        </Button>
      </div>

      {tab === "lines" ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="space-y-3">
            <div className="mx-auto w-full max-w-[600px]">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted">
                  {editingLineId ? "Editing saved line" : "New line"} ·{" "}
                  {repertoire.color === "white" ? "White" : "Black"} repertoire
                </span>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={undo} disabled={moves.length === 0}>
                    <Undo2 className="h-3.5 w-3.5" /> Undo
                  </Button>
                  <Button variant="ghost" size="sm" onClick={newLine}>
                    <Plus className="h-3.5 w-3.5" /> New
                  </Button>
                </div>
              </div>
              <Chessboard
                fen={fen}
                orientation={repertoire.color}
                interactive
                allowBothSides
                onMove={playMove}
                lastMove={lastMove}
                ariaLabel="Repertoire line board"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10.5px] text-muted">
                  {moves.length === 0 ? (
                    "Play the first move of the line. Both sides can be entered."
                  ) : (
                    <>
                      <span className="text-cream">{detected?.name ?? "Custom line"}</span>
                      {detected && detected.eco !== "—" ? ` · ${detected.eco}` : ""} ·{" "}
                      {Math.ceil(moves.length / 2)} moves
                    </>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMoves([]);
                    setFen(START_FEN);
                    setLastMove(null);
                  }}
                  className="inline-flex items-center gap-1 text-[10px] text-muted hover:text-cream"
                >
                  <RotateCcw className="h-3 w-3" /> Clear board
                </button>
              </div>
              {moves.length > 0 && (
                <div className="mt-2 max-h-[120px] overflow-y-auto rounded-lg border border-line/70 bg-[#0C0E11] px-3 py-2">
                  <div className="flex flex-wrap gap-x-2 gap-y-1 text-[11px]">
                    {moves.map((move, index) => (
                      <span
                        key={index}
                        className={cn(
                          "tabular-nums",
                          index === moves.length - 1 ? "text-gold-bright" : "text-cream/80",
                        )}
                      >
                        {index % 2 === 0 ? `${Math.floor(index / 2) + 1}.` : ""}
                        {move}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-line/80 bg-surface p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[12px] font-semibold text-cream">
                  {editingLineId ? "Edit line" : "Save this line"}
                </p>
                {detected && <Badge variant="gold">{detected.eco}</Badge>}
              </div>
              <div className="space-y-3">
                <Field
                  label="Line name"
                  htmlFor="line-name"
                  hint="Leave blank to use the recognised opening name."
                >
                  <Input
                    id="line-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder={detected?.name ?? "e.g. Najdorf — 6.Be3"}
                  />
                </Field>
                <Field label="Notes" htmlFor="line-notes" hint="Ideas, plans, traps to remember.">
                  <Textarea
                    id="line-notes"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Explain the point of the line in your own words…"
                    className="min-h-[110px]"
                  />
                </Field>
                {error && <p className="text-[11px] text-negative">{error}</p>}
                {message && <p className="text-[11px] text-positive">{message}</p>}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={saveLine} disabled={pending || moves.length === 0}>
                    {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    {editingLineId ? "Save changes" : "Save line"}
                  </Button>
                  {editingLineId && (
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={deletePending}
                      onClick={() => {
                        const line = lines.find((item) => item.id === editingLineId);
                        if (line) removeLine(line);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-line/80 bg-surface">
              <div className="flex items-center justify-between border-b border-line/60 px-4 py-3">
                <p className="text-[12px] font-semibold text-cream">
                  Lines <span className="ml-1 text-[10px] font-normal text-muted">{lines.length}</span>
                </p>
                <button
                  type="button"
                  onClick={newLine}
                  className="text-[10.5px] font-medium text-gold hover:text-gold-bright"
                >
                  + New line
                </button>
              </div>
              {lines.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <BookOpen className="mx-auto h-4 w-4 text-muted/40" />
                  <p className="mt-2 text-[11px] text-muted">
                    No lines saved yet. Play a sequence on the board and save it.
                  </p>
                </div>
              ) : (
                <div className="max-h-[330px] overflow-y-auto">
                  {lines.map((line) => {
                    const accuracy =
                      line.studiedMoves > 0 ? (line.correctMoves / line.studiedMoves) * 100 : null;
                    return (
                      <div
                        key={line.id}
                        className={cn(
                          "group flex items-start gap-2 border-b border-line/50 px-4 py-2.5 last:border-b-0",
                          editingLineId === line.id && "bg-gold/[0.045]",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => loadLine(line)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-[11.5px] font-medium text-cream group-hover:text-gold-bright">
                            {line.name}
                          </p>
                          <p className="mt-0.5 truncate text-[9.5px] text-muted/80">
                            {line.moves.length} plies
                            {accuracy !== null ? ` · ${Math.round(accuracy)}% practice accuracy` : " · not practised"}
                          </p>
                        </button>
                        <div className="flex shrink-0 gap-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setPracticeLineId(line.id);
                              setTab("practice");
                            }}
                            className="rounded p-1.5 text-muted/80 hover:bg-white/5 hover:text-gold"
                            title="Practise this line"
                          >
                            <Play className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeLine(line)}
                            className="rounded p-1.5 text-muted/40 hover:bg-white/5 hover:text-negative"
                            title="Delete line"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
          <div className="mx-auto w-full max-w-[600px]">
            {selectedPracticeLine ? (
              <PracticeLine
                key={selectedPracticeLine.id}
                line={selectedPracticeLine}
                color={repertoire.color}
                onRecorded={() => router.refresh()}
              />
            ) : (
              <div className="flex aspect-square w-full flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/40 p-6 text-center">
                <Play className="h-6 w-6 text-muted/40" />
                <p className="mt-3 text-[13px] font-medium text-cream">Choose a line to practise</p>
                <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-muted">
                  Practice mode plays the opponent&apos;s replies automatically and validates each
                  move you play against the saved line.
                </p>
              </div>
            )}
          </div>
          <div className="space-y-4">
            <div className="rounded-xl border border-line/80 bg-surface p-4">
              <p className="text-[12px] font-semibold text-cream">Your lines</p>
              <p className="mt-0.5 text-[10px] text-muted">
                Pick a line. Practice attempts are recorded per line.
              </p>
              <div className="mt-3 max-h-[420px] space-y-1.5 overflow-y-auto">
                {lines.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-line/80 px-3 py-6 text-center">
                    <p className="text-[11px] text-muted">
                      No lines yet. Add one in the Build lines tab first.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-2"
                      onClick={() => setTab("lines")}
                    >
                      Build a line
                    </Button>
                  </div>
                ) : (
                  lines.map((line) => {
                    const accuracy =
                      line.studiedMoves > 0 ? (line.correctMoves / line.studiedMoves) * 100 : null;
                    const active = line.id === practiceLineId;
                    return (
                      <button
                        key={line.id}
                        type="button"
                        onClick={() => setPracticeLineId(line.id)}
                        className={cn(
                          "w-full rounded-lg border px-3 py-2.5 text-left transition",
                          active
                            ? "border-gold/40 bg-gold/[0.06]"
                            : "border-line/60 bg-[#0C0E11] hover:border-line",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[11.5px] font-medium text-cream">
                            {line.name}
                          </span>
                          <ChevronRight
                            className={cn("h-3.5 w-3.5 shrink-0", active ? "text-gold" : "text-muted/40")}
                          />
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[9.5px] text-muted/80">
                          <span>{line.moves.length} plies</span>
                          <span>
                            {line.attempts > 0
                              ? `${line.attempts} attempt${line.attempts === 1 ? "" : "s"} · ${accuracy === null ? "—" : `${Math.round(accuracy)}%`}`
                              : "Not practised"}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
            <div className="rounded-xl border border-line/70 bg-[#0C0E11] p-4">
              <p className="flex items-center gap-1.5 text-[10.5px] font-medium text-cream">
                <Check className="h-3 w-3 text-positive" /> How scoring works
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted">
                A move counts as correct if it matches the saved line on your first attempt.
                Opponent moves are played for you. Accuracy is stored per line and shown on the
                repertoire page. It is a memory measure, not an engine score.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PracticeLine({
  line,
  color,
  onRecorded,
}: {
  line: StudioLine;
  color: "white" | "black";
  onRecorded: () => void;
}) {
  const timeline = useMemo(() => timelineOf(line.moves), [line.moves]);
  const totalUserMoves = useMemo(
    () => timeline.filter((step) => step.color === color).length,
    [timeline, color],
  );

  const [idx, setIdx] = useState(0);
  const [fen, setFen] = useState(START_FEN);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [status, setStatus] = useState<"playing" | "done">("playing");
  const [message, setMessage] = useState<string | null>(null);
  const [hint, setHint] = useState<string[]>([]);
  const [showSolution, setShowSolution] = useState(false);
  const wrongRef = useRef<Set<number>>(new Set());
  const [wrongCount, setWrongCount] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const recordedRef = useRef(false);

  const currentStep = timeline[idx];
  const userTurn = status === "playing" && currentStep?.color === color;
  const completedUserMoves = useMemo(
    () => timeline.slice(0, idx).filter((step) => step.color === color).length,
    [timeline, idx, color],
  );

  useEffect(() => {
    if (status !== "playing") return;
    if (idx >= timeline.length) {
      setStatus("done");
      return;
    }
    const step = timeline[idx];
    if (step.color === color) return;
    const timer = window.setTimeout(() => {
      setFen(step.fenAfter);
      setLastMove({ from: step.from, to: step.to });
      setIdx((current) => current + 1);
      setMessage(null);
      setShowSolution(false);
    }, 420);
    return () => window.clearTimeout(timer);
  }, [idx, status, timeline, color]);

  useEffect(() => {
    if (status !== "done" || recordedRef.current) return;
    recordedRef.current = true;
    const correct = Math.max(0, totalUserMoves - wrongRef.current.size);
    void recordRepertoirePracticeAction({
      lineId: line.id,
      totalMoves: totalUserMoves,
      correctMoves: correct,
    }).then(() => onRecorded());
  }, [status, totalUserMoves, line.id, onRecorded]);

  function onMove(move: BoardMove) {
    if (!userTurn || !currentStep) return;
    try {
      const chess = new Chess(fen);
      const played = chess.move({ from: move.from, to: move.to, promotion: move.promotion });
      if (!played) return;
      setAttempts((current) => current + 1);
      if (played.san === currentStep.san) {
        setFen(chess.fen());
        setLastMove({ from: played.from, to: played.to });
        setIdx((current) => current + 1);
        setMessage(null);
        setHint([]);
        setShowSolution(false);
      } else {
        wrongRef.current.add(idx);
        setWrongCount(wrongRef.current.size);
        setMessage(`"${played.san}" is not the saved move. Try again, or use a hint.`);
      }
    } catch {
      setMessage("That move could not be played.");
    }
  }

  function restart() {
    setIdx(0);
    setFen(START_FEN);
    setLastMove(null);
    setStatus("playing");
    setMessage(null);
    setHint([]);
    setShowSolution(false);
    wrongRef.current = new Set();
    setWrongCount(0);
    setAttempts(0);
    recordedRef.current = false;
  }

  const progress = totalUserMoves === 0 ? 100 : (completedUserMoves / totalUserMoves) * 100;
  // One metric everywhere: moves correct on the first try, out of your total moves.
  // (Matches what gets recorded and shown in the line header, e.g. 2 of 3 = 67%.)
  const wrongCompleted = [...wrongRef.current].filter((ply) => ply < idx).length;
  const correctFirstTry = Math.max(0, completedUserMoves - wrongCompleted);
  const accuracy = totalUserMoves === 0 ? null : (correctFirstTry / totalUserMoves) * 100;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[12.5px] font-medium text-cream">{line.name}</p>
          <p className="text-[10px] text-muted">
            {status === "done" ? "Line complete" : userTurn ? "Your move" : "Opponent is replying…"}
            {" · "}
            {completedUserMoves}/{totalUserMoves} of your moves
          </p>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setHint(currentStep ? [currentStep.from] : [])}
            disabled={!userTurn}
          >
            <Lightbulb className="h-3.5 w-3.5" /> Hint
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowSolution((value) => !value)}
            disabled={!userTurn}
          >
            <Eye className="h-3.5 w-3.5" /> {showSolution ? "Hide" : "Show"}
          </Button>
          <Button variant="ghost" size="sm" onClick={restart}>
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </Button>
        </div>
      </div>
      <Chessboard
        fen={fen}
        orientation={color}
        interactive={userTurn}
        onMove={onMove}
        lastMove={lastMove}
        hintSquares={hint}
        ariaLabel="Repertoire practice board"
      />
      <div className="mt-2">
        <ProgressBar value={progress} tone={status === "done" ? "positive" : "gold"} />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
          <span className="text-muted">
            {attempts} attempt{attempts === 1 ? "" : "s"}
            {wrongCount > 0 ? ` · ${wrongCount} move${wrongCount === 1 ? "" : "s"} needed retries` : ""}
          </span>
          {accuracy !== null && (completedUserMoves > 0 || wrongCount > 0) && (
            <span className={accuracy === 100 && status === "done" ? "text-positive" : "text-gold"}>
              {correctFirstTry} of {totalUserMoves} moves correct first try
            </span>
          )}
        </div>
        {message && (
          <p className="mt-2 flex items-start gap-1.5 rounded-md border border-negative/20 bg-negative/[0.05] px-2.5 py-1.5 text-[10.5px] text-negative">
            <X className="mt-0.5 h-3 w-3 shrink-0" /> {message}
          </p>
        )}
        {showSolution && currentStep && (
          <p className="mt-2 rounded-md border border-gold/20 bg-gold/[0.05] px-2.5 py-1.5 text-[10.5px] text-gold">
            The saved move here is <span className="font-semibold">{currentStep.san}</span>.
          </p>
        )}
        {status === "done" && (
          <div className="mt-3 rounded-lg border border-positive/25 bg-positive/[0.05] p-3">
            <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-positive">
              <Check className="h-3.5 w-3.5" /> Rehearsal recorded
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted">
              {totalUserMoves} of your moves, {Math.max(0, totalUserMoves - wrongRef.current.size)}{" "}
              correct on the first attempt. This attempt has been added to the line&apos;s practice
              history.
            </p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="secondary" onClick={restart}>
                <RotateCcw className="h-3.5 w-3.5" /> Again
              </Button>
            </div>
          </div>
        )}
      </div>
      {line.notes && (
        <div className="mt-3 rounded-lg border border-line/70 bg-surface p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            <Pencil className="h-3 w-3" /> Notes on this line
          </p>
          <p className="mt-1.5 whitespace-pre-wrap text-[11px] leading-relaxed text-cream/85">
            {line.notes}
          </p>
        </div>
      )}
    </div>
  );
}
