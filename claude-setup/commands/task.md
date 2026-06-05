# /task — Task Manager

Manage tasks from `task_state` in Supabase. Use the `db` helper at `~/.claude/scripts/db` for writes.

## Workspace Detection
First check **tmux session name** (`tmux display-message -p '#S'`), then fall back to directory.

**Tmux session name → workspace_id** (priority — handles shared dirs):
- `glowmancer` → `glowmancer`
- `modelai` → `modelai`
- `job-search` → `jobs`
- `ride-slick` → `rideslick`
- `openclaw` → `openclaw`
- `reddit` → `reddit`
- `polymarket` → `polymarket`
- `testiglow` → `testiglow`
- `turkiyeglow` → `turkiyeglow`
- `infra` → `infra`

**Directory fallback** (if tmux name doesn't match):
- `projects/TestiGlow` → `testiglow`
- `projects/RideSlick` → `rideslick`
- `projects/OpenClaw` → `openclaw`
- `projects/PolymarketBot` → `polymarket`
- `projects/ModelAI-Agency` → `modelai`
- `projects/Reddit` → `reddit`
- `projects/TurkiyeGlow` → `turkiyeglow`
- `_resources/freelance` → `jobs`
- `n8n-workspace` (root) → `infra`

## Commands

### /task (no args) — Show my tasks
```sql
SELECT task_id, title, status, phase, priority, possible_issues, manual_work_needed
FROM task_state
WHERE workspace_id = '{WORKSPACE_ID}'
  AND status IN ('TODO', 'IN_PROGRESS')
ORDER BY CASE WHEN status = 'IN_PROGRESS' THEN 0 ELSE 1 END,
  CASE WHEN priority = 'P0' THEN 0 WHEN priority = 'P1' THEN 1 ELSE 2 END,
  sort_order, created_at;
```
Show as a clean table. Count P0/P1/P2. Ask what to work on.

### /task next — Auto-work loop
Pick the next task and work on it. When done, pick the next. Keep going until blocked or nothing left.

**Task selection priority:**
1. Any IN_PROGRESS task (resume first)
2. P0 TODO where `manual_work_needed` is FALSE/NULL
3. P1 TODO where `manual_work_needed` is FALSE/NULL
4. P2 TODO where `manual_work_needed` is FALSE/NULL

**Skip** tasks where `manual_work_needed = TRUE` — log "Skipping {TASK_ID}: needs manual work"

**The loop:**
1. **Query** tasks (SQL above but include `description, blocked_reason, manual_work_needed`)
2. **Pick** highest priority available task
3. **Claim** it: `~/.claude/scripts/db "UPDATE task_state SET status = 'IN_PROGRESS', started_at = NOW(), assigned_agent = '$(hostname)-$(date +%H%M)' WHERE task_id = '{TASK_ID}' AND status = 'TODO' RETURNING task_id, title"`
4. **Work** on it — read description, execute the work
5. **If blocked** → mark BLOCKED with reason, move to next task
6. **If done** → mark DONE with notes, move to next task
7. **If nothing left** → show summary and stop

**Stop conditions:**
- All tasks DONE
- All remaining tasks are BLOCKED or need manual work
- Show completion summary when stopping

### /task claim {TASK_ID} — Claim a task
```bash
~/.claude/scripts/db "UPDATE task_state SET status = 'IN_PROGRESS', started_at = NOW(), assigned_agent = '$(hostname)-$(date +%H%M)' WHERE task_id = '{TASK_ID}' AND status = 'TODO' RETURNING task_id, title, status"
```
Then read the task description and start working on it.

### /task done {TASK_ID} {NOTES} — Complete a task
```bash
~/.claude/scripts/db "UPDATE task_state SET status = 'DONE', completed_at = NOW(), notes = COALESCE(notes, '') || E'\n[' || TO_CHAR(NOW(), 'MM-DD HH24:MI') || '] DONE: {NOTES}' WHERE task_id = '{TASK_ID}' RETURNING task_id, status"
```

### /task block {TASK_ID} {REASON} — Block a task
```bash
~/.claude/scripts/db "UPDATE task_state SET status = 'BLOCKED', blocked_reason = '{REASON}' WHERE task_id = '{TASK_ID}' RETURNING task_id, status"
```

### /task comment {TASK_ID} {COMMENT} — Add a comment/note
```bash
~/.claude/scripts/db "UPDATE task_state SET notes = COALESCE(notes, '') || E'\n[' || TO_CHAR(NOW(), 'MM-DD HH24:MI') || '] {COMMENT}' WHERE task_id = '{TASK_ID}' RETURNING task_id, title, notes"
```

### /task add {WORKSPACE_ID} {TITLE} — Add a new task
```bash
~/.claude/scripts/db "INSERT INTO task_state (task_id, workspace_id, title, status, phase, priority, sort_order, created_at) VALUES (UPPER(LEFT('{WORKSPACE_ID}', 2)) || '-' || LPAD(CAST((SELECT COALESCE(MAX(CAST(SPLIT_PART(task_id, '-', 2) AS INT)), 0) + 1 FROM task_state WHERE workspace_id = '{WORKSPACE_ID}') AS TEXT), 3, '0'), '{WORKSPACE_ID}', '{TITLE}', 'TODO', 'backlog', 'P1', (SELECT COALESCE(MAX(sort_order), 0) + 10 FROM task_state WHERE workspace_id = '{WORKSPACE_ID}'), NOW()) RETURNING task_id, title, status"
```

### /task all — Show all projects summary
```sql
SELECT workspace_id, status, COUNT(*) as cnt
FROM task_state
GROUP BY workspace_id, status
ORDER BY workspace_id, status;
```

### /task describe {TASK_ID} — Show full task details
```sql
SELECT * FROM task_state WHERE task_id = '{TASK_ID}';
```

## Important
- **Read** via `mcp__postgres__query` (MCP, fast)
- **Write** via `~/.claude/scripts/db` (Bash, has write access)
- Always escape single quotes in notes: replace `'` with `''`
- After completing a task, automatically continue to next (don't ask)
- If a task is vague, interpret it reasonably and do your best
- Don't over-plan — just start doing the work

## Arguments
$ARGUMENTS
