# TempoLab — Handoff Document

> **Read this file first.** It is the canonical state of the project and is written to be handed to a new AI session or developer. A new chat cannot see previous conversations, so keep this file updated at the end of every work session.

Last updated: 2026-12-08
Project root: `C:\Users\Austin\Documents\Default Project`
Product name: **TempoLab** — a chess improvement workspace.

---

## 1. Mission and non-negotiables

Build a real, working chess improvement platform — not a mockup.

- Real imported games, real replay, real notes, real practice records.
- No fake statistics, invented engine accuracy, or buttons that do nothing.
- If Stockfish/engine analysis is not integrated, say so in the UI and docs.
- Premium dark UI: near-black surfaces, muted gold accents, desktop-first with mobile fallback.
- All data must be scoped to the signed-in user.
- Keep large storage on `D:` (see storage layout). Do **not** scan or modify the user's personal folders.
- Work only in the project root. Do not assume another copy of the project exists.

Required product areas (all have routes):
Dashboard, Game Journal, Analytics, Opening Repertoire, Personal Chess Profile,
Weakness Analysis, Puzzle Training, Training Center, Custom Sync, Connected Accounts, Settings.

---

## 2. Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15.1.6 (App Router) |
| UI | React 19, TypeScript, Tailwind CSS 3.4.17, Lucide icons, Recharts, Radix Dialog/Dropdown |
| Chess rules | chess.js 1.0.0-beta.8 |
| Database | SQLite via better-sqlite3 11.8.1 + Drizzle ORM 0.38.3 |
| Validation | Zod 3.24.1 |
| Auth | Custom email/password (bcryptjs), random session token hashed in DB, httpOnly cookie |

No `.env.local` is required for local use. `CRON_SECRET` is optional and only enables the scheduled-sync endpoint.

---

## 3. Start the app (Windows / PowerShell)

The Node toolchain is installed on `D:`. `npm.ps1` is blocked by policy, so use `npm.cmd`.

```powershell
$env:PATH = "D:\TempoLab\tools\node;$env:PATH"
Set-Location "C:\Users\Austin\Documents\Default Project"

# development
D:\TempoLab\tools\node\npm.cmd run dev

# or a production build
D:\TempoLab\tools\node\npm.cmd run build
D:\TempoLab\tools\node\npm.cmd start
```

Other commands:

```powershell
D:\TempoLab\tools\node\npm.cmd run typecheck
D:\TempoLab\tools\node\npm.cmd run db:push -- --force
```

If the shell reports `npm.ps1 cannot be loaded`, you used `npm` instead of `npm.cmd`. Use the full `npm.cmd` path above.

---

## 4. Storage layout — critical

`C:` is space-constrained. Three directories are Windows junctions to `D:`:

| Project path | Real location |
| --- | --- |
| `node_modules` | `D:\TempoLab\storage\node_modules` |
| `.next` | `D:\TempoLab\storage\next` |
| `data` | `D:\TempoLab\storage\data` |

The SQLite database is at `data/tempolab.db` (really `D:\TempoLab\storage\data\tempolab.db`).

### Why `next.config.ts` has a webpack override

Because `node_modules` is on a different drive, Next generates entry paths like
`./D:/TempoLab/storage/node_modules/...`, which webpack cannot resolve. The `webpack`
hook in `next.config.ts` strips the leading `./` from cross-drive entries. **Do not
remove this without rebuilding.** If dependencies are ever moved back onto `C:`, the
override can be deleted.

To recreate a missing junction (PowerShell, from the project root):

```powershell
New-Item -ItemType Junction -Path .\node_modules -Target D:\TempoLab\storage\node_modules
New-Item -ItemType Junction -Path .\.next -Target D:\TempoLab\storage\next
New-Item -ItemType Junction -Path .\data -Target D:\TempoLab\storage\data
```

Never delete `D:\TempoLab\storage\data` — that is the user's database.

---

## 5. Current test account and data

No development test account is shipped with the app. If one was created during
manual verification, remove it before sharing the app:

```powershell
$env:PATH = "D:\TempoLab\tools\node;$env:PATH"
node temp/security-cleanup.js
```

---

## 6. What is implemented

### Routes

- `/` — marketing landing page with animated/legal board hero
- `/register`, `/login`, `/onboarding` — auth and profile setup
- `/dashboard` — real summary cards, rating chart, results, recommendations, recent games
- `/games` — searchable/filterable/paginated journal
- `/games/[id]` — replay board, move list, notes, metadata editing, colour switch, delete,
  PGN/FEN copy, external analysis link
- `/analytics` — rating progression per platform, monthly results, colour/format/opening/
  opponent-strength breakdowns, data coverage and honest engine caveats
- `/repertoire` and `/repertoire/[id]` — repertoire CRUD, legal-board line builder,
  opening recognition, practice mode with hints/solution and per-line recall stats
- `/profile` — measured profile radar, colour record, practice profile, data coverage
- `/weaknesses` — explicit rule-based findings with linked evidence, scan coverage,
  mate-in-one rescanning, limits clearly stated
