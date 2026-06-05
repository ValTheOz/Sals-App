# Agent Memory — `mm` CLI (canonical store)

**`mm`** is the unified agent memory CLI, backed by Supabase `agent_memory` table with Postgres FTS. It's the **canonical** way to record and recall cross-session knowledge.

## Why this exists

The 9+ scattered memory stores (file-based memory, mempalace, MEMORY.md indexes, session files, STATE.md, .continue-here.md, handoff_log, task_state, etc.) each serve different purposes but **none captured mid-session decisions** and **none had a single query API**. Important context was lost between turns.

`mm` doesn't replace those — it sits alongside as the **always-on capture + search layer**.

## When to call `mm add`

**Auto-capture proactively, don't wait for /handoff.** Call `mm add` when:

- A non-obvious **decision** is made ("going with X because Y")
- Oz gives **feedback** ("don't do that again", "yes that worked")
- A **reference** is established (new credential, URL, doc, person, account ID)
- A **state change** matters across sessions (workflow deployed, account created, threshold set)
- An **error/blocker** is hit that future sessions should know
- A new **insight** lands (industry trend, opportunity, validation)

Don't capture: ephemeral task progress, code that's already in the repo, things derivable from `git log`.

## Commands

```bash
mm add <type> "title" "content" [--ws workspace] [--tags a,b]
mm search "query" [--ws X] [--type T] [-n 20]   # FTS search
mm recent [--ws X] [-n 20]
mm for <workspace> [-n 20]
mm types
mm count [--ws X]
mm show <id>
mm delete <id>
```

**Types** (convention): `decision | feedback | reference | state | error | insight | todo`

**Workspace** auto-detected from cwd. Override with `--ws`.

## When to call `mm search`

Before assuming you know something cross-session, search:

- "What did we decide about X?" → `mm search "X"`
- Starting work in a project → `mm for <workspace>` for last 20 entries
- User references prior decision → `mm search "<keywords>"`

## Relationship to other stores

- **`memory/*.md` files** — keep using; auto-loaded into context at session start. `mm` is for *new* captures during a session.
- **`mempalace`** — deprecated for new writes; if it has historical data you want, migrate via `mm add`.
- **`task_state` (Supabase)** — separate concern (work to do); not memory.
- **`/handoff` skill** — still runs at session end, but `mm` should already have most decisions captured.
- **`MEMORY.md` index** — for memory files only; `mm` entries live in DB, not files.

## Migration

Existing memory files do NOT need to be migrated en masse. Migrate selectively when you reference one — at that moment, also `mm add` it so it's queryable from any session.

## Path

`~/.claude/scripts/mm` (in PATH for all sessions)
Schema: Supabase `agent_memory` (ModelAI Postgres, `db` connection)
