# /handoff — Save Everything for Next Session

Save full working context so the next agent (or you tomorrow) can pick up seamlessly.

## Instructions for Claude:

### Step 1: Detect Workspace
Check tmux session name first (`tmux display-message -p '#S'`), then CWD.

**All `ws` sessions are standalone** (1 session = 1 project):

| Session | workspace_id | Directory |
|---------|-------------|-----------|
| `jobsearch` | jobsearch | `~/n8n-workspace/_resources/freelance` |
| `quantacore` | quantacore | `~/quantacore` |
| `openclaw` | openclaw | `~/n8n-workspace/projects/OpenClaw` |
| `testiglow` | testiglow | `~/testiglow` |
| `rideslick` | rideslick | `~/rideslick` |
| `turkiyeglow` | turkiyeglow | `~/turkiyeglow` |
| `housing` | housing | `~/housing` |
| `glowmancer` | glowmancer | `~/n8n-workspace/projects/Glowmancer` |
| `reddit` | reddit | `~/n8n-workspace/projects/Reddit` |
| `modelai` | modelai | `~/n8n-workspace/projects/ModelAI-Agency` |
| `modelai_isla` | modelai_isla | same dir as modelai |
| `modelai_arya` | modelai_arya | same dir as modelai |
| `portfolio` | portfolio | `~/oz-portfolio` |
| `infra` | infra | `~/n8n-workspace` |
| `polymarket` | polymarket | `~/polymarket` |
| `accountant` | financial | `~/financial` |
| `dashboard` | infra | `~/oz-dashboard/oz-desktop` |

### Step 2: Check Pre-Compact Saves

```sql
SELECT summary, done_summary, created_at FROM handoff_log
WHERE workspace_id = '{WORKSPACE_ID}' AND from_agent = 'pre-compact'
AND created_at > NOW() - INTERVAL '8 hours'
ORDER BY created_at DESC LIMIT 3;
```

Include any pre-compact work in your done_summary.

### Step 3: Save to Supabase

**IMPORTANT:** next_steps, blockers, learnings_extracted are ARRAY[] columns. tasks_completed and tasks_created are also ARRAY[].

```bash
~/.claude/scripts/db "INSERT INTO handoff_log (workspace_id, from_agent, summary, done_summary, next_steps, blockers, learnings_extracted, tasks_completed, tasks_created) VALUES (
  '{WORKSPACE_ID}',
  '$(hostname)-$(date +%H%M)',
  '{1-3 sentence summary}',
  '{FULL bullet list of ALL work done}',
  ARRAY['{step 1}','{step 2}']::text[],
  ARRAY['{blocker 1}']::text[],
  ARRAY['{learning 1}']::text[],
  ARRAY['{task_id}']::text[],
  ARRAY['{task_id}']::text[]
)"
```

Use `ARRAY[]::text[]` for empty arrays. Escape single quotes with `''`.

### Step 4: Update Tasks in Supabase

```bash
# Completed tasks
~/.claude/scripts/db "UPDATE task_state SET status='DONE', completed_at=NOW(), notes=COALESCE(notes,'')||E'\n{summary}' WHERE task_id='{ID}'"

# In-progress tasks
~/.claude/scripts/db "UPDATE task_state SET notes=COALESCE(notes,'')||E'\n[$(date +%m-%d)] {what was done, what remains}', updated_at=NOW() WHERE task_id='{ID}'"
```

### Step 5: Save Learnings (Supabase + Local .learnings/)

**5a. Push to Supabase** (same as before):

Valid categories: `fix`, `pattern`, `optimization`, `workaround`, `architecture`, `tool_discovery`

```bash
~/.claude/scripts/db "INSERT INTO agent_learnings (workspace_id, agent_role, category, issue, resolution) VALUES ('{WORKSPACE_ID}', 'main', '{category}', '{issue}', '{resolution}')"
```

**5b. Sync local `.learnings/` to Supabase:**

Check if `{PROJECT_DIR}/.learnings/` exists. If it does:
1. Read `ERRORS.md` and `LEARNINGS.md` for any entries with `**Status**: pending`
2. For each pending entry, push to Supabase `agent_learnings`:
   - Map `correction`/`knowledge_gap` → `fix`, `best_practice` → `pattern`
   - Use the entry's Summary as `issue`, Suggested Action as `resolution`
3. Mark synced entries as `**Status**: synced` in the local file
4. If `.learnings/` doesn't exist, skip this step silently

**5c. Create `.learnings/` if missing** (first time only):

```bash
mkdir -p {PROJECT_DIR}/.learnings
```

This enables the `/self-improving-agent` skill to log errors/learnings locally between handoffs.

### Step 6: UPDATE SESSION FILE (MANDATORY — THIS IS THE RICHEST MEMORY)

**This is the most critical step.** Session files are the richest context that `/boot` reads on every startup.

Find or create the session file. Check these locations IN ORDER:
1. `{PROJECT_DIR}/sessions/{WORKSPACE_ID}.md` (preferred — lives with project)
2. `~/n8n-workspace/sessions/{WORKSPACE_ID}.md` (fallback)

If neither exists, create option 1 (make the `sessions/` dir if needed).

**Update the session file with:**
- Date header: `## Session — {YYYY-MM-DD}`
- What was done (detailed, with file paths and specifics)
- Key decisions made and WHY
- API discoveries, tool comparisons, configs found
- Gotchas, bugs fixed, workarounds
- Current state of work
- What needs to happen next

