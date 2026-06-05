# ci-shepherd — Routine That Babysits PRs (Boris Cherny Pattern)

Inspired by Boris Cherny's London 2026 talk: "I'm not the one doing the prompting. I'm the one that creates a routine that does the prompting. Routines are a higher-order prompt."

## What it does

Every 5 min (when enabled), iterates open PRs across all active CanerTheOz repos. For each PR with red CI:

| Failure kind | Action |
|---|---|
| Flake (network timeout, ECONNRESET, rate limit, 503, DNS) | `gh run rerun --failed` — auto-retry |
| Dependabot PR | Notify once via Discord ops, do not auto-merge |
| Real failure on own PR | Spawn `cs <repo>-codex` tmux session with PR URL + log tail + instruction to investigate without pushing |

Anti-loop: max 3 attempts per PR per 24h.

## Commands

```bash
ci-shepherd scan          # read-only audit of all open PRs + status
ci-shepherd run           # take action on red PRs
ci-shepherd run --dry-run # classify but don't act
ci-shepherd state         # what shepherd has done recently
ci-shepherd reset <url>   # clear attempt counter for one PR
```

## Enable / disable launchd job

```bash
# Enable (5min interval)
launchctl load ~/Library/LaunchAgents/com.oz.ci-shepherd.plist

# Disable
launchctl unload ~/Library/LaunchAgents/com.oz.ci-shepherd.plist

# Manual fire
ci-shepherd run
```

Default: **disabled**. Enable when you want autonomous mode. Run `ci-shepherd scan` daily as a manual check until then.

## Files

- CLI: `~/.claude/scripts/ci-shepherd`
- launchd: `~/Library/LaunchAgents/com.oz.ci-shepherd.plist`
- State: `~/.ci-shepherd-state.json`
- Log: `~/.ci-shepherd.log`

## Safety rules baked in

- Never auto-pushes code (only retries CI jobs)
- Never auto-merges (even dependabot — security)
- Spawned Codex sessions are instructed to *propose* a fix, wait for Oz approval
- 24h attempt cap per PR prevents runaway loops
- Repos limited to pushed-in-last-30-days (skips abandoned ones)
- Owner hardcoded `CanerTheOz` — won't act on org repos

## Why this is a routine, not a prompt

Boris's framing: this is one of the routines on the meta-layer above prompting. You don't say "claude, check my PRs" — the routine fires every 5min, classifies, and only escalates to a Claude/Codex session when human judgment is needed.

Next routines to add when needed: `issue-shepherd` (GitHub issues → spawn session), `failure-shepherd` (launchd job failures → spawn session), `dep-shepherd` (review + merge clean dependabot PRs).
