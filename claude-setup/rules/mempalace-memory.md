# MemPalace — Persistent Agent Memory

## What It Is
MemPalace stores verbatim memories in ChromaDB with semantic search. Every session has it via global MCP (`mcp__mempalace__*`). 1,008+ memories indexed.

## When to Use

**Search memory BEFORE starting work:**
```
mcp__mempalace__search("what was decided about auth migration")
```

**Save important decisions/learnings at session end:**
```
mcp__mempalace__diary_write(agent="housing", entry="Decided to use Airbnb API v3, not v2. V2 deprecated June 2026.")
```

## MCP Tools Available
- `mempalace_status` — Palace overview
- `mempalace_search` — Semantic search (MAIN TOOL)
- `mempalace_list_wings` — All wings (projects/people)
- `mempalace_list_rooms` — Rooms within a wing
- `mempalace_diary_write` — Save a learning/decision
- `mempalace_diary_read` — Read recent diary entries
- `mempalace_kg_query` — Query knowledge graph (entity relationships)
- `mempalace_kg_add` — Add a fact with temporal validity

## Rules
1. **Search before asking Oz** — the answer might already be in memory
2. **Save decisions at natural pauses** — don't wait for /handoff
3. **Use wing names** matching workspace_id: `oz-sessions`, `oz-memory`, `housing`, `modelai`, etc.
4. **Never store credentials** — use ~/.claude/credentials/ for that