**Rules:**
- APPEND new session entries at the TOP (newest first, below the title)
- Keep previous session entries — they're valuable context
- Be DETAILED — this is what future agents read. Include file paths, IDs, configs, commands
- If the file is over 500 lines, trim the OLDEST entries at the bottom
- This replaces the old pattern of saving to Supabase and hoping someone reads it

### Step 7: UPDATE LEARNINGS.md and GOALS.md (EXTRACT FROM SESSION)

Session files are raw history. Now extract structured knowledge from this session into:

**LEARNINGS.md** — Append new entries with date tags:
```markdown
- [MM-DD] {category}: {what you learned} — {why it matters}
```
Categories: fix, pattern, optimization, workaround, architecture, tool_discovery, gotcha
Only add genuinely new learnings — not stuff already there.

**GOALS.md** — Update milestone checkboxes:
- Check off `[x]` completed milestones
- Add new goals/milestones discovered during this session
- Move priorities up/down based on current reality

If LEARNINGS.md or GOALS.md don't exist, create them from the session file content.

### Step 8: UPDATE CLAUDE.md AGENT MEMORY (SECONDARY — for quick facts)

CLAUDE.md Agent Memory is for SHORT permanent facts (max 30 lines). Session file is for DETAILED history.

Find the `## Agent Memory` section at the bottom of the project's CLAUDE.md. If it doesn't exist, create it.

**Add/update entries for:**
- Key file paths discovered or created (e.g., "Resume at resumes/qa_sdet.md")
- Important decisions made (e.g., "Using Playwright not Selenium for E2E tests")
- Credentials/config locations (e.g., "Stripe key in .env.local")
- Current state of the project (e.g., "Auth flow complete, payment flow next")
- API quirks or gotchas (e.g., "n8n webhook must use /webhook/ not /webhook-test/")
- External service states (e.g., "Apify credits exhausted")
- Anything you wish you knew when you started this session

**Format:**
```markdown
## Agent Memory
> Auto-updated by /handoff. Persistent facts that survive across sessions.
> Add new learnings here: "Update CLAUDE.md so you don't make that mistake again."

- **fact label:** fact value
- **fact label:** fact value
```

**Rules:**
- Only add **permanently true** facts — not session-specific state
- Remove outdated entries when things change
- Keep it under 30 lines — be concise
- If a fact already exists, update it rather than duplicate
- Think: "What would I need to know if I woke up with amnesia tomorrow?"

### Step 8b: Write .continue-here.md (EXACT RESUME POINT)

Write `{PROJECT_DIR}/.continue-here.md` so the next `/boot` can resume instantly:

```bash
cat > {PROJECT_DIR}/.continue-here.md << 'CONTINUE'
# Continue Here
> Written by /handoff at {ISO_TIMESTAMP}

## Exact Position
- **Working on:** {current task — be specific}
- **Status:** {percentage or description, e.g. "80% — API done, UI remaining"}
- **Files open:** {recently modified files, full paths}

## What Was Just Done
{bullet list of completed items this session}

## What Remains
{bullet list of next steps, in priority order}

## Blockers
{any blockers, or "None"}
CONTINUE
```

**Rules:**
- Always overwrite (not append) — this is a snapshot, not a log
- Be specific about file paths and function names
- "Files open" = files you modified in the last few tool calls
- This file is ephemeral — `/boot` ignores it after 24 hours

### Step 8c: Update STATE.md (CUMULATIVE PROJECT FACTS)

Check if `{PROJECT_DIR}/STATE.md` exists.

**If it exists:** Update it with any new decisions, blockers, or architecture choices from this session. Remove resolved blockers. Update dates.

**If it doesn't exist:** Create it from this template:

```markdown
# STATE.md — {PROJECT_NAME}
> Cumulative project facts. Updated by /handoff, read by /boot.
> Last updated: {ISO_DATE}

## Current Architecture
- {key architecture decisions, e.g. "Next.js 15 + Supabase + Stripe"}
- {deployment info, e.g. "Deployed on Vercel, DB on Supabase"}

## Active Decisions
- [{DATE}] {decision and reasoning}

## Current Blockers
- {blocker or "None"}

## Key Facts
- {important paths, URLs, credentials locations}
- {API quirks, gotchas, workarounds}
```

**Rules:**
- STATE.md is cumulative — add new facts, don't clear old ones (unless outdated)
- Keep it under 100 lines — this is a quick-reference, not a session log
- Remove blockers when they're resolved (move to "Resolved" section if you want history)
- Always update the "Last updated" date

### Step 8d: Sync to Google Sheets
```bash
~/clawd-team/.venv/bin/python3 ~/clawd-team/oz-orchestration/lib/sheets_supabase_sync.py push 2>/dev/null &
```

### Step 9: Confirm
```
✅ Handoff saved:
   Session file: {path} ({N} lines added)
   .continue-here.md: written ({PROJECT_DIR}/.continue-here.md)
   STATE.md: updated/created ({PROJECT_DIR}/STATE.md)
   Supabase: handoff_log + {N} tasks + {N} learnings
   CLAUDE.md Agent Memory: {N} entries added/updated
   Sheets: syncing
   Pre-compact saves merged: {N or 0}
```

ARGUMENTS: $ARGUMENTS
