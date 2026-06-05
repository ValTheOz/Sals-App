---
name: qs
description: Quick save — write conversation context to .continue-here.md in current project. Lightweight alternative to /handoff before /clear.
---

# /qs — Quicksave

Write a tight conversation summary to `.continue-here.md` in the current working directory.

## Why
Cheap mid-session save before `/clear`. ~500 tok cost vs `/handoff` 15-30k tok.
After clear → use `/res` to resume from the same file.

## What to do (be terse, no ceremony):

1. Detect project: use `$PWD` from current shell context. Fallback to `~/n8n-workspace` if unclear.

2. Write to `{PWD}/.continue-here.md` (overwrite — this is a working buffer, not a log):

```markdown
### Session Save [YYYY-MM-DD HH:MM]
**Topic:** [what user actually asked — their words]
**Done:** [what got completed this turn]
**Pending:** [what remains — use word "pending" so compaction picks it up]
**Key:** [important paths, decisions, IDs, links Oz shared]
**Resume:** [literal next action to take]
```

3. Reply ONE line: `saved → {path}` (under 30 tokens).

## Rules

- Do NOT analyze the whole conversation. Just last meaningful exchange.
- Do NOT write to Memory MCP, Supabase, peer system, or session files. That's `/handoff`'s job.
- Do NOT run git status, peer inbox, or any side commands.
- 5-line max body. Keep it tight.
- If `.continue-here.md` already exists, OVERWRITE — this is a buffer not history.
- Use absolute paths in **Key** so future-you can `cat` them.

## When NOT to use

- End of day → use `/handoff` (full ceremony, syncs everything)
- Fresh session start → use `/boot` or `/res`
- After significant decisions → also `mm add decision` separately
