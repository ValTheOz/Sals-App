# Hermes — Autonomous Loop Monitoring (`hermes` CLI)

Inspired by @ErenAILab's hermes Telegram bot pattern. Adapted for our 22-session multi-tmux setup using Discord notifications (Telegram bot currently broken; will be added when token is reset).

## When to use

When a session is running an autonomous, multi-step task that takes more than ~5 minutes — long builds, large refactors, batch content generation, scheduled scrapers running through a queue, etc. **Don't use for one-shot tasks.**

The pattern:
1. `hermes start` registers the run with an iteration budget
2. After every meaningful unit of work, call `hermes hb` (heartbeat) — increments iteration counter, logs status
3. Discord ping fires every 10 iterations OR on alert/error/fail keywords
4. Auto-stops when hitting max iterations
5. `hermes done <summary>` posts a completion report

## Commands

```bash
hermes start "task description" [--max 1000] [--ws X]
hermes hb [status_note]                # increment iteration, send heartbeat
hermes done [summary]                   # mark complete, send report
hermes fail [reason]                    # mark failed, send alert
hermes status [--ws X]                  # active runs
hermes recent [-n 20]                   # all runs history
hermes show <run_id>                    # full detail + recent heartbeats
hermes ask "question"                   # placeholder for v2 inline approval
```

Workspace auto-detected from cwd. The current run id is stored in `~/.hermes_current_run` so subsequent `hb`/`done` calls don't need `--run`.

## When to call `hermes hb`

After completing a unit of work that warrants a tick. Examples:
- After a tool call that did real work (file edit, deploy, scrape, post)
- After completing one item in a batch
- After processing one entity in a loop

NOT after every internal step. Pace matters — 1 hb per ~30s of work feels right.

## Iteration budget discipline

Set `--max` to bound the run. Examples:
- Generating 50 carousels for a persona → `--max 50`
- Reviewing all PRs in a repo → `--max <pr_count>`
- Open-ended research → `--max 200` (force termination if it stalls)

When the run hits max it auto-stops, posts an alert, and clears the current-run pointer.

## Discord channel

Default: `ops`. Heartbeats fire every 10 iterations. Failures, max-hits, and start/done events always fire.

## Schema

`hermes_runs` — one row per run (id, workspace, task, max_iter, current_iter, status, started_at, ended_at, last_heartbeat_at, result_summary)
`hermes_heartbeats` — one row per hb call (run_id, iteration, status, note)

## v2 backlog

- Auto-heartbeat via background task (no manual hb calls)
- Telegram inline Allow/Deny buttons for `hermes ask` (waiting on bot token reset)
- Morning report aggregating overnight runs
- PreToolUse hook that blocks on dangerous tools and uses `hermes ask`

## Path

CLI: `~/.claude/scripts/hermes`
Schema: Supabase `hermes_runs` + `hermes_heartbeats` (ModelAI Postgres)
Notifications: `~/.claude/scripts/notify <msg> <channel>` → Discord
