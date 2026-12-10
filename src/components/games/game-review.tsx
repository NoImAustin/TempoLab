"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Copy,
  ExternalLink,
  FlipHorizontal2,
  Loader2,
  MessageSquarePlus,
  Save,
  Sparkles,
  StickyNote,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { Chessboard, type BoardMove } from "@/components/chess/chessboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { NOTE_CATEGORIES } from "@/lib/constants";
import { START_FEN } from "@/lib/chess-utils";
import { cn, timeAgo } from "@/lib/utils";
import {
  deleteGameAction,
  deleteMoveNoteAction,
  saveMoveNoteAction,
  setGameColorAction,
  updateGameMetaAction,
} from "@/server/actions/game-actions";

type ReviewMove = {
  san: string;
  fenBefore: string;
  fenAfter: string;
  from: string;
  to: string;
  color: "white" | "black";
};

type ReviewNote = {
  id: string;
  ply: number;
  san: string;
  category: string;
  content: string;
  updatedAt: number;
};

type Meta = {
  opening: string;
  event: string;
  notes: string;
  tags: string[];
  result: string;
  opponent: string;
  playerRating: number | null;
  opponentRating: number | null;
  termination: string | null;
  eco: string | null;
};

export function GameReview({
  gameId,
  moves,
  orientation: initialOrientation,
  playerColor,
  notes: initialNotes,
  meta,
  puzzles,
  pgn,
}: {
  gameId: string;
  moves: ReviewMove[];
  initialFen?: string;
  orientation: "white" | "black";
  playerColor: "white" | "black" | null;
  notes: ReviewNote[];
  meta: Meta;
  puzzles: Array<{ id: string; ply: number; fen: string; solutionSan: string; playedMove: string }>;
  pgn: string;
}) {
  const router = useRouter();
  const [ply, setPly] = useState(0);
  const [orientation, setOrientation] = useState<"white" | "black">(initialOrientation);
  const [notes, setNotes] = useState(initialNotes);
  const [noteId, setNoteId] = useState<string | null>(null);
  const [notePly, setNotePly] = useState<number | null>(null);
  const [category, setCategory] = useState("general");
  const [content, setContent] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedFen, setCopiedFen] = useState(false);
  const [fenCopyFailed, setFenCopyFailed] = useState<string | null>(null);
  const [metaOpen, setMetaOpen] = useState(false);
  const [metaState, setMetaState] = useState(meta);
  const [tagsText, setTagsText] = useState(meta.tags.join(", "));
  const [metaMessage, setMetaMessage] = useState<string | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [notePending, startNoteTransition] = useTransition();
  const [metaPending, startMetaTransition] = useTransition();
  const [colorPending, startColorTransition] = useTransition();

  const fen = ply === 0 ? START_FEN : moves[ply - 1]?.fenAfter ?? START_FEN;
  const lastMove = ply > 0 ? moves[ply - 1] : null;

  const currentNotes = useMemo(
    () => notes.filter((note) => note.ply === ply).sort((a, b) => b.updatedAt - a.updatedAt),
    [notes, ply],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setPly((current) => Math.max(0, current - 1));
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setPly((current) => Math.min(moves.length, current + 1));
      } else if (event.key === "Home") {
        event.preventDefault();
        setPly(0);
      } else if (event.key === "End") {
        event.preventDefault();
        setPly(moves.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moves.length]);

  function openNewNote() {
    if (ply < 1) {
      setNoteError("Step to a move before annotating a position.");
      return;
    }
    setNoteId(null);
    setNotePly(ply);
    setCategory("general");
    setContent("");
    setNoteError(null);
  }

  function openExistingNote(note: ReviewNote) {
    setPly(note.ply);
    setNoteId(note.id);
    setNotePly(note.ply);
    setCategory(note.category);
    setContent(note.content);
    setNoteError(null);
  }

  function saveNote() {
    if (!notePly) {
      setNoteError("Choose a move to annotate.");
      return;
    }
    startNoteTransition(async () => {
      const result = await saveMoveNoteAction({
        gameId,
        noteId: noteId ?? undefined,
        ply: notePly,
        category,
        content,
      });
      if (!result.ok) {
        setNoteError(result.error ?? "The note could not be saved.");
        return;
      }
      const activeId = result.noteId ?? noteId ?? crypto.randomUUID();
      const move = moves[notePly - 1];
      setNotes((current) => {
        const existing = current.find((note) => note.id === activeId);
        if (existing) {
          return current.map((note) =>
            note.id === activeId
              ? { ...note, content, category, updatedAt: Date.now() }
              : note,
          );
        }
        return [
          ...current,
          {
            id: activeId,
            ply: notePly,
            san: move?.san ?? "",
            category,
            content,
            updatedAt: Date.now(),
          },
        ];
      });
      setNoteId(activeId);
      setNoteError(null);
      router.refresh();
    });
  }

  function removeNote(id: string) {
    startNoteTransition(async () => {
      const result = await deleteMoveNoteAction(id);
      if (result.ok) {
        setNotes((current) => current.filter((note) => note.id !== id));
        if (noteId === id) {
          setNoteId(null);
          setContent("");
        }
        router.refresh();
      }
    });
  }

  function saveMeta() {
    startMetaTransition(async () => {
      const result = await updateGameMetaAction({
        gameId,
        opening: metaState.opening,
        event: metaState.event,
        notes: metaState.notes,
        tags: tagsText
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      });
      if (!result.ok) {
        setMetaError(result.error ?? "Could not save game details.");
        return;
      }
      setMetaError(null);
      setMetaMessage("Game details saved.");
      router.refresh();
    });
  }

  function changeColor(color: "white" | "black") {
    startColorTransition(async () => {
      const result = await setGameColorAction({ gameId, color });
      if (result.ok) {
        setOrientation(color);
        router.refresh();
      }
    });
  }

  function copyPgn() {
    navigator.clipboard
      .writeText(pgn)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => setCopied(false));
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-3">
        <div className="mx-auto w-full max-w-[680px]">
          <Chessboard
            fen={fen}
            orientation={orientation}
            lastMove={lastMove ? { from: lastMove.from, to: lastMove.to } : null}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => setPly(0)} aria-label="First move">
                <ChevronFirst className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPly((current) => Math.max(0, current - 1))}
                aria-label="Previous move"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPly((current) => Math.min(moves.length, current + 1))}
                aria-label="Next move"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPly(moves.length)}
                aria-label="Last move"
              >
                <ChevronLast className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOrientation((o) => (o === "white" ? "black" : "white"))}
                aria-label="Flip board"
              >
                <FlipHorizontal2 className="h-4 w-4" />
              </Button>
              <span className="ml-1 text-[10.5px] tabular-nums text-muted">
                {ply === 0 ? "Start" : `Move ${Math.ceil(ply / 2)}${ply % 2 === 0 ? "…" : ""}`}
                <span className="text-muted/40"> · </span>
                {ply}/{moves.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <a
                href={`https://lichess.org/analysis/${fen.replace(/ /g, "_")}`}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[10.5px] text-muted transition hover:bg-white/5 hover:text-cream"
              >
                <ExternalLink className="h-3 w-3" /> Analyse
              </a>
              <button
                type="button"
                onClick={copyPgn}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[10.5px] text-muted transition hover:bg-white/5 hover:text-cream"
              >
                <Copy className="h-3 w-3" /> {copied ? "Copied" : "PGN"}
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard
                    .writeText(fen)
                    .then(() => {
                      setFenCopyFailed(null);
                      setCopiedFen(true);
                      window.setTimeout(() => setCopiedFen(false), 1800);
                    })
                    .catch(() => {
                      setCopiedFen(false);
                      setFenCopyFailed(fen);
                    });
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[10.5px] text-muted transition hover:bg-white/5 hover:text-cream"
              >
                <Clipboard className="h-3 w-3" /> {copiedFen ? "Copied" : "FEN"}
              </button>
            </div>
          </div>
          {ply > 0 && (
            <div className="mt-1 text-center text-[11px] text-muted">
              {Math.ceil(ply / 2)}
              {ply % 2 === 0 ? ".…" : "."}{" "}
              <span className="font-medium text-cream">{lastMove?.san}</span> played by{" "}
              {lastMove?.color === "white" ? "White" : "Black"}
            </div>
          )}
          {fenCopyFailed && (
            <p className="mt-2 break-all rounded-md border border-negative/25 bg-negative/[0.06] px-2.5 py-1.5 text-center text-[10px] text-negative">
              Copy failed — here is the FEN to select manually: <span className="font-mono">{fenCopyFailed}</span>
            </p>
          )}
          <p className="mt-2 text-center text-[9.5px] text-muted/80">
            Use ← → to step through. Engine accuracy is not shown because no engine analysis has
            been run for this game.
          </p>
        </div>

        {!playerColor && (
          <div className="rounded-xl border border-gold/20 bg-gold/[0.04] p-4">
            <div className="flex items-start gap-2.5">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <div className="flex-1">
                <p className="text-[12px] font-medium text-cream">
                  Which side did you play in this game?
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  The result, opponent and weakness statistics need your colour. TempoLab could not
                  determine it from the headers.
                </p>
                <div className="mt-2.5 flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={colorPending}
                    onClick={() => changeColor("white")}
                  >
                    I played White
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={colorPending}
                    onClick={() => changeColor("black")}
                  >
                    I played Black
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line/70 bg-surface p-4">
            <p className="eyebrow mb-1.5">Game details</p>
            <p className="text-[13px] font-medium text-cream">{metaState.opening || "Opening not recorded"}</p>
            <p className="mt-1 text-[11px] text-muted">
              {metaState.event || "No event"} · {metaState.termination || "Termination unknown"}
            </p>
            <p className="mt-2 text-[11px] text-muted">
              You {meta.playerRating ?? "—"} vs {meta.opponentRating ?? "—"} ·{" "}
              {meta.result === "win" ? "Win" : meta.result === "loss" ? "Loss" : meta.result === "draw" ? "Draw" : "Unknown"}
            </p>
            {metaState.notes && (
              <div className="mt-2.5 border-t border-line/60 pt-2.5">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted/80">Game notes</p>
                <p className="mt-1 whitespace-pre-wrap text-[11px] leading-relaxed text-cream/85">{metaState.notes}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMetaOpen((open) => !open)}
              className="mt-2 text-[10.5px] font-medium text-gold hover:text-gold-bright"
            >
              {metaOpen ? "Close editor" : "Edit game details"}
            </button>
          </div>
          <div className="rounded-xl border border-line/70 bg-surface p-4">
            <p className="eyebrow mb-1.5">Analysis status</p>
            <p className="text-[13px] font-medium text-cream">Rules-verified review only</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Move legality is checked. Mate-in-one opportunities were scanned
              {puzzles.length > 0 ? ` and ${puzzles.length} was found` : ""}. Stockfish evaluation,
              accuracy and blunder classification are not available in this build.
            </p>
            <Link href="/puzzles" className="mt-2 inline-block text-[10.5px] font-medium text-gold hover:text-gold-bright">
              Puzzle training →
            </Link>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-line/80 bg-surface">
          <div className="flex items-center justify-between border-b border-line/60 px-4 py-3">
            <p className="text-[12px] font-semibold text-cream">Moves</p>
            <span className="text-[10px] tabular-nums text-muted/80">{moves.length} plies</span>
          </div>
          <div className="max-h-[242px] overflow-y-auto px-3 py-2">
            {moves.length === 0 ? (
              <p className="px-1 py-3 text-[11px] text-muted">No moves stored for this game.</p>
            ) : (
              <div className="grid grid-cols-[28px_1fr_1fr] gap-x-1 gap-y-0.5 text-[11.5px]">
                {Array.from({ length: Math.ceil(moves.length / 2) }).map((_, index) => {
                  const white = moves[index * 2];
                  const black = moves[index * 2 + 1];
                  return (
                    <div key={index} className="contents">
                      <span className="py-1 text-right tabular-nums text-muted/80">{index + 1}.</span>
                      {[white, black].map((move, offset) =>
                        move ? (
                          <button
                            key={offset}
                            type="button"
                            onClick={() => setPly(index * 2 + offset + 1)}
                            className={cn(
                              "rounded px-1.5 py-1 text-left font-medium transition",
                              ply === index * 2 + offset + 1
                                ? "bg-gold/15 text-gold-bright"
                                : "text-cream/90 hover:bg-white/[0.05]",
                            )}
                          >
                            {move.san}
                            {notes.some((note) => note.ply === index * 2 + offset + 1) && (
                              <span className="ml-1 inline-block h-1 w-1 rounded-full bg-gold align-middle" />
                            )}
                          </button>
                        ) : (
                          <span key={offset} />
                        ),
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {metaOpen && (
          <div className="rounded-xl border border-line/80 bg-surface p-4">
            <p className="mb-3 text-[12px] font-semibold text-cream">Edit game details</p>
            <div className="space-y-3">
              <Field label="Opening" htmlFor="game-opening" hint={`${metaState.opening.length}/120 characters`}>
                <Input
                  id="game-opening"
                  maxLength={120}
                  value={metaState.opening}
                  onChange={(event) => setMetaState((s) => ({ ...s, opening: event.target.value }))}
                  placeholder="e.g. Sicilian Defense: Najdorf"
                />
              </Field>
              <Field label="Event" htmlFor="game-event" hint={`${metaState.event.length}/160 characters`}>
                <Input
                  id="game-event"
                  maxLength={160}
                  value={metaState.event}
                  onChange={(event) => setMetaState((s) => ({ ...s, event: event.target.value }))}
                  placeholder="Club night, tournament, online…"
                />
              </Field>
              <Field label="Tags" htmlFor="game-tags" hint="Comma separated, up to 12 tags, each up to 30 characters — longer tags are ignored.">
                <Input
                  id="game-tags"
                  value={tagsText}
                  onChange={(event) => setTagsText(event.target.value)}
                  placeholder="e.g. calculation, time-trouble"
                />
              </Field>
              <Field label="Game notes" htmlFor="game-notes">
                <Textarea
                  id="game-notes"
                  value={metaState.notes}
                  onChange={(event) => setMetaState((s) => ({ ...s, notes: event.target.value }))}
                  placeholder="Overall impressions, opening ideas, what to remember…"
                  className="min-h-[90px]"
                />
              </Field>
              {metaError && <p className="text-[11px] text-negative">{metaError}</p>}
              {metaMessage && <p className="text-[11px] text-positive">{metaMessage}</p>}
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={saveMeta} disabled={metaPending}>
                  {metaPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Save details
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setMetaOpen(false)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-line/80 bg-surface">
          <div className="flex items-center justify-between border-b border-line/60 px-4 py-3">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-cream">
              <StickyNote className="h-3.5 w-3.5 text-gold" /> Position notes
            </p>
            <Button variant="ghost" size="sm" onClick={openNewNote} className="h-7 px-2 text-[10.5px]">
              <MessageSquarePlus className="h-3.5 w-3.5" /> Add note
            </Button>
          </div>
          <div className="p-4">
            {notePly !== null ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-[10.5px] text-muted">
                    {noteId ? "Editing note at" : "New note at"} move {Math.ceil(notePly / 2)}
                    {notePly % 2 === 0 ? "…" : "."} ({moves[notePly - 1]?.san})
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setNotePly(null);
                      setNoteId(null);
                      setContent("");
                    }}
                    className="text-[10px] text-muted/80 hover:text-cream"
                  >
                    cancel
                  </button>
                </div>
                <Field label="Category" htmlFor="note-category">
                  <Select
                    id="note-category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                  >
                    {NOTE_CATEGORIES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Textarea
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="What happened here? What were you thinking? What should you remember?"
                  className="min-h-[96px]"
                />
                {noteError && <p className="text-[11px] text-negative">{noteError}</p>}
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={saveNote} disabled={notePending}>
                    {notePending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    Save note
                  </Button>
                  {noteId && (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => removeNote(noteId)}
                      disabled={notePending}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </Button>
                  )}
                </div>
              </div>
            ) : currentNotes.length > 0 ? (
              <div className="space-y-2">
                {currentNotes.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => openExistingNote(note)}
                    className="w-full rounded-lg border border-line/70 bg-[#0C0E11] p-3 text-left transition hover:border-gold/25"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="gold" className="px-1.5 py-0 text-[9px]">
                        {NOTE_CATEGORIES.find((c) => c.value === note.category)?.label ?? note.category}
                      </Badge>
                      <span className="text-[9.5px] text-muted/80">{timeAgo(note.updatedAt)}</span>
                    </div>
                    <p className="mt-1.5 line-clamp-3 text-[11.5px] leading-relaxed text-cream/90">
                      {note.content}
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-line/80 px-3 py-6 text-center">
                <StickyNote className="mx-auto h-4 w-4 text-muted/80" />
                <p className="mt-2 text-[11px] text-muted">
                  {ply === 0
                    ? "Step to a move, then add a note about the position."
                    : "No notes on this position yet."}
                </p>
              </div>
            )}
          </div>
        </div>

        {notes.length > 0 && (
          <div className="rounded-xl border border-line/80 bg-surface p-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              All annotations ({notes.length})
            </p>
            <div className="max-h-[180px] space-y-1 overflow-y-auto">
              {[...notes]
                .sort((a, b) => a.ply - b.ply)
                .map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => openExistingNote(note)}
                    className="flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-[11px] transition hover:bg-white/[0.04]"
                  >
                    <span className="w-10 shrink-0 text-right tabular-nums text-muted/80">
                      {Math.ceil(note.ply / 2)}{note.ply % 2 === 0 ? "…" : "."} {note.san}
                    </span>
                    <span className="truncate text-cream/80">{note.content}</span>
                  </button>
                ))}
            </div>
          </div>
        )}

        {puzzles.length > 0 && (
          <div className="rounded-xl border border-gold/20 bg-gold/[0.035] p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-gold">
              <Sparkles className="h-3.5 w-3.5" /> Verified training positions
            </p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
              A legal mate-in-one was available in these positions. They are queued in Puzzle
              Training.
            </p>
            <div className="mt-2.5 space-y-1">
              {puzzles.map((puzzle) => (
                <button
                  key={puzzle.id}
                  type="button"
                  onClick={() => setPly(Math.max(0, puzzle.ply - 1))}
                  className="flex w-full items-center justify-between gap-2 rounded-md border border-line/60 bg-[#0C0E11] px-2.5 py-1.5 text-left text-[10.5px] transition hover:border-gold/30"
                >
                  <span className="text-cream">Move {Math.ceil(puzzle.ply / 2)} · {puzzle.playedMove} played</span>
                  <span className="text-positive">{puzzle.solutionSan}</span>
                </button>
              ))}
            </div>
            <Link href="/puzzles" className="mt-2.5 inline-block text-[10.5px] font-medium text-gold hover:text-gold-bright">
              Practise these positions →
            </Link>
          </div>
        )}

        <div className="rounded-xl border border-line/80 bg-surface p-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            Game actions
          </p>
          <div className="flex flex-wrap gap-2">
            {playerColor && (
              <Button
                variant="secondary"
                size="sm"
                disabled={colorPending}
                onClick={() => changeColor(playerColor === "white" ? "black" : "white")}
              >
                Switch to {playerColor === "white" ? "Black" : "White"}
              </Button>
            )}
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (window.confirm("Delete this game and its notes and puzzles? This cannot be undone.")) {
                  void deleteGameAction(gameId).then((res) => {
                    if (res.ok) router.push("/games");
                    else window.alert(res.error ?? "This game could not be deleted.");
                  });
                }
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete game
            </Button>
          </div>
          <p className="mt-2 text-[9.5px] leading-relaxed text-muted/80">
            Deleting a game also removes its move notes, generated puzzles and puzzle attempts for
            that game.
          </p>
        </div>
      </div>
    </div>
  );
}