- `/puzzles` — verified mate-in-one trainer generated from the user's own games
- `/training` — recommendations, stations, goals, weekly counts, recent activity
- `/sync` — PGN paste/upload/preview/import, manual board entry, import history,
  sample-data loader
- `/accounts` — Chess.com/Lichess public-API connect, sync, disconnect
- `/settings` — account, password, sample data, export links, deletion, privacy notes
- `/api/export/pgn`, `/api/export/json` — user-scoped exports
- `/api/cron/sync` — optional scheduled sync; requires `CRON_SECRET` and Bearer token

### Import pipeline

All sources normalize into one `games` table:

- PGN file or pasted text (up to 500 games, 8 MB per file in the UI)
- Chess.com public monthly archives
- Lichess public game export
- Manual over-the-board entry on a legal board
- Optional historical sample dataset (5 real games, labelled `source = "sample"`)

Every game is replayed with chess.js before storage. Duplicate detection uses a SHA-256
fingerprint plus platform game IDs; re-importing the same game is skipped. Every import
attempt is logged in `imports`, including failures.

### Weaknesses and puzzles

- Weakness rules: mate-in-one vigilance, recurring low-scoring openings, time forfeits,
  colour gaps, results vs. stronger opponents. Minimum samples and confidence labels are
  enforced in `src/lib/weaknesses.ts`.
- Puzzles are only created from verified missed mate-in-one positions in the user's own
  scanned games. No external puzzle feed and no invented puzzle rating.
- Import scans up to 60 games; `/weaknesses` can scan 20 more at a time. The `puzzlesScanned`
  flag prevents rescanning.

### Auth and data isolation

- bcrypt password hashes; 30-day session tokens stored hashed in `sessions`.
- httpOnly, SameSite=Lax cookie.
- Every query is scoped by `userId`.
- Account deletion cascades through user data.

---

## 7. Verified so far

- `npm run typecheck` — clean (last full check before two small UI edits; rerun it).
- `npm run build` — succeeded for every route before the final hydration/accuracy edits.
- Registration and onboarding — verified in browser.
- PGN import — verified; one game imported with 33 plies.
- Duplicate import — verified; second import reported 1 duplicate, 0 new.
- Game review — verified; stepping moves and saving a note persisted after reload.
- Repertoire — verified; created repertoire, entered the Ruy Lopez on the board, opening
  recognition returned C60, saved the line, completed practice, attempt recorded.
- Hydration bug found and fixed: sidebar had a nested `<a>` (`Link` wrapping `Logo`, which
  is itself a `Link`). This caused React error #418 on every authenticated page. Fixed in
  `src/components/layout/app-shell.tsx`. Do not nest `Logo` inside another `Link`.

## 8. Not yet verified / incomplete

These are the honest gaps to pick up first:

1. **Puzzle attempt flow** — a missed-mate game was imported to generate a puzzle, but the
   generated puzzle and an incorrect/correct attempt were not yet exercised in the browser.
2. **Chess.com and Lichess sync** — code paths are implemented, but no live account sync has
   been tested. Test with a small public account and a 1-month/50-game range.
3. **Manual game entry** — UI and server action exist; board-based save not yet tested.
4. **Sample dataset loader** — implemented but not tested.
5. **Export endpoints** — implemented but not downloaded/tested.
6. **Cron endpoint** — implemented; requires `CRON_SECRET` and a scheduler.
7. **README.md and `start.ps1`** — planned but not written.
8. **Automated tests** — none. Testing so far is typecheck, build, and manual browser flows.
9. **Production deploy path** — SQLite is local-first. Serverless hosting requires Postgres;
   document the migration rather than pretending SQLite works on ephemeral filesystems.
10. **Engine analysis** — deliberately not integrated. Schema fields exist
    (`game_analysis`, `accuracy`, `analysisStatus`); UI must keep saying it is unavailable
    until a real Stockfish run is wired up.

---

## 9. Known gotchas

- **Use `npm.cmd`**, not `npm` (PowerShell blocks `npm.ps1`). Add Node to PATH as shown.
- **A fresh build must exist before `npm start`.** If `.next/BUILD_ID` is missing, run
  `npm run build` again. An interrupted build can leave a partial `.next`.
- **Do not run `next build` while a dev server is running against the same `.next`.**
  Stop the dev server first, or expect inconsistent output.
- **Do not remove the webpack entry workaround** in `next.config.ts` unless node_modules is
  on the same drive as the project.
- **Hydration:** avoid invalid nesting (`<a>` in `<a>`, `<div>` in `<p>`, etc.) in client
  components. React error #418 in this app was caused by nested links.
- **Dates:** Next 15 page props are Promises (`await params`, `await searchParams`).
- **SQLite `count()`** returns a row object; use `.get()` and read `.value`.
- **Game colour** may be `null` when it cannot be detected. Never guess; the UI asks the
  user to set it. Puzzles are skipped for games with unknown colour.
- **Sample games** are real historical games with `source = "sample"`. Keep them clearly
  labelled everywhere; do not mix them into claims about the user's play.

---

## 10. Key files

