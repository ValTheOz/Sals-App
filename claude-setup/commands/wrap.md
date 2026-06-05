# /wrap — Save & Refresh Loop (handoff → tell user to /clear → /boot)

The single command for "I'm done with this thread, refresh the context but keep the tmux session." Replaces the manual /handoff → /clear → /boot dance with one trigger.

## What this does

1. **Run /handoff** — Full preservation: 4 layers (files + Supabase + mempalace + MCP). Walks the mandatory checklist. Won't declare done if anything is missed.
2. **Tell user to type /clear next** — print a clear instruction so the user knows the next keystroke. Claude can't trigger /clear itself.
3. **Print boot reminder** — after /clear, the user types /boot to reload context lean (~3KB via MCP, not 91KB file dump).

## Instructions for Claude

### Step 1: Confirm wrap intent

If the conversation has been productive (commits, decisions, learnings), proceed silently. If the conversation is tiny or trivial (e.g. just a quick question), pause and ask:

> "About to /wrap — save everything to 4 memory layers, then ask you to /clear → /boot. Sure? (Y/n)"

If the user says no or "just /clear", skip handoff and just print the /clear instruction.

### Step 2: Invoke /handoff

Run the full /handoff skill. **DO NOT skip steps.** The mandatory checklist must be walked:

| Knowledge type | Destination |
|---|---|
| Decisions | `mm add decision` + LEARNINGS.md |
| Bugs + fixes | KNOWN_ISSUES.md (Recently Fixed) + `mm add error` |
| Reusable insights | LEARNINGS.md + `mm add insight` |
| Credentials | `memory/{topic}_accounts.md` |
| Active blockers | KNOWN_ISSUES.md (BLOCKER: lines) |
| Next steps | `.continue-here.md` (Next steps:) |
| Architecture changes | Project's `.claude/CLAUDE.md` (≤4K) |
| Files modified + WHY | Session file |
| Session summary | `mcp__mempalace__mempalace_diary_write` |

### Step 3: Final confirmation block

Print this BLOCK (and only this block) at the end of /wrap:

```
✅ HANDOFF SAVED — {workspace_id}
   Files: .continue-here / TODO / GOALS / KNOWN_ISSUES / LEARNINGS / sessions/{ws}.md
   Supabase: handoff_log + agent_memory ({N} new entries)
   Mempalace: diary entry {entry_id}
   MCP: mcp__{ws}__get_state will reflect this on next /boot

🧹 NEXT: type /clear to free context
🚀 THEN: type /boot to reload lean (same tmux session, fresh Claude brain)

   Why this loop: same tmux session, just refreshes Claude's working memory.
   You don't lose anything — knowledge is in 4 layers, all queryable.
```

### Step 4: STOP

Do NOT do additional work. Do NOT propose follow-ups. /wrap means "we're done in this thread." The user will type /clear when ready.

## When to use /wrap

- End of a productive working session (one or more deliverables shipped)
- Before a long break (lunch, sleep, switching to another project)
- When transcript size warning fires (>30MB)
- When you want a clean context for the next phase of work

## When NOT to use /wrap

- Mid-task with active in-flight code edits — finish or abandon first
- Tiny throwaway sessions (1-2 prompts, no decisions made)
- Right before hitting a hard deadline (handoff takes ~30 seconds, /clear+/boot another ~10)

## Relationship to other commands

| Command | What it does |
|---|---|
| `/handoff` | Saves only — agent stays in same context |
| `/clear` | Wipes Claude's context — built-in, can't be auto-invoked |
| `/boot` | Reloads project state into a fresh context |
| **`/wrap`** | Combines: /handoff steps + clear instruction + boot reminder |

## Notes

- The 973MB-transcript scenarios mostly come from forgetting to /clear. /wrap makes it a habit.
- Mempalace diary write is the LAST step — if /handoff fails midway, mempalace is still written so the session is recoverable.
