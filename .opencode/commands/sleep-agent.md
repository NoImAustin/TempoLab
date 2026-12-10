---
description: Run one gated TempoLab Autonomous Sleep Agent cycle (inspect → test → prioritize → implement → verify → document)
agent: sleep-agent
subagent: false
---

Run one full Autonomous Sleep Agent cycle for TempoLab, exactly as defined in
`.opencode/agents/sleep-agent.md`. Honor every safety rule and pre-flight gate
there (activity gate, dev-server/build interference gate, git gate) — if a gate
fails, say so and stop or downgrade to inspection-only rather than forcing work.

Scope for this cycle (empty = your judgment, highest-impact safe work first,
do not repeat issues already closed in SLEEP_AGENT_TRACKER.md):

$ARGUMENTS

End the cycle by updating SLEEP_AGENT_TRACKER.md and appending a dated session
entry to SLEEP_AGENT_REPORT.md with all 11 required fields. Summarize honestly:
never claim a test, build, or user flow was verified unless you actually ran it.
