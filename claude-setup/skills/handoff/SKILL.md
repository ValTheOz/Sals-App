---
name: "handoff"
description: "Save session context across all persistence layers — session file, .continue-here.md, GOALS.md, TODO.md, KNOWN_ISSUES.md, Supabase. Output format is compatible with the Status tab in every Oz dashboard."
---

# /handoff — Save Everything for Next Session

Smart handoff that updates ALL persistence layers so the next agent picks up exactly where you left off, AND every Oz dashboard's Status tab reflects the current state.

## 🚨 MANDATORY PRESERVATION CHECKLIST — DO NOT SKIP

**Before declaring handoff done, scan THIS conversation and confirm every item is captured. Each one has a designated home — if you skip a home, the knowledge is GONE after /clear.**

| What | Goes to | Why |
|---|---|---|
| Every **decision** ("we chose X because Y") | `mm add decision` + LEARNINGS.md | Future agents need to know WHY, not just what |
| Every **bug discovered + fix** | KNOWN_ISSUES.md (Recently Fixed section) + `mm add error` | Next agent hits same bug → finds the fix |
| Every **reusable insight** ("X works, Y doesn't") | LEARNINGS.md + `mm add insight` | Compounding knowledge across sessions |
| Every **new credential / account / API key** | `memory/{topic}_accounts.md` per global rule | Lost forever if not saved on creation |
| Every **active blocker** | KNOWN_ISSUES.md (BLOCKER: lines) | Dashboard surfaces these in red |
| Every **next step / pending work** | `.continue-here.md` (Next steps:) | The single resume signal for /boot |
| Every **architectural change** | Project's `.claude/CLAUDE.md` (≤4K!) | Persists across all future sessions |
| Every **file modified + WHY** | Session file (Files modified: + Decisions:) | Git diff shows what; session file shows why |
| **Session summary** (3-paragraph narrative) | `mcp__mempalace__mempalace_diary_write` | ChromaDB semantic search — recoverable by any future agent in any project |

## 🧠 Step 4c: Mempalace Diary (THE FINAL CHECKPOINT — DO NOT SKIP)

After all file/Supabase writes, call:

```
mcp__mempalace__mempalace_diary_write(
  agent="{workspace_id}",
  entry="""
{date} session summary.

WHAT SHIPPED: 3-5 sentences naming the concrete deliverables (files, features, decisions).

WHY IT MATTERS: 1-2 sentences on the business/technical reason.

WHAT'S OPEN: 1-2 sentences on what the next agent must continue.

KEY SURPRISES: anything non-obvious worth searching for later (gotchas, dead-ends ruled out, performance numbers).
"""
)
```

**Why this layer matters:** files get truncated, Supabase requires SQL knowledge, but mempalace does semantic search ("what did we decide about Codex memory?") across 1,008+ memories. Any future agent in any project can `mcp__mempalace__mempalace_search("topic")` and find this session. Without this step, the only way to recover the session is reading transcript files — slow and expensive.

**Rule of thumb:** if you can't answer "where did I save the decision about X?" — you didn't save it. Go back and save it.

**Token concern is REAL but secondary** — losing knowledge to /clear is a worse waste than long sessions. Always over-preserve, then clear.

## 💡 Stuck or running low on tokens? Don't open the Codex desktop app.

Codex desktop = ~3.5 GB RAM (Electron). Use `/codex:rescue` from inside this session instead — same auth, same model (GPT-5.4), terminal CLI ~100 MB. Hand off the task with a clear prompt and Codex CLI does the work without you context-switching to another app.

Use `/codex:rescue` when:
- Claude Code limit hit and you need to keep moving
- You want a second opinion / second pass on a hard problem
- Substantial coding task you'd rather delegate
- Deep root-cause investigation that would burn this session's context

## Arguments
$ARGUMENTS

- `/handoff` → Auto-detect workspace, save everything
- `/handoff modelai` → Save to specific workspace

## Critical Output Contract

Every dashboard's **Status tab** parses these files. You MUST write them in this exact format so the dashboard renders correctly:

| File | Section the dashboard parses |
|------|-----------------------------|
| `.continue-here.md` | `**Working on:** ...`, `**Status:** ...`, `**Next steps:**\n- bullet`, `- [ ] todo` checkboxes |
| `GOALS.md` | `## Phase N: ...` / `## Milestone N: ...` headings (status badges: ✓ done, ▶ active, ○ pending) + bullets under each |
| `TODO.md` | Pure `- [ ]` / `- [x]` markdown checklist |
| `KNOWN_ISSUES.md` | Bulleted blockers (`- BLOCKER: ...` lines surface immediately in red) |
| `LEARNINGS.md` | `- **Label:** detail` bullet lines |

## Instructions

### Step 1: Detect Workspace (NO ASKING)

