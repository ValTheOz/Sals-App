# /boot — Full Context Load + Start Working

Startup command for workspace agents. Loads ALL context, then works.

## Arguments
$ARGUMENTS

- `/boot` → Load context, show tasks, ask what to work on
- `/boot auto` → Load context, auto-start working through tasks

## Instructions

### Step 1: Detect Workspace
Check **tmux session name** first (`tmux display-message -p '#S'`), then CWD.

**All workspaces are standalone** (`ws <name>` = 1 session = 1 project):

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
| `modelai_isla` | modelai_isla | `~/n8n-workspace/projects/ModelAI-Agency` |
| `modelai_arya` | modelai_arya | `~/n8n-workspace/projects/ModelAI-Agency` |
| `portfolio` | portfolio | `~/oz-portfolio` |
| `infra` | infra | `~/n8n-workspace` |
| `polymarket` | polymarket | `~/polymarket` |
| `accountant` | financial | `~/financial` |
| `dashboard` | infra | `~/oz-dashboard/oz-desktop` |
| `dev` | dev | `~/n8n-workspace` |

**`ws dev` is a standalone session for cross-project dev work (TestiGlow/RideSlick/TurkiyeGlow context).**

### Step 2: Load Memory — PREFER PROJECT MCP IF AVAILABLE

**🚀 Step 2a — Project MCP first (saves ~95% of cold-boot tokens)**

If this project has its own MCP (visible in your tool list as `mcp__{workspace_id}__*`), use those tools INSTEAD of reading the bulk files below. Known projects with MCPs:

| Workspace | MCP tools available | What to call at boot |
|---|---|---|
| `modelai` | `mcp__modelai__get_state`, `__open_loops`, `__recent_work`, `__known_issues`, `__search_memory`, `__session_tail` | `get_state()` + `open_loops()` (~3KB total) |
| (others as added) | — | — |

**If the project has an MCP:**
1. Call `mcp__{workspace}__get_state()` → renders Active phase + blockers + recent commits + last sessions
2. Call `mcp__{workspace}__open_loops()` → renders active tasks + uncommitted files + last handoff
3. **SKIP** reading CLAUDE.md / KNOWN_ISSUES.md / LEARNINGS.md / session-tail. The MCP already extracted what matters.
4. Still read `.continue-here.md` (Source 0a below) — it's tiny and contains the exact resume hint.
5. On demand during the session: call `mcp__{workspace}__search_memory(query)` instead of grepping files; `__session_tail(N)` if you genuinely need the narrative; `__known_issues(grep=...)` for filtered blockers.

**If the project does NOT have an MCP, fall through to the file-based loading below.**

---

**Source 0a — .continue-here.md (HIGHEST PRIORITY — CHECK FIRST):**
Check if `{PROJECT_DIR}/.continue-here.md` exists:
```bash
stat -f "%m" {PROJECT_DIR}/.continue-here.md 2>/dev/null
```
If it exists AND is less than 24 hours old, read it FIRST — this is the exact resume point from the last session.
Show it prominently at the TOP of the briefing:
```
⏩ RESUME POINT FOUND (from {timestamp})
   Working on: {current task}
   Status: {status}
   What remains: {bullet list}
```
If the file is older than 24 hours, mention it but note it's stale: `"⏩ Stale resume point ({age}) — verify before continuing"`

**Source 0b — STATE.md (cumulative project facts):**
Check if `{PROJECT_DIR}/STATE.md` exists. If yes, read it — this contains current decisions, blockers, architecture choices, and key facts that accumulate across sessions. It's faster than reading the full session file for quick orientation.
Show key items in briefing:
```
📌 STATE: {N} decisions | {N} blockers | Last updated: {date}
```

**Source 0c — KNOWN_ISSUES.md (recurring bugs & solutions):**
Check if `{PROJECT_DIR}/KNOWN_ISSUES.md` exists. If yes, **read it completely** — this contains problems that agents have hit multiple times with their root causes and fixes. This prevents you from repeating the same mistakes.
Show in briefing:
```
⚠️ KNOWN ISSUES: {N} documented — read before starting work
```
If you're about to do something that matches a known issue (e.g., calling n8n API, using AliveAI, uploading to HeyGen), **check KNOWN_ISSUES.md first**.

**Source 1 — Session File (RICHEST CONTEXT — READ THIS FIRST):**
Session files contain detailed work history, decisions, strategies, and discoveries from previous sessions. Check these locations IN ORDER — use the first one found:
1. `{PROJECT_DIR}/sessions/{WORKSPACE_ID}.md`
2. `~/n8n-workspace/sessions/{WORKSPACE_ID}.md`

**All session files are centralized at `~/n8n-workspace/sessions/`:**

