---
description: "Emergency handoff — capture ALL projects, sync everything, generate state"
allowed-tools: Bash, Read
user-invocable: true
---

# /handoff-all — Full System Handoff

Trigger immediate handoff for ALL active workspaces. Use before leaving, sleeping, or switching contexts.

## What It Does

1. Captures all active tmux sessions
2. Runs handoff processor for each captured workspace
3. Syncs Supabase <-> Sheets (pull + push)
4. Generates fresh CURRENT_STATE.md
5. Sends summary to n8n (→ Telegram + Discord)

## Instructions

Run the full periodic sync script immediately:

```bash
bash ~/clawd-team/oz-orchestration/lib/periodic_sync.sh 2>&1
```

Then show the sync status:

```bash
~/clawd-team/.venv/bin/python3 ~/clawd-team/oz-orchestration/lib/sheets_supabase_sync.py status 2>&1
```

Then show a quick summary from Supabase:

```bash
~/.claude/scripts/db "SELECT workspace_id, count(*) FILTER (WHERE status = 'TODO') as todo, count(*) FILTER (WHERE status IN ('IN_PROGRESS','WIP')) as wip, count(*) FILTER (WHERE status = 'DONE') as done FROM task_state GROUP BY workspace_id ORDER BY workspace_id" 2>&1
```

## Output

Display results as:

```
FULL HANDOFF COMPLETE

Captured Sessions: X
Handoffs Processed: Y
Tasks Synced: Z

| Project      | TODO | WIP | DONE |
|-------------|------|-----|------|
| ...         | ...  | ... | ...  |

CURRENT_STATE.md regenerated.
Next agent can /boot to resume.
```

## Arguments
$ARGUMENTS — optional: `quiet` (no Telegram notification)
