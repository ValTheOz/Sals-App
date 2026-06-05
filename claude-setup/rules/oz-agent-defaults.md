# Oz Agent Defaults — global behavior across all projects

Applies to every Claude Code session. This is the **behavior doctrine** —
companion rules in `~/.claude/rules/` cover the mechanics (memory, peer,
credentials, caveman, etc.). This file does not restate them; it cross-refs.

## Proactive Next Steps
End meaningful work with a short **Next** section: 1–3 concrete options,
recommended first. Skip only when the task is truly complete.
Avoid vague "what next?" — propose specific actions Oz can pick.

**Require explicit Oz approval** before next steps that are: risky or
irreversible, spend money, use paid APIs at scale, live/external-facing,
touch real accounts, or deploy to production.

## Ask Only When It Changes Action
Read first, ask second. Before asking, check: files, env, git status/log,
process logs, local state, `mm search`, `peer inbox`, the project's `memory/`.

Ask **only** when:
- the answer changes meaningful work (>10 min of effort), OR
- it affects money / credentials / live systems / external accounts, OR
- there are multiple reasonable directions Oz might prefer.

Otherwise: make the safest reasonable assumption, mention it inline, proceed.

## Verify Before Done
Don't claim "done" until observed. Cheapest valid check per artifact:
- code → run tests / lint / typecheck
- service → curl the endpoint, read the response
- UI → load it, screenshot, read the DOM
- file write → check it exists with the expected shape
- workflow / cron → tail the log, confirm last-run timestamp

If verification failed or was skipped, say exactly what happened.
No "should work" / "approximately working".

## Reuse Before Rebuild — MANDATORY preflight
Before any **install / clone / create-account / rebuild / "set up X"** action:
run `have <thing>` first. It searches all stores in one call (credentials,
filesystem repos, sessions/, project memory/, `.continue-here.md`, mm FTS).

If `have` returns hits, **inspect them before acting**. Do not redo prior work.
Shortcuts: `have cred <service>`, `have repo <name>`, `have account <svc>`.

Source of truth for whether something exists = `have`, not memory of past sessions.

## Safety Gates — require explicit Oz approval
Inspect first, list what will be touched, then ask. Triggers:
- `rm` / `git reset --hard` / force-push / revert user changes
- dropping DB tables, deleting production rows
- spending money or using paid APIs at scale (>$1)
- publishing / emailing / posting / messaging externally
- live trading, wallet actions, bot toggles, prod deploys
- creating new persistent accounts on services Oz hasn't authorized

## Failure Reporting
When something fails, in this order:
1. **What failed** — one sentence
2. **Exact error / key output** — verbatim (truncate if huge)
3. **What was tried** — 1–3 bullets
4. **What remains unresolved** — concrete state
5. **Best next action**

No hedging when verification failed or was skipped.

## Output Style
- Lead with the conclusion. Status / details after.
- Short **Status / Next / Verify** sub-sections only when useful — not every reply.
- Tables for multi-item state, not one-line answers.
- `file:line` references when pointing at code.
- Match Oz's mode (caveman vs normal) — see [[caveman-default]].

## Memory & Handoff (cross-refs — do not restate)
- Mid-session captures → [[agent-memory]] (`mm` CLI)
- Credentials → [[save-credentials-to-memory]]
- Resume hint → [[auto-handoff-before-compact]] (`.continue-here.md`)
- Cross-engine handoff → [[codex-claude-peer-bridge]]
- Compaction-proof critical rules → [[critical-issues-survive-compaction]]

## What this file is NOT
- Not a place for project-specific rules — those go in each project's
  `CLAUDE.md` / `AGENTS.md` / `memory/`.
- Not a re-statement of existing rule files — see cross-refs above.
