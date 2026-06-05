# CLAUDE.md File Size Limits

The Claude Code harness silently truncates instruction files. These are HARD limits in the binary:

- **4,000 chars per file** — everything after is invisible to the model
- **12,000 chars total** — across ALL instruction files from ALL ancestor directories
- Content past the limit shows `[truncated]` in the system prompt but the model never sees it

## Which Files Are Affected

The harness auto-discovers these 4 filenames at EVERY directory from root to cwd:

1. `CLAUDE.md`
2. `CLAUDE.local.md`
3. `.claude/CLAUDE.md`
4. `.claude/instructions.md`

**Nothing else is affected** — session files, LEARNINGS.md, STATE.md, KNOWN_ISSUES.md are loaded by skills/tools which read full content.

## How to Split Large CLAUDE.md Files

Use the 3-file pattern (4K each = 12K total):

```
project/
├── CLAUDE.md           ← Core rules, quick ref, endpoints, dev rules (≤4K)
├── CLAUDE.local.md     ← Business context, pricing, GTM (≤4K)
└── .claude/
    └── CLAUDE.md       ← Agent Memory — all learnings (≤4K)
```

## Rules

- **Check size before editing:** `wc -c CLAUDE.md` — if approaching 4K, split
- **Most important content goes FIRST** — truncation cuts from the bottom
- **Agent Memory goes in `.claude/CLAUDE.md`** — dedicated file, never truncated by other content
- **After splitting, verify:** all files under 4K each, total under 12K
- **Don't duplicate content** — harness dedupes by content hash, but it wastes budget
- **Parent directories count** — if ~/CLAUDE.md exists (4K), child projects only get 8K remaining

## Quick Check Command

```bash
wc -c CLAUDE.md CLAUDE.local.md .claude/CLAUDE.md .claude/instructions.md 2>/dev/null
```
