# TempoLab

TempoLab is a chess improvement platform that connects your games, mistakes, weaknesses, training, and progress into one organized system.

Every game should teach you something. Every weakness should become a training opportunity. Every training session should contribute to measurable improvement.

## What TempoLab Is

A complete improvement environment — not just a puzzle collection, game database, or chess engine. TempoLab connects:

- **Game import:** PGN paste/upload, Chess.com and Lichess public archive sync
- **Game review:** Legal board replay, move notes, metadata editing, colour switching
- **Weakness detection:** Rule-based findings (missed mates, weak openings, time forfeits, colour gaps, opponent strength) with linked evidence
- **Puzzle training:** Mate-in-one positions extracted from your own scanned games, verified by legal move generation
- **Training goals:** Trackable targets for puzzles attempted, games added, repertoire practice
- **Analytics:** Rating progression, monthly results, colour/format/opening/opponent-strength breakdowns
- **Opening repertoire:** Repertoire CRUD, legal-board line builder, practice mode with hints and per-line recall stats

## Honest Limitations

- **No engine analysis:** Stockfish/evaluation accuracy is not integrated. The UI states this plainly on every game review page. Do not interpret "accuracy" or "ACPL" numbers — none are generated.
- **SQLite local-first:** The database is a local SQLite file. Serverless hosting (Vercel, Netlify, etc.) does not support persistent SQLite; a Postgres migration path is documented but not yet implemented.
- **No background sync:** Scheduled sync runs only when you trigger it (or via the optional cron endpoint with `CRON_SECRET`). Nothing is fetched automatically.

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 15.1.6 (App Router) |
| UI | React 19, TypeScript, Tailwind CSS 3.4.17, Lucide icons, Recharts, Radix Dialog/Dropdown |
| Chess rules | chess.js 1.0.0-beta.8 |
| Database | SQLite via better-sqlite3 11.8.1 + Drizzle ORM 0.38.3 |
| Validation | Zod 3.24.1 |
| Auth | Custom email/password (bcryptjs), session token hashed in DB, httpOnly cookie |

## Project Structure

```
src/
  app/              Next.js App Router pages (auth, dashboard, games, analytics, repertoire, etc.)
  components/       Reusable UI and feature components (chessboard, puzzle trainer, import panel, etc.)
  lib/
    db/             Drizzle schema + better-sqlite3 client
    auth.ts         Sessions, cookies, requireUser
    pgn.ts          PGN split/parse, fingerprint, mate-in-one scanning
    ingest.ts       Unified deduplicating import pipeline
    weaknesses.ts   Rule-based weakness detection
    stats.ts        Summaries, charts, recommendations
    chess-utils.ts  Legal move helpers, PGN building, result parsing
    sync-service.ts Chess.com/Lichess sync orchestration
    ...
  server/actions/   Server actions (auth, games, sync, puzzles, training, etc.)
```

## Storage Layout (Critical)

`C:` is space-constrained. Three directories are Windows junctions to `D:`:

| Project path | Real location |
|-------------|---------------|
| `node_modules` | `D:\TempoLab\storage\node_modules` |
| `.next` | `D:\TempoLab\storage\next` |
| `data` | `D:\TempoLab\storage\data` |

The SQLite database is at `data/tempolab.db` (really `D:\TempoLab\storage\data\tempolab.db`).

**Never delete `D:\TempoLab\storage\data`** — that is the user's database.

### next.config.ts webpack override

Because `node_modules` is on a different drive, Next generates entry paths like `./D:/...` across drives, which webpack cannot resolve. The `webpack` hook in `next.config.ts` strips the leading `./` from cross-drive entries. **Do not remove this without rebuilding.**

### Recreating missing junctions (PowerShell, from project root)

```powershell
New-Item -ItemType Junction -Path .\node_modules -Target D:\TempoLab\storage\node_modules
New-Item -ItemType Junction -Path .\.next -Target D:\TempoLab\storage\next
New-Item -ItemType Junction -Path .\data -Target D:\TempoLab\storage\data
```

## Getting Started

### Prerequisites

- Node.js (v22+) on `D:\TempoLab\tools\node`
- PowerShell (npm.ps1 is blocked by policy — use npm.cmd)

### Development

```powershell
$env:PATH = "D:\TempoLab\tools\node;$env:PATH"
Set-Location "D:\TempoLab"

npm.cmd run dev
```

Open http://localhost:3000.

### Production Build

```powershell
$env:PATH = "D:\TempoLab\tools\node;$env:PATH"
Set-Location "D:\TempoLab"

npm.cmd run build
npm.cmd start
```

### Other Commands

```powershell
npm.cmd run typecheck    # TypeScript type check
npm.cmd run db:push      # Push Drizzle schema to SQLite
npm.cmd run db:generate  # Generate Drizzle migrations
```

## Test Account

No development test account is shipped with the app. If one was created during
manual verification, remove it before sharing the app using the cleanup script:

```powershell
$env:PATH = "D:\TempoLab\tools\node;$env:PATH"
node temp/security-cleanup.js
```

## Data Integrity

- All statistics and analysis are honest and user-scoped. No fake statistics, invented engine accuracy, or buttons that do nothing.
- Sample games (if loaded) are clearly labelled `source = "sample"` and shown with a "Historical sample" badge. They are never mixed into claims about your play.
- Every game is replayed with chess.js before storage. Duplicate detection uses SHA-256 fingerprint plus platform game IDs.
- Puzzles are only created from verified missed mate-in-one positions in your own games. No external puzzle feed, no invented puzzle rating.

## Production Deployment

SQLite is local-first. For serverless hosting, migrate to Postgres — document the migration path rather than pretending SQLite works on ephemeral filesystems. Engine analysis (Stockfish) should be integrated as a worker/server process only when it can be run and verified.

## License

Private — TempoLab.

## Troubleshooting

**Blank page / `_next/static` 400 errors after first `npm run dev`:** the `.next` folder may be in a stale or partial state. Stop the dev server, delete `.next`, and start again:

```powershell
cd D:\TempoLab
Remove-Item -Recurse -Force .next
npm.cmd run dev
```

**White screen in the browser:** open DevTools (F12 → Console) — a red error there names the failing component. The landing hero falls back to a static CSS board if WebGL is unavailable.

**Tests:** `npm.cmd test` runs the smoke suite in `tests/` (engine move generation and mate search, tactics/openings/lessons data legality).
