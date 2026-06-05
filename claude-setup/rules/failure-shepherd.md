# failure-shepherd — Routine That Spawns Codex on Launchd Failures

Sister to [ci-shepherd]. Same pattern, scoped to launchd jobs instead of GitHub PRs.

When any `com.oz.*` launchd routine has non-zero last exit code, this shepherd:
1. Identifies owner workspace from label prefix (housing-* → housing, polymarket-* → polymarket, etc.)
2. Spawns or messages `<workspace>-codex` tmux session with the log tail + diagnosis ask
3. Records spawn in state file → cooldown 6h per routine

Discord notify on every spawn.

## Commands

```bash
failure-shepherd scan          # show failing routines + cooldown status
failure-shepherd run           # spawn sessions for failures (out of cooldown)
failure-shepherd run --dry-run # classify without spawning
failure-shepherd state         # recent spawns
failure-shepherd reset <label> # clear cooldown for one routine
```

## Owner routing

| Label prefix | Workspace | Repo dir |
|---|---|---|
| `housing-*` / `housing.*` / `booking-sync` | housing | `~/housing` |
| `modelai*` / `aliveai*` / `ig-influencer-scraper` | modelai | `~/n8n-workspace/projects/ModelAI-Agency` |
| `polymarket*` / `oztrader*` / `personal-violation-watcher` | polymarket | `~/polymarket` |
| `upwork-*` / `lead-approval-bot` | jobsearch | `~/n8n-workspace/_resources/freelance` |
| `ci-shepherd` / `failure-shepherd` / other | infra | `~/n8n-workspace` |

Edit `OWNERS` list in script to add new prefixes.

## Enable / disable

```bash
launchctl load ~/Library/LaunchAgents/com.oz.failure-shepherd.plist     # every 10min
launchctl unload ~/Library/LaunchAgents/com.oz.failure-shepherd.plist
failure-shepherd run                                                    # manual fire
```

Default: **disabled**.

## Safety

- 6h cooldown per routine prevents spawn-spam
- Spawned Codex sessions are told to *propose*, not push
- Repo dir existence checked before spawn
- All actions logged to `~/.failure-shepherd.log`

## Together with `routines health`

`routines health` = read-only audit (you look)
`failure-shepherd run` = autonomous response (machine acts)

Use both:
- Run `routines health` at standup to see the landscape
- Enable `failure-shepherd` to triage overnight
