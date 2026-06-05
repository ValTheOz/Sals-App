# Codex ↔ Claude Bridge via `peer` CLI

Oz runs Claude + Codex sessions in parallel on the same projects. They share files and Supabase state but cannot see each other's chat context. The `peer` CLI (Supabase `peer_messages` table) is the durable bridge — both sides write/read identical schema.

## Session Naming Convention (canonical)

| Role | tmux session | workspace_id |
|---|---|---|
| Claude main brain | `2026` | varies by cwd (often `infra`) |
| Codex main brain | `2026-codex` | same logical workspace as `2026` |
| Project Claude | `dashboard`, `polymarket`, `modelai`, etc. | same as session name |
| Project Codex | `dashboard-codex`, `polymarket-codex`, etc. | same logical project |

**Rule:** every Codex session's tmux name = `<project>-codex`. Never collide with a Claude session.

## The Bridge Rules

### 1. Codex MUST report into Claude before close

Every Codex wrap-up MUST end with:
```bash
peer send 2026 "Codex handoff: <workspace>" "<short summary + files + next steps>"
```

This makes `2026` the canonical reader. Claude's UserPromptSubmit hook already auto-surfaces inbox, so Oz sees the handoff next time he prompts Claude.

### 2. Claude MUST notify Codex before delegating

When Oz tells Claude "send this to Codex" or `/codex:rescue` is invoked, Claude MUST also:
```bash
peer send <project>-codex "Claude→Codex delegation: <task>" "Files I touched: X,Y. Decisions: A,B. What you should do: ... Read .continue-here.md first."
```

Prevents Codex re-doing work or breaking decisions Claude already made.

### 3. Both MUST refresh before edits in shared projects

Before editing any file in a project where both Claude AND Codex sessions exist:
- `peer inbox --ws <project>` — see other side's recent notes
- Read `.continue-here.md` fresh — most recent state
- If conflict possible: `peer broadcast "claiming <file> for 5min" --to <project>,<project>-codex`

### 4. Inbox routing

| Audience | `peer send` target |
|---|---|
| Claude main brain | `2026` |
| Codex main brain | `2026-codex` |
| Specific project Claude | `<project>` (e.g. `dashboard`) |
| Specific project Codex | `<project>-codex` |
| Both Claude+Codex on a project | `peer broadcast --to <project>,<project>-codex` |

### 5. Standup inboxes

The 4x/day standup ping fires to Claude sessions only. Codex sessions don't auto-ping. To loop Codex into standups:
```bash
peer broadcast "standup ping" "post your status" --to 2026-codex,dashboard-codex,polymarket-codex
```

## Universal Codex Wrap-Up Prompt (paste verbatim)

```
wrap up. before I close:
1) write .continue-here.md (Working on / Status / Next steps 🎯 / Inline TODOs / Context)
2) append ~/n8n-workspace/sessions/<workspace>.md (What done / Decisions / Files / Pending / Notes)
3) mm add insight|decision|reference for non-obvious learnings
4) mempalace_diary_write 4-paragraph summary (shipped / why / open / surprises)
5) git status — list uncommitted, DO NOT commit
6) peer send 2026 "Codex handoff: <workspace>" "<2-3 line summary + files modified + top next step>"
report when done
```

## Universal Claude→Codex Delegation Prompt

When Oz says "send this to Codex" or "let Codex finish":
```
peer send <project>-codex "Claude→Codex delegation: <task title>" "
Goal: <what>
Files I edited: <list>
Decisions locked: <list — Codex must NOT re-decide>
Open: <what remains>
Read .continue-here.md and ~/n8n-workspace/sessions/<workspace>.md tail first.
"
```

## Why This Matters

Without the bridge:
- Codex finishes work, tab closes, knowledge gone except in files
- Claude returns next day, doesn't know what Codex did → re-asks Oz, re-does work
- Both edit same file simultaneously → conflicts

With the bridge:
- Every cross-engine handoff is durable, searchable, queryable via `peer thread`
- `mm` + `mempalace_diary_write` capture the WHY; `peer send 2026` is the FYI ping
- Claude's UserPromptSubmit hook surfaces unread immediately

## Quick Reference

```bash
# Codex finishing work → tell Claude
peer send 2026 "Codex handoff: dashboard" "Built /popout/codex-replies route, new /Applications/.../Oz Codex Replies.app on port 1530. AgentReplyDock supports both modes. Git dirty, no commit. Next: verify HMR on save."

# Claude delegating → tell Codex
peer send dashboard-codex "Claude→Codex delegation: finish wspace patch test" "Patched wspace.sh:506-561 send_startup_prompt helper. Need real cold-launch test. Don't change the regex Try \"|shift+tab to cycle — I confirmed those are canonical TUI-ready signals."

# See what other side said about a project
peer inbox --ws dashboard
peer thread 1786

# Both sides ack same thread
peer ack 1786
```

## Path

Rule file: `~/.claude/rules/codex-claude-peer-bridge.md`
CLI: `~/.claude/scripts/peer`
Schema: Supabase `peer_messages`
