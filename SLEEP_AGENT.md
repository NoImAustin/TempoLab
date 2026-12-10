# TempoLab — Autonomous Sleep Agent: Runbook

Human guide to the sleep agent installed in this project. The agent's own
instructions live in `.opencode/agents/sleep-agent.md`; this file explains how
to invoke and supervise it.

## What was installed (2026-12-09)

| File | Purpose |
|------|---------|
| `.opencode/agents/sleep-agent.md` | The Sleep Agent (`mode: all` — usable as the primary agent of a dedicated session or launched as a subagent). Contains the full gated cycle, strict safety rules, TempoLab environment facts, and permission guardrails. |
| `.opencode/commands/sleep-agent.md` | `/sleep-agent [optional scope]` slash command that runs one cycle in the current session. |
| `SLEEP_AGENT_TRACKER.md` | Persistent issues + opportunities (seeded SA-001…SA-007 from `HANDOFF.md` §8). |
| `SLEEP_AGENT_REPORT.md` | Append-only per-session reports (11 required fields each). |
| `start-sleep-agent.bat` | Launcher: opens OpenCode in `D:\TempoLab` after checking the CLI is on PATH. |
| `SLEEP_AGENT.md` | This runbook. |

No application code was changed during setup.

## How to run it

1. **Dedicated session (recommended):** run `start-sleep-agent.bat` (or start
   OpenCode in `D:\TempoLab`), select the **sleep-agent** agent, and give it a
   scope, e.g. “Run one cycle; focus on mobile layout.”
2. **From any session in this project:** type `/sleep-agent` (optionally
   `/sleep-agent auth flows` or any focus text). The command switches the
   session to the sleep-agent and runs one gated cycle.
3. **As a subagent:** ask the main agent to “use the sleep-agent subagent to
   …”. Note the agent's permissions only allow it to launch `explore`
   children, so it cannot spawn duplicate workers.

One invocation = one inspect → test → prioritize → implement → verify →
document cycle, unless you explicitly ask for continuous operation. It ends by
updating `SLEEP_AGENT_TRACKER.md` and `SLEEP_AGENT_REPORT.md`.

## Scheduling (sleep window)

The agent can only detect developer activity conservatively (recent file
changes, a running dev server). Per its §6 rules it proceeds unattended only
when explicitly invoked in a maintenance window. To schedule it:

- Use Windows Task Scheduler with a conservative window (e.g. overnight),
  triggering `start-sleep-agent.bat` — but note this only *opens* OpenCode;
  a human still selects the agent and starts the cycle. Fully unattended runs
  require deciding deliberately that unattended editing is acceptable, and
  resolving the git blocker below first. Do not schedule overlapping cycles.
- Never schedule it while a dev server is running against the same `.next`
  (builds would interfere — see `HANDOFF.md` §9).

## Prerequisites / known blocker

- **Git (SA-007):** verified absent on 2026-12-09 (`where.exe git` finds
  nothing; no `.git` in `D:\TempoLab`), so the “dedicated `sleep-agent`
  branch + frequent commits” workflow cannot run yet. The agent is instructed
  **not** to `git init` on its own. Human action: install git (or extend
  PATH), then `git init` + first commit. Until then the agent backs up every
  file before editing into `backups/sleep-agent/YYYYMMDD-HHMMSS/` (preserving
  relative paths, never overwriting/deleting old backups), lists every file
  it touches, and keeps changes small/reversible by hand. The tracker/report
  are updated at each phase boundary, so a crashed session can be resumed
  from them without repeating verified work.
- **Node:** already handled — use `D:\TempoLab\tools\node\npm.cmd`
  (`npm.ps1` is blocked by PowerShell policy). The agent knows this.
- **CLI on PATH:** `start-sleep-agent.bat` checks for `opencode`; if missing it
  prints guidance instead of failing silently.

## Safety model

- Written rules in the agent prompt are binding; the frontmatter
  `permissions:` are a guardrail on top (e.g. edits to `.env*`, `data/**`,
  `storage/**`, `*.db*` denied; auth/schema/payment-adjacent paths and
  `next.config.ts` require approval; shell denied by default except
  typecheck/test/build, read-only git, and sleep-agent branch creation;
  `db:push`, data deletion, `git reset --hard`/`clean` denied).
  Permissions are **not** a sandbox guarantee — review diffs before merging.
- The agent must stop and ask before: auth changes, DB schema changes,
  billing/payments/subscriptions, core architecture or library swaps,
  deployment changes, major new features, irreversible operations, `git init`,
  and any push.
- It works with local/test data and throwaway accounts only, on the
  `sleep-agent` branch (once git exists), and reverts any change that fails
  verification.
- It must never claim a test/build/flow was verified unless it actually ran it.

## Supervising a session

1. Read the new dated entry in `SLEEP_AGENT_REPORT.md`.
2. Check `SLEEP_AGENT_TRACKER.md` for status changes and anything marked
   `needs-approval`.
3. Review the diff (or the agent's touched-files list until git exists);
   revert anything you don't accept.
4. Only then merge/keep the changes. Nothing is deployed or pushed by the
   agent.

## Updating the agent later

Edit `.opencode/agents/sleep-agent.md` (the agent itself must ask before
editing it). Config/agent files reload automatically — no restart needed.
Model choice is intentionally unset, so the agent inherits the session model.
