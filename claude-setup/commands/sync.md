---
description: "Trigger Sheets/Supabase sync and show status"
allowed-tools: Bash, Read
user-invocable: true
---

# /sync — Sheets <-> Supabase Sync

Run the bidirectional sync between Google Sheets and Supabase task_state.

**Argument:** `$ARGUMENTS`

## Behavior

Based on the argument:

- **No args / `status`**: Run `python3 ~/clawd-team/oz-orchestration/lib/sheets_supabase_sync.py status` and display the results as a formatted dashboard table showing:
  - Task counts by status (TODO, IN_PROGRESS, DONE, BLOCKED)
  - Recent handoffs (last 5)
  - Open blockers count
  - Active agent runs

- **`seed`**: Run `python3 ~/clawd-team/oz-orchestration/lib/sheets_supabase_sync.py seed` — initial load from Google Sheets into Supabase. Show task count after.

- **`pull`**: Run `python3 ~/clawd-team/oz-orchestration/lib/sheets_supabase_sync.py pull` — refresh Sheets data into Supabase. Show updated counts.

- **`push`**: Run `python3 ~/clawd-team/oz-orchestration/lib/sheets_supabase_sync.py push` — push completed tasks from Supabase back to Sheets. Show what was updated.

- **`full`**: Run pull + push + blockers in sequence:
  1. `python3 ~/clawd-team/oz-orchestration/lib/sheets_supabase_sync.py pull`
  2. `python3 ~/clawd-team/oz-orchestration/lib/sheets_supabase_sync.py push`
  3. `python3 ~/clawd-team/oz-orchestration/lib/sheets_supabase_sync.py blockers`
  Then show status.

## Output Format

Always show results as a clean table:

```
Sync Status
| Metric          | Count |
|-----------------|-------|
| TODO            | 57    |
| IN_PROGRESS     | 1     |
| DONE            | 12    |
| BLOCKED         | 0     |
| Open Blockers   | 0     |
| Active Runs     | 0     |
| Last Sync       | ...   |
```
