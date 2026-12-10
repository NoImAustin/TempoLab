"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Chess } from "chess.js";
import {
  AlertCircle,
  Check,
  FileUp,
  Loader2,
  RotateCcw,
  Save,
  ShieldCheck,
  UploadCloud,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Chessboard, type BoardMove } from "@/components/chess/chessboard";
import { START_FEN } from "@/lib/chess-utils";
import { cn } from "@/lib/utils";
import {
  importPgnAction,
  previewPgnAction,
  type ImportResultState,
} from "@/server/actions/sync-actions";
import { createManualGameAction } from "@/server/actions/manual-actions";

type Preview = Awaited<ReturnType<typeof previewPgnAction>>;

export function ImportPanel({
  initialTab = "pgn",
  defaultName,
}: {
  initialTab?: string;
  defaultName: string;
}) {
  const [tab, setTab] = useState(initialTab === "manual" ? "manual" : "pgn");

  return (
    <div className="rounded-xl border border-line/80 bg-surface">
      <div className="flex border-b border-line/60">
        {[
          { key: "pgn", label: "PGN import", icon: FileUp },
          { key: "manual", label: "Record a game", icon: ShieldCheck },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              "flex items-center gap-2 border-b-2 px-4 py-3 text-[12px] font-medium transition",
              tab === item.key
                ? "border-gold text-cream"
                : "border-transparent text-muted hover:text-cream",
            )}
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </button>
        ))}
      </div>
      <div className="p-4 sm:p-5">
        {tab === "pgn" ? <PgnImportPanel /> : <ManualGamePanel defaultName={defaultName} />}
      </div>
    </div>
  );
}