Auto-detect — **never ask Oz which session**:

```bash
tmux display-message -p '#S' 2>/dev/null
```

Map tmux session → workspace_id → session file:

| Session | workspace_id | Session File | Project Dir |
|---------|-------------|-------------|-------------|
| `modelai` / `modelai_isla` / `modelai_arya` | modelai | `sessions/modelai.md` | `~/n8n-workspace/projects/ModelAI-Agency` |
| `infra` / `dashboard` | infra | `sessions/dashboard.md` | `~/n8n-workspace` (infra) or `~/oz-dashboard/oz-desktop` (dashboard) |
| `testiglow` | testiglow | `sessions/testiglow.md` | `~/testiglow` |
| `rideslick` | rideslick | `sessions/rideslick.md` | `~/rideslick` |
| `turkiyeglow` | turkiyeglow | `sessions/turkiyeglow.md` | `~/turkiyeglow` |
| `quantacore` | quantacore | `sessions/quantacore.md` | `~/quantacore` |
| `glowmancer` | glowmancer | `sessions/glowmancer.md` | `~/n8n-workspace/projects/Glowmancer` |
| `reddit` | reddit | `sessions/reddit.md` | `~/n8n-workspace/projects/Reddit` |
| `polymarket` | polymarket | `sessions/polymarket.md` | `~/polymarket` |
| `housing` | housing | `sessions/housing.md` | `~/housing` |
| `jobsearch` | jobsearch | `sessions/jobs.md` | `~/n8n-workspace/_resources/freelance` |
| `dev` | dev | `sessions/dev.md` | `~/n8n-workspace` |
| `portfolio` | portfolio | `sessions/portfolio.md` | `~/oz-portfolio` |
| `accountant` | financial | `sessions/financial.md` | `~/financial` |
| `oztraderr` | oztraderr | `sessions/oztraderr.md` | `~/OzTraderr` |
| `saas` | saas | `sessions/saas.md` | `~/n8n-workspace/projects/SaaS-Lab` |

### Step 2: Gather Context

