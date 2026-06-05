# Auto-Save Conversation Context

## How Compaction Works (from source)
- Triggers when: messages > 4 AND estimated tokens > 10,000
- Keeps: last 4 messages verbatim
- Summary extracts: last 3 user requests, pending work, key files (max 8), current work
- Pending work detection scans for: "todo", "next", "pending", "follow up", "remaining"
- Each text block truncated to 160 chars in summary
- Token estimate: `text.len() / 4 + 1` per block

## The Rule
Save conversation context to `.continue-here.md` **at natural pauses** — between sub-tasks, after completing a feature, before switching topics. Never stop mid-task to do this.

## When to save (natural pauses only)
- Just finished a sub-task or feature
- About to switch to a different topic
- Oz gave new instructions (save the old context first)
- You see a hook reminder (but finish your current tool call first)

## What to write (10 seconds, not a big deal)

```markdown
### Session Save [date time]
**Topic:** What Oz asked — the actual task in their words
**Done:** What's completed
**Pending:** What remains (use "next" or "pending" — these keywords survive compaction)
**Key:** Important decisions, links, references Oz shared
```

Write to: `{PROJECT_DIR}/.continue-here.md`

## Compaction survival tips
- Use keywords "next", "pending", "todo", "remaining" in your messages — the compactor specifically looks for these
- Keep important file paths in text blocks — compactor extracts up to 8 file candidates
- The last 4 messages survive verbatim — put critical context in recent messages, not old ones
- Your `.continue-here.md` file is NOT affected by compaction — it's external persistence

## Why this matters
When compaction happens, hooks save git state (branch, files changed). But they CAN'T save what Oz asked you to do, what was decided, or what screenshots they shared. Only you can save that. Without it, Oz has to re-explain everything after compaction.

## What NOT to do
- Don't stop working mid-task to save — finish the task first
- Don't run /handoff in the middle of active work — it's a full ceremony, save it for real breaks
- Don't stress about saving every 5 minutes — just do it at natural pauses
- Don't write novels — 3-5 lines is enough to resume from
