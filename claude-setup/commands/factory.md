---
description: "Factory status dashboard — full system overview"
allowed-tools: Bash, Read
user-invocable: true
---

# /factory — Factory Status Dashboard

Display a comprehensive dashboard of the entire Oz Factory system.

## Steps

1. **Read factory.json**: `~/clawd-team/factory.json` — get infrastructure config, webhooks, pipelines
2. **Read workspaces.json**: `~/clawd-team/workspaces.json` — get all workspace definitions
3. **Check active tmux sessions**: `tmux ls 2>/dev/null` — count active agent sessions
4. **Run sync status**: `python3 ~/clawd-team/oz-orchestration/lib/sheets_supabase_sync.py status` — data freshness
5. **Check LaunchAgents**: `launchctl list | grep com.oz` — verify periodic + nightly agents
6. **Check n8n health**: `curl -s --max-time 5 https://n8n.themodelai.agency/healthz`

## Output Format

Display as a multi-section dashboard:

### Projects

| Icon | Project | Type | Priority | Agents | Frozen |
|------|---------|------|----------|--------|--------|
| (from workspaces.json) |

### Pipelines

| Project | Trigger | Steps | Webhooks |
|---------|---------|-------|----------|
| (from factory.json pipelines) |

### Infrastructure

| Service | Status | URL |
|---------|--------|-----|
| n8n Production | (health check result) | https://n8n.themodelai.agency |
| Periodic Sync | (launchctl status) | every 4h |
| Nightly Agent | (launchctl status) | 2:00 AM |

### Sync Status

Show task counts from sync status output.

### Active Sessions

Show tmux session list with count.

### Webhooks

| Name | Path | Workflow ID |
|------|------|-------------|
| (from factory.json webhooks) |

Keep the output scannable. Use bold for key numbers. Show health/status with checkmarks or X marks.
