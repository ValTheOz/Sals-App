---
name: "res"
description: "Quick resume — read .continue-here.md + KNOWN_ISSUES.md + last handoff"
---

# /res — Quick Resume Session

Lightweight version of /boot. Reads the 3-layer memory (resume point, known issues, last handoff) and shows where you left off.

Use `/boot` for full context load with tasks. Use `/res` for quick "where was I?"

## Arguments
$ARGUMENTS

- `/res` → Auto-detect workspace, show resume point
- `/res modelai` → Resume specific workspace

## Instructions

### Step 1: Detect Workspace

```bash
tmux display-message -p '#S' 2>/dev/null
```

If argument provided, use that. Otherwise map tmux session name.

**Matching rules (in order):**
1. Exact match in the table below
2. Prefix match: if argument starts with a known workspace name (e.g. `polymarket-data` → `polymarket`, `modelai-content` → `modelai`)
3. Tmux session name fallback
4. Current working directory basename

| Session | workspace_id | Project Dir |
|---------|-------------|-------------|
| `modelai` / `modelai_isla` / `modelai_arya` | modelai | `~/n8n-workspace/projects/ModelAI-Agency` |
| `infra` / `dashboard` | infra | `~/n8n-workspace` |
| `testiglow` | testiglow | `~/testiglow` |
| `rideslick` | rideslick | `~/rideslick` |
| `turkiyeglow` | turkiyeglow | `~/turkiyeglow` |
| `quantacore` | quantacore | `~/quantacore` |
| `glowmancer` | glowmancer | `~/n8n-workspace/projects/Glowmancer` |
| `reddit` | reddit | `~/n8n-workspace/projects/Reddit` |
| `polymarket` | polymarket | `~/polymarket` |
| `housing` | housing | `~/housing` |
| `jobsearch` | jobsearch | `~/n8n-workspace/_resources/freelance` |
| `dev` | dev | `~/n8n-workspace` |
| `portfolio` | portfolio | `~/oz-portfolio` |
| `accountant` / `financial` | financial | `~/financial` |

**Important:** If the argument has a suffix (e.g. `polymarket-data`, `polymarket-weather`), strip the suffix to find the workspace match. Do NOT say "not recognized" — always resolve to the best matching workspace.

### Step 2: Read 3 Layers (Parallel)

Read all three in parallel — they're independent:

1. **`.continue-here.md`** in `{PROJECT_DIR}/` — the resume breadcrumb
2. **`KNOWN_ISSUES.md`** in `{PROJECT_DIR}/` — recurring bugs & fixes
3. **Last Supabase handoff**:
```sql
SELECT from_agent, summary, done_summary, created_at
FROM handoff_log
WHERE workspace_id = '{workspace_id}'
ORDER BY created_at DESC LIMIT 1;
```

### Step 3: Show Resume Briefing

```
📍 RESUME — {workspace_id}

⏩ CONTINUE FROM:
{contents of .continue-here.md, or "No resume point found"}

⚠️ KNOWN ISSUES: {N} documented
{list first 3 issue titles from KNOWN_ISSUES.md}

🔄 LAST HANDOFF: {date} ({from_agent})
{summary from handoff_log}

💡 For full context with tasks: /boot
```

### Step 4: Ready

Don't ask "what should we work on?" — the .continue-here.md already says what needs doing. Just show the briefing and wait for Oz's instruction.

## Rules

- **NEVER ask which session** — auto-detect from tmux or argument
- **ALWAYS show the full briefing** — even if /res was already run in this conversation. Never dismiss with "already loaded" or "see above". The user may have scrolled away or be in a different pane.
- **Fast** — no task queries, no full session file read, just the 3 layers
- **Session file optimization** — if /res ever needs to reference the session file for context, only read the last 300 lines if the file exceeds 500 lines. Older sessions may be archived at `~/n8n-workspace/sessions/archive/`
- If .continue-here.md is older than 48 hours, flag it: `"⏩ Stale resume point ({age}). Run /boot for fresh context."`
- If no .continue-here.md exists, say so and suggest `/boot`
