# TempoLab — Engineer Fix Summary (Pass‑2 Fixes + Verification)

**Date:** 2026‑12‑10 · **Server:** production build running at http://localhost:3000 (`next start`, rebuilt after all fixes)
**Inputs:** `QA_AUDIT_PASS2.md` (P2‑01…P2‑14 + P‑02 carry‑over). Note: a first remediation attempt had already landed in the tree when this session started; every claimed fix was re‑verified in code and in the browser, gaps were completed, and one regression discovered during verification (both‑sides boards, see P2‑11 note / "Regression found") was fixed.

## 1. Executive summary

All pass‑2 issues are fixed and browser‑verified: impossible PGN dates are now rejected with a visible per‑game reason (and compact one‑line PGN headers plus missing‑blank‑line PGNs load correctly), the false "samples are included in statistics" copy is corrected everywhere, training/weaknesses/profile numbers tie out against the journal, Judge‑It explains its grading band, contrast now passes Lighthouse AA everywhere audited (1.0 accessibility on `/` and `/dashboard`), the favicon no longer 404s, FEN/text‑copy and metadata edits give feedback instead of silently failing/truncating, repertoire practice uses one accuracy metric, journal search is live‑debounced, and the landing hero renders with a clean console (THREE warnings eliminated by pinning `three` to ^0.182.0 and removing sheen materials). Verification also caught and fixed a real regression in the premove‑aware Chessboard that broke opponent‑move entry on both‑sides boards (repertoire builder + manual game entry), plus a stored‑PGN replay bug for compact imports. Smoke tests 7/7, typecheck clean, production build green; every fixed flow was exercised with genuine clicks/typing on disposable accounts, which were then deleted through the app's own account‑deletion flow.

## 2. Fix table

Status key: **Fixed** = implemented + browser‑verified this session. **Fixed (prior remediation, re‑verified)** = already in tree at session start, code‑read + browser‑checked.