Scan the conversation and extract:
1. **What was worked on** — files changed, features built, bugs fixed
2. **What was accomplished** — concrete deliverables
3. **Key decisions made** — architecture choices, tradeoffs, Oz's preferences
4. **Screenshots/references shared** — describe them (images can't be saved)
5. **Blockers or issues hit** — root causes
6. **What remains** — unfinished work, next logical steps
7. **New known issues discovered**

### Step 3: Write `.continue-here.md` (Resume Breadcrumb — DASHBOARD CRITICAL)

Write to `{PROJECT_DIR}/.continue-here.md` — **emoji-rich, dashboard-parseable** format:

```markdown
# 🧭 Continue Here — {workspace_id}
> 💾 Saved: {YYYY-MM-DD HH:MM} · 🤖 Agent: {tmux session}

**Working on:** {one-line description — shows up in Status tab "Where We Are"}

**Status:** {2-3 sentences: what's done vs what remains}

**Next steps:**
- 🎯 {concrete action 1 — top priority}
- 🎯 {concrete action 2}
- 🎯 {concrete action 3}

**Inline TODOs:**
- [ ] {pending — surfaces in dashboard with progress bar}
- [x] {done — checked off}
- [ ] {another pending item}

**Context:** {critical detail next agent MUST know — API keys, config changes, modified files}
```

**Rules:**
- Keep total file ≤ 30 lines
- Use `- [ ]` / `- [x]` for the inline TODOs (the dashboard counts these for the progress bar)
- Use `**Next steps:**` exactly — case-sensitive parsed by dashboard
- Add 🎯 emoji to each next step bullet for visual consistency

### Step 3b: Write `TODO.md` (if there are pending items beyond next steps)

If the project has a longer backlog, also write `{PROJECT_DIR}/TODO.md`:

```markdown
# ☑ TODO — {workspace_id}
> Updated: {YYYY-MM-DD}

## 🔥 Priority
- [ ] {high-priority item}
- [ ] {high-priority item}

## 📋 Backlog
- [ ] {normal item}
- [ ] {normal item}

## ✅ Recently Done
- [x] {completed item — keep last ~10}
```

The dashboard merges TODO.md items with `.continue-here.md` checkboxes for the progress bar.

### Step 4: Append to Session File

Append a new section to `~/n8n-workspace/sessions/{SESSION_FILE}` with emoji-rich headings:

```markdown
### 📅 Session — {YYYY-MM-DD} ({brief title})

**✅ What was done:**
- {bullet list of concrete accomplishments}

**🧠 Decisions:**
- {choices made and WHY}

**📂 Files modified:**
- {key files, not every file}

**⏭ Still pending:**
- {what wasn't finished}

**💡 Notes for next agent:**
- {gotchas, context, important details}
```

**Rules:**
- New section ≤ 40 lines
- Concrete details ("Fixed AliveAI URL expiry in MasterFlow" not "Made improvements")
- If session file > 600 lines, warn: `> ⚠️ Session file is {N} lines. Archive older sections to ~/n8n-workspace/sessions/archive/{workspace_id}-pre-{date}.md`

### Step 4b: Update or Create `GOALS.md` (Project Plan — DASHBOARD CRITICAL)

If `{PROJECT_DIR}/GOALS.md` doesn't exist, create it. If it exists, only update if scope changed.

The dashboard's "Milestones" section parses `## Phase N:` / `## Milestone N:` / `## Stage N:` / `## Step N:` headings.

```markdown
# 🎯 GOALS — {workspace_id}

## 🌟 Mission
{one-paragraph project summary — shows in Status tab "Summary" section}

## ✅ Phase 1: {name} (DONE)
- {what was achieved}
- {what was achieved}

## ▶ Phase 2: {name} (ACTIVE)
- {currently working on}
- {currently working on}

## ○ Phase 3: {name} (PENDING)
- {planned}
- {planned}
```

**Rules:**
- Status badges: `✅` or `(DONE)` for completed, `▶` or `(ACTIVE)` for current, `○` or `(PENDING)` for future
- The dashboard color-codes phases based on these markers
- Keep ≤ 100 lines

### Step 5: Update Agent Memory

If you discovered reusable facts/gotchas/architecture decisions for future agents:

Append to `{PROJECT_DIR}/.claude/CLAUDE.md`:
```bash
mkdir -p {PROJECT_DIR}/.claude
```

Format: `- **🔑 Short label:** detail`

**The harness caps each file at 4,000 chars** — check size: `wc -c {PROJECT_DIR}/.claude/CLAUDE.md`. If > 3,800, consolidate to `LEARNINGS.md`.

### Step 5b: Update `KNOWN_ISSUES.md` (Blockers — DASHBOARD CRITICAL)

If new blockers/issues found, write `{PROJECT_DIR}/KNOWN_ISSUES.md`:

```markdown
# 🚧 Known Issues — {workspace_id}

## 🚨 Active Blockers
- BLOCKER: {what's blocking — surfaces in red on dashboard}
- BLOCKER: {what's blocking}

## ⚠️ Open Issues
- {Symptom}: {root cause + fix/workaround}
- {Symptom}: {root cause + fix/workaround}

## ✅ Recently Fixed
- {Issue} — fixed by {how}
```

**The dashboard surfaces every `BLOCKER:` line and every `- ` bullet as a blocker chip.** Be specific.

### Step 5c: Update `LEARNINGS.md`

Format: `- **🧠 Label:** detail` (bullet lines, scannable)

### Step 6: Save to Supabase handoff_log

```bash
~/.claude/scripts/db "INSERT INTO handoff_log (workspace_id, from_agent, summary, done_summary, next_steps, created_at) VALUES ('{workspace_id}', '$(tmux display-message -p \"#S\" 2>/dev/null || echo \"manual\")', '{escaped_summary}', '{escaped_done}', ARRAY['{step1}','{step2}'], NOW())"
```

Escape single quotes: `'` → `''`. `next_steps` is ARRAY: `ARRAY['item1','item2']`.

### Step 7: Confirm

```
✅ HANDOFF SAVED — {workspace_id}

📄 .continue-here.md  → {PROJECT_DIR}/.continue-here.md
☑ TODO.md             → {PROJECT_DIR}/TODO.md ({N} pending, {N} done)
🎯 GOALS.md           → {PROJECT_DIR}/GOALS.md ({N} phases)
🚧 KNOWN_ISSUES.md    → {PROJECT_DIR}/KNOWN_ISSUES.md ({N} blockers)
📝 Session file        → ~/n8n-workspace/sessions/{file}.md ({N} lines added)
🧠 Agent Memory       → {PROJECT_DIR}/.claude/CLAUDE.md ({N} new learnings)
🗄️ Supabase           → handoff_log ✅
🖥  Dashboard          → Status tab will refresh within 60s

💡 Resume: /boot
```

## Important Rules

- **NEVER ask "which session?"** — auto-detect from tmux or argument
- **NEVER skip `.continue-here.md`** — it's the #1 file the dashboard + /boot read
- **NEVER write vague summaries** — be specific
- **ALWAYS use the parsed-format keywords**: `**Working on:**`, `**Status:**`, `**Next steps:**`, `## Phase N:`, `BLOCKER:` — these are case/syntax sensitive
- **ALWAYS use `- [ ]` checkboxes** for inline TODOs (powers the dashboard progress bar)
- **ALWAYS escape SQL** — single quotes → double single quotes
- If Supabase write fails, still save files (files are more important than DB)
- Screenshots can't be saved — describe them
