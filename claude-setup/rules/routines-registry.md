# routines — Unified Registry CLI

Single view over every routine running on your machine + cloud. Inspired by Boris Cherny's "routines are higher-order prompts" and OpenJarvis's `operative`/`monitor_operative` agents.

## Sources scanned

| Source | What |
|---|---|
| `~/Library/LaunchAgents/com.oz.*.plist` | Local cron-style jobs |
| `n8n-api list --active` | n8n workflows on Hetzner |
| Supabase `hermes_runs` | Long-running tasks with heartbeats |
| `~/.ci-shepherd-state.json` | CI shepherd state |

## Commands

```bash
routines list                    # full unified table (165+ rows)
routines list --enabled          # only currently enabled
routines list --type launchd     # filter by source
routines health                  # FAILING / STALE / NEVER-FIRED summary
routines status <name>           # detail + last 10 log lines
routines run <name>              # launchctl kickstart (launchd only)
routines enable <name>           # launchctl load
routines disable <name>          # launchctl unload
routines logs <name> [-n 50] [-f]
routines add <name> --cmd "..." --interval 300   # new launchd routine
```

## How `health` decides

- **FAILING:** `launchctl list` reports non-zero last exit code
- **STALE:** `last_fire` older than 3× the expected interval (or 2× for daily/cron)
- **NEVER-FIRED:** enabled but no log file activity ever

## When to run

- After any infra change → `routines health` (catch regressions)
- Morning standup → `routines health` (was anything broken overnight?)
- New routine ship → `routines add` + `routines enable` + `routines logs -f`

## Path

- CLI: `~/.claude/scripts/routines`
- Manifest: `~/.routines/manifest.json` (metadata for added routines)

## Pattern

The CLI is **read-only over filesystem + DB** — no separate registry to maintain. Add a launchd plist (manually or via `routines add`), it appears in `list` automatically. Same for n8n workflows.

This is the inverse of OpenJarvis (which ships its own runtime) — we use the OS scheduler as the registry and just give it a view.

## Next routines to ship

- `issue-shepherd` — GitHub issue filed → spawn cs session
- `failure-shepherd` — launchd job exit!=0 → spawn cs session (autopilot for `routines health`)
- `routines dashboard tab` — surface to Oz Mission Control