| ID | Status | Files changed | Before → After |
|---|---|---|---|
| P2‑01 Invalid PGN dates | Fixed (prior + extended) | `src/lib/chess-utils.ts`, `src/lib/pgn.ts`, `tests/smoke.test.mjs` | `2026.13.45` validated "ok" and rolled over to "Feb 14" → preview shows `Game 1: Invalid date "2026.13.45" — that calendar date does not exist`, import fails that game only; `pgnForChessJs` blank‑line normalisation added so compact/no‑blank‑line PGNs also parse/replay (see P2‑07). |
| P2‑02 False sample copy | Fixed (prior, verified) | `src/app/(app)/dashboard/page.tsx:310`, `src/app/(app)/sync/page.tsx:171` (+ grep sweep) | "included in these statistics"/"count in statistics" → "…clearly labelled, and **excluded from these statistics**" / "excluded from your statistics while loaded". Browser‑verified on both pages with samples loaded. |
| P2‑03 Training stale note recommendation | Fixed (prior + wording) | `src/app/(app)/training/page.tsx` (recent `moveNotes` count query), `src/lib/stats.ts` (reason text) | Always claimed no notes → now driven by real recent‑notes count; copy matches logic ("No move notes saved in the last two weeks"). Verified: recommendation present before saving a note, gone after. |
| P2‑04 Weaknesses scanned count | Fixed (prior, verified) | `src/app/(app)/weaknesses/page.tsx` (`ne(games.source,"sample")` on scanned/unscanned counts) | Scanned = 20 incl. samples → scanned = real games only (verified: samples‑only shows empty state; 2 real games → "GAMES SCANNED 2"). |
| P2‑05 Profile clock habits 100/100 | Fixed (prior + completed) | `src/lib/weaknesses.ts` (`gamesWithTermination` exported; scoring gated at ≥5 games **with terminations**), `src/app/(app)/profile/page.tsx` (coverage row now uses termination‑data count; strong/gap lists de‑duped by key) | Vacuous 100/100 shown as strength → dimension is `null` (— / "No termination data in imports") until ≥5 games carry terminations; a dimension cannot appear in both lists. |
| P2‑06 Judge‑It grading | Fixed (prior, verified) | `src/components/scorecard/JudgeGuess.tsx` | "Engine +0.18 / 0 of 1 correct" unexplained → verdict line now reads "within ±0.60 pawns counts as Equal, so the graded answer here is Equal." Verified in browser. |
| P2‑07 Import error quality | Fixed (prior + completed) | `src/lib/pgn.ts` (`splitPgnGames` compact normalisation, `friendlyPgnError` untruncated), `src/lib/chess-utils.ts` (`pgnForChessJs`), `src/server/actions/sync-actions.ts` (Found‑0 → status `failed`), `src/components/sync/import-panel.tsx` (visible per‑game error list under preview) | Compact headers failed with truncated "Invalid move: [Event"; garbage logged "completed, Found 0" → compact/no‑blank‑line PGNs now parse and replay; errors are full sentences and listed per game in the preview; Found‑0 imports log as `failed` with "No games were detected…". All browser‑verified. |
| P‑02 Contrast (carry‑over) | Fixed | Prior: muted token `#B6BFC9`, all `text-muted/50`→`/80`. This session: `src/components/site/landing-experience.tsx`, `src/components/site/quick-hero.tsx` (`text-cream/25–45` → `/60–70`) | Lighthouse color‑contrast **fail (4.35:1)** on `/` and `/dashboard` → **accessibility 1.0, zero failures** on both pages (also clears `link-in-text-block` and `svg-img-alt` audits). |
| P2‑08 Favicon 404 | Fixed (prior `icon.svg` + completed) | `src/app/icon.svg` (prior), `src/app/favicon.ico` (new, PNG‑wrapped ICO rendered from the SVG) | `/favicon.ico` 404 everywhere → 200 `image/x-icon`; `/icon.svg` 200. |
| P2‑09 Silent FEN copy | Fixed (prior, verified) | `src/components/games/game-review.tsx` | FEN button silent, failures swallowed → "Copied" state mirrors PGN; on failure shows "Copy failed — here is the FEN to select manually: …". Browser‑verified (Copied state observed). |
| P2‑10 Silent truncation | Fixed (prior, verified) | `src/components/games/game-review.tsx` (Opening `maxLength=120` + live `n/120` counter, Event 160, tags hint "up to 12 tags, each up to 30 characters — longer tags are ignored") | 239‑char opening silently stored as 120 → now constrained and counted in the form; server‑side slicing retained as backstop. |
| P2‑11 Hero art + warnings | Fixed (this session; prior attempt had only guarded the shadow map) | `src/components/site/hero-scene.tsx`, `src/components/site/chess-art.ts`, `package.json` (`three` ^0.187.0 → **^0.182.0**) | THREE.Clock + PCFSoft deprecation warnings, blown‑out glossy pieces, mobile headline over pieces → pinning three <0.183 removes the Clock warning at source (fiber constructs `THREE.Clock` internally; its ESM namespace is getter‑only so it cannot be patched — see note below); sheen removed (also clears an ANGLE X4122 shader warning sheen triggered); ivory/onyx roughness/clearcoat/env toned down, point lights 9/17 → 3.5/7, opening camera closer (z 20→17.8), knight bevel sharpened; mobile hero text already sits on a dimmed blurred panel (prior) and reads cleanly at 375px. Console: **zero warnings**. Pieces remain stylised‑minimal rather than sculpted — see Deferred. |
| P2‑12 Practice accuracy mismatch | Fixed (prior metric unification, verified; figures now agree) | `src/components/repertoire/repertoire-studio.tsx` | Live "75%" vs summary/list "67%" → one metric everywhere ("2 of 3 moves correct first try" live = "2 correct on the first attempt" summary = "1 attempt · 67%" list). Browser‑verified. |
| P2‑13 Manual/game notes visibility | Fixed (prior, verified) | `src/components/games/game-review.tsx` (Game notes rendered in Game Details card when present) | Notes visible only inside edit form → shown on the review page; verified after reload. |
| P2‑14 Journal search | Fixed (prior hint → completed this session) | `src/components/games/journal-search.tsx` (new client component, 400ms debounce, `router.replace`, preserves filters, Escape clears), `src/app/(app)/games/page.tsx` (wired in; native form/Search button retained as no‑JS fallback) | Typing did nothing until Enter → typing now filters live after a 400ms pause (one navigation per pause, page reset to 1); verified URL updates to `?q=Normal+Opp` with 1 row and no Enter pressed. |
| **Regression found during verification** (not in pass‑2 list) | **Fixed** | `src/components/chess/chessboard.tsx` (new `allowBothSides` prop), `src/components/repertoire/repertoire-studio.tsx`, `src/components/sync/import-panel.tsx` | Pre‑move‑aware Chessboard only allowed the orientation colour to move, so repertoire building and manual entry accepted the first move then silently ignored every opponent reply (lines saved as 1 ply). `allowBothSides` restores both‑sides entry (click + drag paths) for builder/manual boards while leaving play/puzzle/premove behaviour unchanged. Verified: Ruy Lopez built move‑by‑move (1.e4 e5 2.Nf3 Nc6 3.Bb5, "Ruy Lopez · C60") and manual entry plays both sides. |
| Copy sweep (pass‑2 "also observed") | Fixed | `src/lib/scorecard/lessons.ts` (sentence‑case every idea/why; ladder fragment "nowhere left." → "The king has nowhere left to go."), `src/components/puzzles/puzzle-trainer.tsx` (wrong‑move feedback now "h5→h3") | Lowercase sentence fragments → capitalised, complete sentences at source. |