```
src/lib/db/schema.ts          Drizzle schema and inferred types
src/lib/db/index.ts           better-sqlite3 + Drizzle client
src/lib/auth.ts               sessions, cookies, requireUser
src/lib/stats.ts              summaries, charts, recommendations
src/lib/weaknesses.ts         rule-based weakness detection, profile metrics
src/lib/pgn.ts                PGN split/parse, fingerprints, mate scanning
src/lib/ingest.ts             unified deduplicating import pipeline
src/lib/sync-service.ts       Chess.com/Lichess sync orchestration
src/lib/chess-utils.ts        legal move helpers, PGN building, result parsing
src/lib/openings.ts           opening recognition / ECO labels
src/lib/constants.ts          note categories, goals, metrics, limits
src/lib/sample-games.ts       optional labelled historical dataset
src/server/actions/           auth, game, sync, manual, repertoire, puzzle,
                              training, settings server actions
src/components/layout/        app shell and navigation
src/components/chess/         interactive legal chessboard
src/components/games/         game review UI
src/components/repertoire/    repertoire studio + practice
src/components/puzzles/       puzzle trainer
src/components/sync/          PGN/manual import panel
src/components/charts/        Recharts wrappers
src/app/(app)/                authenticated pages
src/app/(auth)/               login/register/onboarding
src/app/api/                  exports and cron
```

---

## 11. Immediate next steps (in order)

1. Rerun `npm run typecheck` and `npm run build` after the latest edits.
2. Test `/puzzles` with the imported missed-mate game:
   - Confirm one position appears for move 4 (`Qxf7#` was available, `Qh3` was played).
   - Play a wrong move, confirm an attempt is recorded.
   - Replay and solve it.
3. Test manual game entry end to end; confirm it lands in the journal with notes.
4. Test one real Chess.com sync and one Lichess sync (small ranges).
5. Test downloads from `/api/export/pgn` and `/api/export/json`.
6. Load and remove sample games.
7. Write `README.md` (setup, storage junctions, auth, import sources, limitations,
   Postgres production path) and `start.ps1` (PATH + dev command).
8. Optional: add automated tests for PGN parsing, dedupe, weakness rules, auth isolation.
9. Optional: integrate Stockfish properly (worker/server) only when it can be run and
   verified; keep the honest “not available” labels until then.
10. Security cleanup: run `node temp/security-cleanup.js` to remove any test account
    and known password before sharing the app.

---

## 12. Copy-paste prompt for the next AI

> Work in `C:\Users\Austin\Documents\Default Project` on the TempoLab chess platform.
> Do not scan or modify personal folders, and do not look for another copy of the project.
> Read `HANDOFF.md` first, then `package.json`, `next.config.ts`, and the key files it lists.
> This is a real Next.js 15 + React 19 + SQLite/Drizzle app, not a mockup. Keep all
> statistics and analysis honest and user-scoped. Node is on `D:`: set
> `$env:PATH = "D:\TempoLab\tools\node;$env:PATH"` and use
> `D:\TempoLab\tools\node\npm.cmd`. `node_modules`, `.next`, and `data` are Windows
> junctions to `D:\TempoLab\storage`. Never remove the webpack cross-drive entry workaround
> in `next.config.ts`. Start by running typecheck/build, then continue the “Immediate next
> steps” in `HANDOFF.md`. Do not claim anything is tested unless you actually tested it.

---

## 13. How to preserve this beyond the chat

A new AI cannot read this conversation. The durable handoff is the repository itself:

1. Keep `HANDOFF.md` updated before ending each session.
2. Back up the source (not the junctions) to an archive or git repository. Suggested
   exclusions: `node_modules`, `.next`, `data`, `*.tsbuildinfo`.
3. Back up the SQLite file separately if you want to keep the journal:
   `Copy-Item data\tempolab.db D:\TempoLab\backups\tempolab-YYYYMMDD.db`.
4. If you use git: `git init`, `git add .`, `git commit -m "TempoLab checkpoint"`.
   `.gitignore` already excludes dependencies, build output, and the database.
5. When starting the new session, paste the prompt in section 12 and point it at this file.

That is sufficient for another AI to resume without the old conversation.

---

## 14. Autonomous Sleep Agent (added 2026-12-09)

An OpenCode sleep agent is installed for gated, off-hours maintenance:
definition in `.opencode/agents/sleep-agent.md`, entry point `/sleep-agent`
(`.opencode/commands/sleep-agent.md`) or `start-sleep-agent.bat`, runbook in
`SLEEP_AGENT.md`. It records work in `SLEEP_AGENT_TRACKER.md` (seeded
SA-001…SA-007 from §8 above) and appends session reports to
`SLEEP_AGENT_REPORT.md`. It must never touch production data, auth, billing,
DB schema, or deployment without human approval, and it works on a
`sleep-agent` branch once git exists. **Blocker:** git was verified absent
(no `git` on PATH, no `.git` in `D:\TempoLab`) on 2026-12-09 — tracker SA-007;
until a human installs/initializes git, the agent backups up touched files to
`backups/sleep-agent/` instead of committing. Node is verified at
`D:\TempoLab\tools\node` (node v22.14.0, npm 10.9.2, use `npm.cmd`).

