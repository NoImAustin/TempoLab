# TempoLab — Sleep Agent Improvement Tracker

Persistent record for the Autonomous Sleep Agent (`.opencode/agents/sleep-agent.md`).
Update this file every session. Do not delete history; change statuses instead.

Issue fields: ID · Description · Severity · Discovery date · Files affected ·
Proposed solution · Status · Verification results.
Status values: `open` · `in-progress` · `fixed` · `verified` · `wontfix` ·
`needs-approval`.

Severities: CRITICAL (security/data loss/core broken) · HIGH (major bug, broken
flow, serious perf) · MEDIUM (UX, inconsistency, responsiveness) · LOW (minor
visual/small) · POLISH (nonessential).

---

## Issues

| ID | Description | Severity | Discovered | Files affected | Proposed solution | Status | Verification |
|----|-------------|----------|------------|----------------|-------------------|--------|--------------|
| SA-001 | Puzzle attempt flow not yet exercised in browser (missed-mate game → wrong move records attempt → replay and solve) | MEDIUM | 2026-12-09 (seeded from HANDOFF.md §8) | `src/components/puzzles/`, `/puzzles` route | Drive the flow with a throwaway local account and a missed-mate game; fix defects found | open | Not tested yet |
| SA-002 | Chess.com and Lichess sync code paths implemented but never tested live | MEDIUM | 2026-12-09 (seeded from HANDOFF.md §8) | `src/lib/sync-service.ts`, `/accounts`, `/sync` | Test with a small public account and 1-month/50-game range; never sync the developer's real account destructively | open | Not tested yet |
| SA-003 | Manual game entry (board-based save) not yet tested end to end | MEDIUM | 2026-12-09 (seeded from HANDOFF.md §8) | `/sync` manual entry, server actions | Enter a short game on the board, confirm it lands in the journal with notes | open | Not tested yet |
| SA-004 | Sample-dataset loader and sample-game removal not yet tested | LOW | 2026-12-09 (seeded from HANDOFF.md §8) | `src/lib/sample-games.ts`, `/settings` | Load samples, verify labelling, remove, verify journal is clean | open | Not tested yet |
| SA-005 | Export endpoints (`/api/export/pgn`, `/api/export/json`) implemented but downloads never tested | LOW | 2026-12-09 (seeded from HANDOFF.md §8) | `src/app/api/export/*` | Download both formats for a test account; verify contents are user-scoped | open | Not tested yet |
| SA-006 | Cron sync endpoint implemented but untested (requires `CRON_SECRET` + scheduler) | LOW | 2026-12-09 (seeded from HANDOFF.md §8) | `src/app/api/cron/sync` | Test locally with a throwaway secret; verify unauthorized calls are rejected | open | Not tested yet |
| SA-007 | Git is not available on PATH and `D:\TempoLab` is not a git repository, so the sleep-agent branch/commit workflow cannot run yet | MEDIUM | 2026-12-09 (setup) | (repo root) | Human: install git (or add to PATH) and `git init` + first commit; agent must not `git init` unprompted | needs-approval | Confirmed 2026-12-09: `where.exe git` found nothing, no `.git`; Node verified at `D:\TempoLab\tools\node` (node v22.14.0, npm 10.9.2); no pre-existing `.opencode/` or `opencode.json(c)` was overwritten |

---

## Improvement opportunities (not yet issues)

| ID | Opportunity | Why it matters | First step |
|----|-------------|----------------|------------|
| OPP-001 | Automated coverage beyond `tests/smoke.test.mjs` (PGN parsing, dedupe, weakness rules, auth isolation) — HANDOFF.md §8.8/§11.8 | Lets sleep sessions verify changes without full manual flows | Add targeted tests for `src/lib/pgn.ts` and `src/lib/weaknesses.ts` first |
| OPP-002 | Re-verify typecheck + production build after latest edits (HANDOFF.md §11.1) | Cheapest regression signal available | Run `npm.cmd run typecheck`, then `npm.cmd run build` when no dev server is active |
| OPP-003 | Mobile-layout pass over authenticated pages | Authenticated pages are desktop-first (HANDOFF.md §1) | Screenshot key routes at mobile widths; fix overflow/consistency patterns at the shared-component level |
| OPP-004 | Accessibility pass (labels, focus states, contrast, keyboard paths on board controls) | Chessboard UI is interaction-heavy | Keyboard-only walk of login, dashboard, one game-review flow |

---

## Session history (cumulative)

| Date | Session | Result | Report |
|------|---------|--------|--------|
| 2026-12-09 | Agent setup | Created `.opencode/agents/sleep-agent.md`, `.opencode/commands/sleep-agent.md`, this tracker, `SLEEP_AGENT_REPORT.md`, `SLEEP_AGENT.md`, `start-sleep-agent.bat`. No app code changed. Git blocker recorded as SA-007. | `SLEEP_AGENT_REPORT.md` → Setup entry |