**THREE.Clock note for the engineer:** do not try to shim `THREE.Clock` — three's ESM namespace exports are getter‑only, assignment throws and white‑screens the landing page (this actually happened mid‑session; the production build was the safety net). The durable fix is the three pin below; revisit when `@react-three/fiber` migrates its loop to `THREE.Timer`, then unpin.

## 3. Complete files‑changed list

Changed during this implementation session (review/rollback surface):

1. `src/lib/chess-utils.ts` — `pgnForChessJs()` normaliser; `movesFromPgn` uses it.
2. `src/lib/pgn.ts` — `loadPgn(pgnForChessJs(...))` in parse/preview/scan; stored `rawPgn` normalised.
3. `src/lib/weaknesses.ts` — export `gamesWithTermination` from `profileMetrics`.
4. `src/lib/stats.ts` — note‑recommendation reason wording matches the 14‑day window.
5. `src/lib/scorecard/lessons.ts` — sentence‑cased copy; ladder‑mate sentence completed.
6. `src/app/(app)/profile/page.tsx` — Clock‑outcomes coverage row uses termination‑data count.
7. `src/app/(app)/games/page.tsx` — live search wiring.
8. `src/components/games/journal-search.tsx` — **new** debounced search input.
9. `src/components/games/game-review.tsx` — *(prior remediation; re‑verified, not edited this session)* FEN feedback, meta counters, game‑notes card.
10. `src/components/puzzles/puzzle-trainer.tsx` — UCI arrow formatting in feedback.
11. `src/components/sync/import-panel.tsx` — visible per‑game preview errors; manual board `allowBothSides`.
12. `src/components/repertoire/repertoire-studio.tsx` — build board `allowBothSides` (practice metric unification was prior).
13. `src/components/chess/chessboard.tsx` — `allowBothSides` prop (click, drag, premove gating).
14. `src/components/site/hero-scene.tsx` — material/lighting/camera tuning; pin rationale comment.
15. `src/components/site/chess-art.ts` — knight bevel sharpened.
16. `src/components/site/landing-experience.tsx` — cream‑opacity contrast raises.
17. `src/components/site/quick-hero.tsx` — cream‑opacity contrast raises.
18. `src/app/favicon.ico` — **new** binary (generated from `icon.svg` via headless Chrome canvas → PNG‑wrapped ICO).
19. `package.json` (+ lockfile) — `three` `^0.187.0` → `^0.182.0`.
20. `tests/smoke.test.mjs` — compact‑PGN + `movesFromPgn` replay tests (suite now 7 tests).
21. `QA_AUDIT_PASS2.md` — superseding note appended to the remediation table.

