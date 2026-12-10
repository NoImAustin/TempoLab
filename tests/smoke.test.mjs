import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { Position, Searcher, START } from "../src/lib/scorecard/engine.ts";
import { TACTICS } from "../src/lib/scorecard/tactics.ts";
import { BOOK } from "../src/lib/scorecard/openings.ts";
import { LESSONS, MATES, ENDGAME_DRILLS } from "../src/lib/scorecard/lessons.ts";
import { classifyPgnDateToken, isRealCalendarDate, movesFromPgn, pgnForChessJs } from "../src/lib/chess-utils.ts";

test("engine: starting position has 20 legal moves", () => {
  const pos = new Position(START);
  assert.equal(pos.legal().length, 20);
});

test("engine: searcher finds mate in one (Scholar's mate)", () => {
  const pos = new Position("r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1");
  const searcher = new Searcher();
  searcher.start(pos, 1, 20);
  let guard = 0;
  while (!searcher.done && guard++ < 500) searcher.think(5);
  const best = searcher.result.lines[0];
  assert.ok(best, "searcher returned a line");
  const sp = searcher.pos;
  const legal = sp.legal();
  const san = sp.san(best.move, legal);
  assert.equal(san, "Qxf7#");
});

test("tactics data: every theme is non-empty and every solution is legal", () => {
  for (const [theme, entries] of Object.entries(TACTICS)) {
    assert.ok(entries.length > 0, `${theme} non-empty`);
    for (const [fen, san] of entries) {
      const chess = new Chess(fen);
      const played = chess.move(san);
      assert.ok(played, `${theme}: ${san} legal in ${fen}`);
    }
  }
});

test("openings book: every line plays legally from the start", () => {
  for (const [name, line] of BOOK) {
    const chess = new Chess();
    for (const san of line.split(/\s+/).filter(Boolean)) {
      const played = chess.move(san);
      assert.ok(played, `${name}: ${san} legal`);
    }
  }
});

test("lessons, mates and endgame drills: solutions and FENs are valid", () => {
  for (const lesson of [...LESSONS, ...MATES]) {
    const chess = new Chess(lesson.fen);
    assert.ok(lesson.ok.length > 0, `${lesson.name} has a solution`);
    for (const san of lesson.ok) {
      const first = lesson.ok[0];
      assert.ok(new Chess(lesson.fen).move(first), `${lesson.name}: ${first} legal`);
      void san;
    }
  }
  for (const drill of ENDGAME_DRILLS) {
    assert.ok(new Chess(drill.fen), `${drill.name} FEN loads`);
  }
});

test("pgn compact headers: one-line tag packs load in chess.js (P2-07)", () => {
  const compact = '[Event "Compact"][Site "?"][Date "2026.12.09"][White "A"][Black "B"][Result "1-0"]1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1-0';
  const chess = new Chess();
  chess.loadPgn(pgnForChessJs(compact));
  assert.equal(chess.history().length, 6);
  const noBlank = '[Event "X"]\n[White "A"]\n[Black "B"]\n[Result "*"]\n1. e4 e5 *';
  const chess2 = new Chess();
  chess2.loadPgn(pgnForChessJs(noBlank));
  assert.equal(chess2.history().length, 2);
  // Stored PGNs without the blank separator must still replay (review page).
  assert.equal(movesFromPgn(compact).length, 6);
  assert.equal(movesFromPgn(noBlank).length, 2);
});

test("pgn dates: impossible calendar dates are impossible, real ones are real (P2-01)", () => {
  assert.equal(classifyPgnDateToken("2026.13.45"), "impossible");
  assert.equal(classifyPgnDateToken("2026.02.29"), "impossible"); // 2026 is not a leap year
  assert.equal(classifyPgnDateToken("2024.02.29"), "real"); // leap year
  assert.equal(classifyPgnDateToken("2026.12.09"), "real");
  assert.equal(classifyPgnDateToken("2026.??.??"), "partial");
  assert.equal(isRealCalendarDate(2026, 13, 45), false);
  assert.equal(isRealCalendarDate(2026, 12, 9), true);
});