| workspace_id | Session file |
|-------------|-------------|
| modelai / modelai_isla / modelai_arya | `~/n8n-workspace/sessions/modelai.md` |
| glowmancer | `~/n8n-workspace/sessions/glowmancer.md` |
| reddit | `~/n8n-workspace/sessions/reddit.md` |
| jobsearch | `~/n8n-workspace/sessions/jobs.md` |
| testiglow | `~/n8n-workspace/sessions/testiglow.md` |
| rideslick | `~/n8n-workspace/sessions/rideslick.md` |
| turkiyeglow | `~/n8n-workspace/sessions/turkiyeglow.md` |
| polymarket | `~/n8n-workspace/sessions/polymarket.md` |
| dev | `~/n8n-workspace/sessions/dev.md` |
| infra / dashboard | `~/n8n-workspace/sessions/dashboard.md` |
| quantacore | `~/n8n-workspace/sessions/quantacore.md` |
| portfolio | `~/n8n-workspace/sessions/portfolio.md` |
| housing | `~/n8n-workspace/sessions/housing.md` |
| financial | `~/n8n-workspace/sessions/financial.md` |
| openclaw | `~/n8n-workspace/sessions/openclaw.md` |

**If the session file is over 500 lines, only read the LAST 300 lines** (most recent sessions) to save context. Mention that older sessions exist and may be archived at `~/n8n-workspace/sessions/archive/`. If the file is 500 lines or under, read the entire file. The file contains strategies, backtest results, API discoveries, tool comparisons, voice IDs, pipeline configs — everything from past sessions that agents keep forgetting.

**Source 2 — Project CLAUDE.md files (MOST IMPORTANT for architecture):**
The harness auto-loads up to 4 instruction files per directory (CLAUDE.md, CLAUDE.local.md, .claude/CLAUDE.md, .claude/instructions.md) but TRUNCATES each at 4K chars (12K total). Projects have been split into 3 files:
- `CLAUDE.md` — Core rules, quick ref, endpoints, dev rules
- `CLAUDE.local.md` — Business context, pricing, GTM
- `.claude/CLAUDE.md` — Agent Memory (persistent learnings across sessions)

Read `.claude/CLAUDE.md` for Agent Memory. If it doesn't exist yet (old project), the Agent Memory section may still be at the bottom of CLAUDE.md — but it's likely truncated/invisible to the harness.

**Source 3 — Last Handoff (Supabase):**
```bash
python3 ~/clawd-team/oz-orchestration/lib/state_reader.py --workspace {WORKSPACE_ID} --agent main
```
This returns: last handoff summary, open tasks, blockers, accumulated learnings.

**Source 3b — Pre-Compact Saves:**
```sql
SELECT from_agent, summary, done_summary, created_at FROM handoff_log
WHERE workspace_id = '{WORKSPACE_ID}' AND from_agent = 'pre-compact'
AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC LIMIT 3;
```

**Source 4 — Shared Config:**
Read `~/.claude/shared-config.md` for credential locations, shared links, and cross-project services.

**Source 5 — Cross-Project Status:**
Read `~/n8n-workspace/CURRENT_STATE.md` for status across all projects (auto-generated every 4h).

**Source 6 — Local Learnings (`.learnings/`):**
Check if `{PROJECT_DIR}/.learnings/` exists. If it does:
1. Read `ERRORS.md` — check for `**Status**: pending` entries (unresolved errors from last session)
2. Read `LEARNINGS.md` — check for pending corrections, best practices, knowledge gaps
3. Show count in briefing: `📝 Pending learnings: {N} errors, {N} learnings`
4. If any are `**Priority**: high` or `critical`, highlight them in the briefing
This integrates with the `/self-improving-agent` skill that logs issues between sessions.

**Source 7 — MemPalace (Semantic Memory):**
Search the MemPalace for relevant context about the current workspace. Run these two searches:
```bash
python3 -m mempalace search "{workspace_id} recent decisions" --limit 5
python3 -m mempalace search "{workspace_id} current work" --limit 3
```
Also get the total memory count:
```bash
python3 -m mempalace status 2>&1 | head -3
```
Show results in briefing:
```
🧠 MemPalace: {N} total memories | Top hits for {workspace_id}:
   - {result 1 summary — first line of match text}
   - {result 2 summary}
   - {result 3 summary}
```
If searches return no results for the workspace, show: `🧠 MemPalace: {N} total memories | No specific hits for {workspace_id}`

MemPalace is also available via MCP tools (`mcp__mempalace__*`) during the session for ad-hoc recall. Use it when you need to remember something from a past session or another project.

### Step 3: Query Active Tasks