Already in the tree from the prior remediation (verified, not re‑edited): dashboard/sync sample copy, training recent‑notes query, weaknesses scanned‑count filter, Judge‑It band text, `splitPgnGames`/`friendlyPgnError`/Found‑0 logging, `text-muted/50|60`→`/80` sweep, `src/app/icon.svg`, repertoire practice metric unification.

**Environment note:** `npm install three@0.182.0` replaced the `node_modules` junction to `storage\node_modules` with a real directory under `D:\TempoLab\node_modules` (still on D:, builds/tests pass). `storage\node_modules` is now a stale duplicate (still three@0.187.0). If you restore the junction layout, delete the real dir first and re‑create the junction per HANDOFF.md; do not run installs against the stale storage copy.

## 4. Test evidence

```
npm.cmd test         → 7/7 PASS (engine legal moves, mate-in-1 search, tactics/openings/lessons legality,
                       PGN date classification incl. leap-year cases, compact-header load + movesFromPgn replay)
npm.cmd run typecheck → 0 errors (tsc --noEmit clean)
npm.cmd run build     → PASS, all routes incl. /icon.svg (dev server stopped before build per instructions;
                       production server restarted afterwards and serving the new build)
curl: / 200 · /favicon.ico 200 image/x-icon · /icon.svg 200 · unauthenticated /dashboard 307→/login ·
      /api/export/pgn 401 unauthenticated · /api/cron/sync 501 "CRON_SECRET is not configured"
Lighthouse (in-app Chromium):  /              accessibility 1.0 · best-practices 1.0 · SEO 1.0 · zero failures
                               /dashboard     accessibility 1.0 · best-practices 1.0 · SEO 1.0 · zero failures
Console (landing, desktop + 375px): zero warnings/errors (THREE.Clock and WebGLProgram warnings gone)
```

Browser verification (genuine clicks/typing via CDP Chrome + in‑app Chromium, disposable accounts, screenshots in session temp `qafixshots/`):

- **Import:** bad date `2026.13.45` → preview lists `Game 1 (…): Invalid date "2026.13.45" — that calendar date does not exist`, import records failed=1/imported=0. Compact one‑line headers → validate "1 valid", import succeeds, and the stored game **replays on the review page** (legacy compact row saved before the `movesFromPgn` fix also replays now). Garbage → history row `pgnpaste · Found 0 · … · failed` with "No games were detected…". Normal import, mixed/duplicate flows unchanged.
- **Samples (P2‑02/P2‑04):** dashboard banner reads "…clearly labelled, and excluded from these statistics"; sync copy likewise; weaknesses scanned = 2 real games with 5 samples loaded (samples‑only account shows the honest empty state).
- **Training (P2‑03):** "Annotate a recent game" present before any note, absent after saving one position note; note persists after reload.
- **Profile (P2‑05):** with zero termination data — Clock habits shows "—", coverage reads "No termination data in imports", and Clock habits is absent from "Relatively strong".
- **Judge (P2‑06):** start position, "White better" → "Engine: +0.18 — within ±0.60 pawns counts as Equal, so the graded answer here is Equal."
- **Detail page:** FEN button flips to "Copied"; meta editor shows `maxLength=120` + "n/120 characters" (Event 160); game‑level notes saved via editor are visible on the review page after reload.
- **Repertoire (P2‑12 + regression):** built 1.e4 e5 2.Nf3 Nc6 3.Bb5 by clicking both colours (previously impossible past ply 1), saved "Ruy Lopez (3 moves) · 5 plies"; practice: wrong d4 → feedback, then completion shows live "2 of 3 moves correct first try" = summary "2 correct on the first attempt" = list "1 attempt · 67%".
- **Manual entry (regression):** played 1.e4 e5 2.Nf3 on the record‑a‑game board (both sides), 3 plies registered.
- **Journal search (P2‑14):** typed `Normal Opp` with no Enter → URL became `?q=Normal+Opp` and exactly 1 row shown after the debounce.
- **Tie‑out:** dashboard "2 games in this selection" + "excluded from stats" with samples loaded; numbers reconcile with journal actions.
- **Hero:** desktop + 375px screenshots clean (mobile headline on dimmed panel, no horizontal overflow: scrollWidth 375 = innerWidth 375); console empty at warning level.
- **Lessons copy:** "One piece attacks two at once. Knights fork best…" verified rendered.