function PgnImportPanel() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [playerColor, setPlayerColor] = useState<"auto" | "white" | "black">("auto");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState<ImportResultState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewPending, startPreview] = useTransition();
  const [importPending, startImport] = useTransition();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Always validate/import what is visibly in the textarea, even if state lagged a render.
  const currentText = () => textareaRef.current?.value ?? text;

  function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setPreview(null);
    if (file.size > 8_000_000) {
      setError("That file is larger than 8 MB. Split it into smaller PGN files.");
      return;
    }
    file.text().then((value) => {
      setText(value);
      setFileName(file.name);
    });
  }

  function runPreview() {
    setError(null);
    setResult(null);
    startPreview(async () => {
      const outcome = await previewPgnAction(currentText());
      setPreview(outcome);
      if (!outcome.ok) setError(outcome.error ?? "The PGN could not be read.");
    });
  }

  function runImport() {
    setError(null);
    startImport(async () => {
      const outcome = await importPgnAction({ text: currentText(), playerColor });
      setResult(outcome);
      if (outcome.imported && outcome.imported > 0) {
        setPreview(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[12.5px] font-medium text-cream">Paste PGN or choose a file</p>
            <p className="mt-0.5 text-[10.5px] text-muted">
              Multi-game PGN databases are supported. Up to 500 games per import, 8 MB per file.
            </p>
          </div>
          <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-raised px-2.5 text-[11px] font-medium text-cream transition hover:border-white/20">
            <FileUp className="h-3.5 w-3.5" />
            Choose .pgn
            <input
              type="file"
              accept=".pgn,.txt,application/x-chess-pgn,text/plain"
              className="sr-only"
              onChange={(event) => handleFile(event.target.files?.[0])}
            />
          </label>
        </div>
        <Textarea
          ref={textareaRef}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setPreview(null);
            setResult(null);
            setError(null);
          }}
          onBlur={() => {
            if (currentText().trim()) runPreview();
          }}
          placeholder={`[Event "Club Championship"]\n[Site "?"]\n[Date "2026.03.14"]\n[White "You"]\n[Black "Opponent"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 ... 1-0`}
          className="min-h-[260px] font-mono text-[11px] leading-relaxed"
          spellCheck={false}
        />
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Which side did you play?" htmlFor="pgn-color" className="w-[190px]">
            <Select
              id="pgn-color"
              value={playerColor}
              onChange={(event) => setPlayerColor(event.target.value as typeof playerColor)}
            >
              <option value="auto">Detect automatically</option>
              <option value="white">I played White</option>
              <option value="black">I played Black</option>
            </Select>
          </Field>
          <Button
            variant="secondary"
            onClick={runPreview}
            disabled={previewPending || !text.trim()}
          >
            {previewPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Validate &amp; preview
          </Button>
          <Button onClick={runImport} disabled={importPending || !text.trim()}>
            {importPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
            {importPending ? "Importing…" : "Import games"}
          </Button>
        </div>
        {fileName && (
          <p className="text-[10.5px] text-muted">
            Loaded <span className="text-cream">{fileName}</span> ({Math.round(text.length / 1024)} KB)
          </p>
        )}
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-negative/25 bg-negative/[0.06] px-3 py-2.5 text-[11.5px] text-negative">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </div>
        )}
        {result && (
          <div
            className={cn(
              "rounded-lg border px-3 py-3 text-[11.5px]",
              result.ok
                ? "border-positive/25 bg-positive/[0.06] text-positive"
                : "border-negative/25 bg-negative/[0.06] text-negative",
            )}
          >
            <p className="flex items-center gap-1.5 font-medium">
              {result.ok ? <Check className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
              {result.message}
            </p>
            {(result.imported !== undefined || result.duplicates !== undefined) && (
              <p className="mt-1 text-[10.5px] text-muted">
                Found {result.found ?? 0} · imported {result.imported ?? 0} · duplicates{" "}
                {result.duplicates ?? 0} · failed {result.failed ?? 0}
              </p>
            )}
            {result.errors && result.errors.length > 0 && (
              <ul className="mt-1.5 space-y-1 text-[10.5px] text-negative/90">
                {result.errors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {preview && preview.ok && (
          <div className="rounded-lg border border-line/70 bg-[#0C0E11] p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="gold">{preview.total} games detected</Badge>
              <Badge variant="positive">{preview.valid} valid</Badge>
              {preview.invalid > 0 && <Badge variant="negative">{preview.invalid} invalid</Badge>}
              {preview.total > preview.games.length && (
                <span className="text-[10px] text-muted">
                  showing first {preview.games.length}
                </span>
              )}
            </div>
            <div className="mt-2 max-h-[250px] overflow-y-auto">
              <table className="w-full text-left text-[10.5px]">
                <thead className="sticky top-0 bg-[#0C0E11] text-[9px] uppercase tracking-[0.1em] text-muted/80">
                  <tr>
                    <th className="py-1 pr-2">White</th>
                    <th className="py-1 pr-2">Black</th>
                    <th className="py-1 pr-2">Result</th>
                    <th className="py-1 pr-2">Date</th>
                    <th className="py-1 pr-2">Moves</th>
                    <th className="py-1">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.games.map((game, index) => (
                    <tr key={index} className="border-t border-line/40">
                      <td className="max-w-[110px] truncate py-1 pr-2 text-cream">{game.white}</td>
                      <td className="max-w-[110px] truncate py-1 pr-2 text-cream">{game.black}</td>
                      <td className="py-1 pr-2 tabular-nums text-muted">{game.result}</td>
                      <td className="py-1 pr-2 text-muted">{game.date ?? "—"}</td>
                      <td className="py-1 pr-2 tabular-nums text-muted">{game.moveCount}</td>
                      <td className="py-1">
                        {game.error ? (
                          <span className="text-negative" title={game.error}>
                            invalid
                          </span>
                        ) : (
                          <span className="text-positive">ok</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {preview.games.some((game) => game.error) && (
              <ul className="mt-2 space-y-1 text-[10.5px] leading-relaxed text-negative">
                {preview.games.map((game, index) =>
                  game.error ? (
                    <li key={index}>
                      Game {index + 1} ({game.white} vs {game.black}): {game.error}
                    </li>
                  ) : null,
                )}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="rounded-lg border border-line/70 bg-[#0C0E11] p-3.5">
          <p className="text-[11px] font-semibold text-cream">How duplicates are handled</p>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
            Each game is fingerprinted from its players, date, result, event, site and moves. A
            platform game ID is also stored where available. Re-importing the same game — even
            through a different route — is skipped rather than duplicated.
          </p>
        </div>
        <div className="rounded-lg border border-line/70 bg-[#0C0E11] p-3.5">
          <p className="text-[11px] font-semibold text-cream">Colour detection</p>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
            Automatic detection compares the White/Black headers against your display name and any
            saved Chess.com or Lichess usernames. If it cannot tell, games are imported without a
            colour and flagged for you to set in the review screen.
          </p>
        </div>
        <div className="rounded-lg border border-line/70 bg-[#0C0E11] p-3.5">
          <p className="text-[11px] font-semibold text-cream">What is verified</p>
          <ul className="mt-1.5 space-y-1 text-[10.5px] leading-relaxed text-muted">
            <li className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-positive" /> Every move is replayed with chess.js.</li>
            <li className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-positive" /> Illegal games are rejected with an error.</li>
            <li className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-positive" /> Mate-in-one chances are scanned for up to 60 games per import.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function ManualGamePanel({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const [white, setWhite] = useState(defaultName);
  const [black, setBlack] = useState("");
  const [playerColor, setPlayerColor] = useState<"white" | "black">("white");
  const [result, setResult] = useState<"win" | "loss" | "draw">("win");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [event, setEvent] = useState("Club game");
  const [timeControl, setTimeControl] = useState("");
  const [notes, setNotes] = useState("");
  const [moves, setMoves] = useState<string[]>([]);
  const [fen, setFen] = useState(START_FEN);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const history = (() => {
    try {
      const chess = new Chess();
      for (const move of moves) chess.move(move);
      return chess.history({ verbose: true });
    } catch {
      return [];
    }
  })();

  const turn = (() => {
    try {
      return new Chess(fen).turn();
    } catch {
      return "w";
    }
  })();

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
    const chess = new Chess();
    for (const move of next) chess.move(move);
    setMoves(next);
    setFen(chess.fen());
    const prior = chess.history({ verbose: true });
    const last = prior[prior.length - 1];
    setLastMove(last ? { from: last.from, to: last.to } : null);
  }

  function reset() {
    setMoves([]);
    setFen(START_FEN);
    setLastMove(null);
    setError(null);
  }

  function save() {
    setError(null);
    startTransition(async () => {
      const outcome = await createManualGameAction({
        white,
        black,
        playerColor,
        result,
        date,
        event,
        timeControl,
        notes,
        moves,
      });
      if (!outcome.ok) {
        setError(outcome.error ?? "The game could not be saved.");
        return;
      }
      router.push(`/games/${outcome.gameId}`);
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="mx-auto w-full max-w-[680px]">
        <Chessboard
          fen={fen}
          orientation={playerColor}
          interactive
          allowBothSides
          onMove={playMove}
          lastMove={lastMove}
          ariaLabel="Manual game entry board"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[10.5px] text-muted">
            <span className="font-medium text-cream">{turn === "w" ? "White" : "Black"}</span> to
            move · {moves.length} plies
          </span>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={undo} disabled={moves.length === 0}>
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </Button>
            <Button variant="ghost" size="sm" onClick={reset} disabled={moves.length === 0}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          </div>
        </div>
        <div className="mt-2 max-h-[110px] overflow-y-auto rounded-lg border border-line/70 bg-[#0C0E11] px-3 py-2">
          {history.length === 0 ? (
            <p className="py-2 text-[10.5px] text-muted/80">
              Click pieces to record the game. Both sides can be played from this board.
            </p>
          ) : (
            <div className="grid grid-cols-[30px_1fr_1fr] gap-x-2 gap-y-0.5 text-[11px]">
              {Array.from({ length: Math.ceil(history.length / 2) }).map((_, index) => (
                <div key={index} className="contents">
                  <span className="py-0.5 text-right tabular-nums text-muted/80">{index + 1}.</span>
                  <span className="py-0.5 text-cream">{history[index * 2]?.san}</span>
                  <span className="py-0.5 text-cream">{history[index * 2 + 1]?.san ?? ""}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <Field label="White" htmlFor="manual-white">
            <Input id="manual-white" value={white} onChange={(event) => setWhite(event.target.value)} />
          </Field>
          <Field label="Black" htmlFor="manual-black">
            <Input
              id="manual-black"
              value={black}
              onChange={(event) => setBlack(event.target.value)}
              placeholder="Opponent"
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="You played" htmlFor="manual-color">
            <Select
              id="manual-color"
              value={playerColor}
              onChange={(event) => setPlayerColor(event.target.value as "white" | "black")}
            >
              <option value="white">White</option>
              <option value="black">Black</option>
            </Select>
          </Field>
          <Field label="Your result" htmlFor="manual-result">
            <Select
              id="manual-result"
              value={result}
              onChange={(event) => setResult(event.target.value as "win" | "loss" | "draw")}
            >
              <option value="win">Win</option>
              <option value="loss">Loss</option>
              <option value="draw">Draw</option>
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Date" htmlFor="manual-date">
            <Input
              id="manual-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </Field>
          <Field label="Time control" htmlFor="manual-time" hint="Optional, e.g. 90+30">
            <Input
              id="manual-time"
              value={timeControl}
              onChange={(event) => setTimeControl(event.target.value)}
              placeholder="90+30"
            />
          </Field>
        </div>
        <Field label="Event" htmlFor="manual-event">
          <Input id="manual-event" value={event} onChange={(event) => setEvent(event.target.value)} />
        </Field>
        <Field label="Notes" htmlFor="manual-notes" hint="Saved to the game's notes on the review page.">
          <Textarea
            id="manual-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Opening, context, what happened…"
            className="min-h-[70px]"
          />
        </Field>
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-negative/25 bg-negative/[0.06] px-3 py-2 text-[11px] text-negative">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </div>
        )}
        <Button className="w-full" onClick={save} disabled={pending || moves.length === 0}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {pending ? "Saving game…" : "Save game to journal"}
        </Button>
        <p className="text-[9.5px] leading-relaxed text-muted/80">
          Manual entries use the same journal and duplicate detection as imports. The moves are
          replayed and validated on the server before saving.
        </p>
      </div>
    </div>
  );
}