For **combined sessions**, use `IN` to query ALL workspace IDs:
```sql
-- Example for "glow" session (glowmancer + reddit):
SELECT workspace_id, task_id, title, status, phase, priority, description, possible_issues, manual_work_needed, blocked_reason
FROM task_state
WHERE workspace_id IN ('glowmancer', 'reddit')
  AND status IN ('TODO', 'IN_PROGRESS', 'BLOCKED')
ORDER BY
  CASE WHEN status = 'IN_PROGRESS' THEN 0 WHEN status = 'TODO' THEN 1 ELSE 2 END,
  CASE WHEN priority = 'P0' THEN 0 WHEN priority = 'P1' THEN 1 WHEN priority = 'P2' THEN 2 ELSE 3 END,
  sort_order, created_at;
```

For **standalone sessions**, use single workspace_id:
```sql
SELECT task_id, title, status, phase, priority, description, possible_issues, manual_work_needed, blocked_reason
FROM task_state
WHERE workspace_id = '{WORKSPACE_ID}'
  AND status IN ('TODO', 'IN_PROGRESS', 'BLOCKED')
ORDER BY
  CASE WHEN status = 'IN_PROGRESS' THEN 0 WHEN status = 'TODO' THEN 1 ELSE 2 END,
  CASE WHEN priority = 'P0' THEN 0 WHEN priority = 'P1' THEN 1 WHEN priority = 'P2' THEN 2 ELSE 3 END,
  sort_order, created_at;
```

### Step 3b: Discover All Available Skills

**IMPORTANT: Every agent must know the full skill arsenal, not just project-specific ones.**

**Step A — Scan installed skills (ALWAYS do this):**
```bash
ls ~/.claude/skills/ | wc -l  # total count
ls ~/.claude/skills/           # full list
```
This gives you the real, current list of all installed `/commands`. Mention the total count in the briefing.

**Step B — Read project-relevant skills from session file:**
Session files have a `## Skills` section with "Key for this project" listing the 3-5 most relevant commands. Show these prominently in the briefing.

**Step C — Show in briefing:**
```
Skills: {N} installed. Key: /skill1, /skill2, /skill3
Full catalog: ~/.claude/shared-config.md
```

**Rules:**
- `/upload-post` — DO NOT post without Oz approval. Key: `~/.claude/credentials/upload-post.json`
- If a task could benefit from a skill you haven't used before, check `~/.claude/skills/{name}/SKILL.md` for docs
- Full skill catalog by category is in `~/.claude/shared-config.md`

### Step 4: Show Briefing

For **combined sessions**, show a briefing PER PROJECT, then a combined task table:
```
🚀 GLOW Agent — Boot Complete (2 projects)

── Glowmancer ──
📋 Tasks: {N} TODO | {N} IN_PROGRESS | {N} BLOCKED
🔄 Last handoff: {date} — {summary}
⚠️ Blockers: {list or "None"}

── Reddit ──
📋 Tasks: {N} TODO | {N} IN_PROGRESS | {N} BLOCKED
🔄 Last handoff: {date} — {summary}
⚠️ Blockers: {list or "None"}

💡 Key learnings: {top 3 across all projects}
```

Then show the combined task table (workspace_id, task_id, title, status, priority).

For **standalone sessions**, show the single-project briefing:
```
🚀 {PROJECT_NAME} — Boot Complete

📋 Tasks: {N} TODO | {N} IN_PROGRESS | {N} BLOCKED
🔄 Last handoff: {date} — {summary}
⚠️ Blockers: {list or "None"}
💡 Key learnings: {top 3 from state_reader}
📝 Pending .learnings/: {N} errors, {N} learnings (if .learnings/ exists)
🔧 Skills: {total_count} installed. Key: {project-relevant skills from session file}
   Full catalog: ~/.claude/shared-config.md
```

### Step 5: Mode Decision

**If `/boot` (no args):** Show the briefing, then ask "What should we work on, Oz?"

**If `/boot auto`:** Enter autonomous work loop:

#### Auto Loop:
1. **Pick** — Resume IN_PROGRESS first, then first TODO by priority. Skip `manual_work_needed = TRUE`.
2. **Claim** — `~/.claude/scripts/db "UPDATE task_state SET status='IN_PROGRESS', started_at=NOW(), assigned_agent='$(hostname)-$(date +%H%M)' WHERE task_id='{ID}' AND status='TODO'"`
3. **Work** — Execute the task. If blocked, mark BLOCKED with reason and continue.
4. **Complete** — `~/.claude/scripts/db "UPDATE task_state SET status='DONE', completed_at=NOW(), notes=COALESCE(notes,'')||E'\n{summary}' WHERE task_id='{ID}'"`
5. **Loop** — Go to 1. Stop when all tasks are done/blocked/manual.

Show summary when done:
```
✅ SESSION COMPLETE — {N} done | {N} blocked | {N} remaining
```

## Important
- **Read** via `mcp__postgres__query` (MCP, fast)
- **Write** via `~/.claude/scripts/db` (Bash, has write access)
- Always escape single quotes in SQL: replace `'` with `''`
- Don't skip steps — claim before working, complete after finishing