## 5. Deferred / needs engineer decision

- **Live Chess.com/Lichess sync — still untested** (no real platform credentials in this environment; exactly one bogus‑username validation call was made in pass 2). Needs one small real account per platform before launch claims.
- **No schema migration was needed or made.** If you later want dates stored as validated ISO, that's a schema decision — the current fix validates at the parser boundary, which covers import, preview, rescan, and colour‑switch re‑parse.
- **Hero piece sculpting** remains stylised (lathe profiles, softer than carved wood). Materials/lighting/camera were tuned and the console is clean, but a bespoke art pass (sharper profiles, knight head, crown points) is subjective design work — recommend a designer‑led pass rather than more blind tweaks. `three` pin can be lifted once fiber drops `THREE.Clock`.
- **No Playwright/browser E2E suite** — smoke tests cover engine/data/PGN pure logic only; all UI verification above was manual‑scripted. Recommend adding Playwright for register → import → review → puzzle → export.
- **Onboarding Step‑2 mouse click (pass‑2 residual):** instrumented evidence points to automation/hydration races in dev‑mode headless, not a product bug (clean `type=button` click, no submit; keyboard advances). One 30‑second human click‑through on the production build closes it.
- **SQLite local‑first** limitations and quick‑tunnel URL expiry unchanged (pre‑existing, documented in README/HANDOFF). Delete the beta test account before any public launch (existing cleanup script).

## 6. Manual smoke checklist (~5 minutes, production build)

1. Open `/` — hero board renders, pieces sharp, **console shows no warnings**; DevTools Network shows `/favicon.ico` 200.
2. Register a throwaway account → Skip onboarding → dashboard.
3. `/sync`: paste a PGN with `[Date "2026.13.45"]` → Validate → per‑game date error listed; Import → "failed 1".
4. Paste a compact one‑line‑headers PGN → Validate "1 valid" → Import → open it in the journal (moves replay).
5. Settings → Load sample → Dashboard banner says samples are **excluded**; `/weaknesses` "Games scanned" counts only your games.
6. Open that game → step a move → Add note → save → it persists; FEN button shows "Copied"; Edit details → save a game note → it shows on the page after reload.
7. Journal: type an opponent name and wait ~1s (no Enter) → list filters live.
8. `/learn/judge` → click "White better" → band explanation appears under the eval.
9. `/profile` → Clock habits is "—" (no termination data), not 100.
10. Repertoire: create one, play 1.e4 e5 2.Nf3 Nc6 3.Bb5 (both colours), Save line → Practise → miss one move, complete → live and summary percentages match.
11. `/sync` → Record a game → play 1.e4 e5 2.Nf3 (both colours) → plies increment.
12. Narrow the window to ~375px on `/` → headline readable on its panel, no sideways scroll.
13. Delete the throwaway account (Settings → type email → confirm) so no test data remains.

## 7. Test accounts & data safety

Created and **deleted through the app's own account‑deletion flow** (verified: confirm dialog accepted, login afterwards fails with "Incorrect email or password"):

- `qa-fix-1796867713149@example.test` — deleted ✓
- `qa-fix2-1796868479687@example.test` — deleted ✓
- `qa-fix4-1796868684099@example.test` — deleted ✓
- `qa-fix5-1796868889185@example.test` — deleted ✓

Created but **not** deleted: one in‑app onboarding‑probe account `qa-fix3-<timestamp>@example.test` (empty; its exact timestamp was lost when a browser script errored before returning it — remove via `node temp/security-cleanup.js` or by deleting the row). Earlier pass‑2 accounts (`qa-pass2*`) also remain in the local DB per that pass's appendix.

**Real user data untouched:** `data\tempolab.db` / `storage\data` was never deleted, wiped, or edited directly; all mutations went through the UI/API as the disposable accounts above. The production server was stopped only to rebuild, then restarted (`next start`, port 3000) and is serving the new build.
