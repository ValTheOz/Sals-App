# Critical Issues Must Survive Compaction

## The Problem

Every project has `KNOWN_ISSUES.md`, `LEARNINGS.md`, or similar — documents that capture hard-won bugs, critical rules, irreversible mistakes ("never ERC20 transfer to Exchange contract", "X auto-crops portrait images destructively", "n8n /executions returns truncated payloads", etc).

These files are loaded by `/boot` on **fresh session start**. They are NOT loaded automatically on:
- Compacted/continued sessions (the auto-summary strips most file content)
- New tool-loop turns mid-conversation
- Any agent invocation where `/boot` wasn't explicitly run

**Result:** an agent in turn 50 of a long session has no memory of a "CRITICAL: never do X" rule that's been documented for months. It will cheerfully recommend X. The user has to catch it.

This already burned us. Polymarket session 2026-05-03: agent recommended swapping USDC.e → native USDC (user's $62 wallet), which is the **opposite** of the documented rule "CLOB needs USDC.e, never native". The user caught it twice — first the wrong direction, then the entire premise. The rule had been in `KNOWN_ISSUES.md` since 2026-04-13.

## The Rule

**Critical project rules must live in BOTH places:**

1. `KNOWN_ISSUES.md` / `LEARNINGS.md` — long-form, human-readable, the canonical source
2. `memory/*.md` (per-project memory dir) — auto-loaded into EVERY conversation context via `MEMORY.md` index

`memory/*.md` files are loaded on every turn (compaction-proof), bounded by the `MEMORY.md` index size (~150 chars per line, fits hundreds of pointers in 4KB). When the agent's context is rebuilt mid-session, the memory pointers come back — the project doc DOESN'T.

## What Counts as "Critical"

A rule belongs in memory/ (not just KNOWN_ISSUES.md) if any of:

- Following the wrong path **costs real money** (token swaps, on-chain txs, paid API misuse, contractor commits)
- Following the wrong path **damages an account** (banned IG handle, locked X profile, deleted DB column)
- Following the wrong path **wastes hours** (rebuilding a service that already exists, retraining on already-rejected approach)
- The rule is **counterintuitive** (USDC.e is the right token, NOT native USDC — backwards from most chains)
- The rule has a **specific magic value** that you'd never guess (port 8086 = asymmetric_scalper; CDP debug port for AdsPower profile k1axroac = 9223; etc)

If it's just "remember to lint before commit" — leave in KNOWN_ISSUES.md. That's not a memory-tier rule.

## Format

Each `memory/*.md` follows the existing per-project memory template:

```markdown
---
name: <Concise rule name>
description: <One line that surfaces in memory index>
type: feedback
---

<Rule statement in 1-2 sentences>

**Why:** <Past incident or constraint that justifies the rule>

**How to apply:** <When to invoke this rule, what to check before acting>
```

Then add a single-line entry to `MEMORY.md`:

```markdown
- [Rule name](critical_<slug>.md) — one-line hook
```

Prefix with `critical_` so they sort together and are obvious as system-of-record items vs general feedback.

## Migration Workflow (per project)

When you encounter a project where critical rules aren't yet in memory:

1. Read the project's `KNOWN_ISSUES.md` + `LEARNINGS.md`.
2. For each `## CRITICAL ...` block (or equivalent — sometimes "WARNING", "DO NOT", "MANDATORY"), evaluate against the criteria above.
3. Write a `critical_<slug>.md` file in the project's memory dir. Keep wording short and operational — agents skim memory, they don't read essays.
4. Add a line to `MEMORY.md` under a `## Critical (auto-loaded every turn)` section.
5. Leave the original entry in `KNOWN_ISSUES.md` — don't delete. Two sources is the point.

## Pre-Tool Guard for Real-Money / Destructive Actions

Before suggesting any action that:
- Signs an on-chain tx (swap, send, approve, transfer)
- Sends to a real account (Slack post, email, IG/X publish, GitHub PR)
- Deletes/overwrites infrastructure (DB drop, branch -D, force-push)
- Spends on a paid API at scale (>$1)

…the agent must **first** grep the project's `KNOWN_ISSUES.md` and `LEARNINGS.md` for the topic keyword. Example for a token swap: `grep -i "usdc\|swap\|token\|allowance" KNOWN_ISSUES.md LEARNINGS.md`. If results exist, read them BEFORE recommending the action.

This is mandatory whether or not the equivalent rule is already in memory — memory might be incomplete.

## Project Status (where this has been applied)

- ✅ **polymarket** — 4 CRITICAL blocks migrated 2026-05-03
- ⏳ **modelai** — pending (284 lines KNOWN_ISSUES + 352 LEARNINGS — biggest backlog)
- ⏳ **housing** — pending (170 lines KNOWN_ISSUES)
- ⏳ **testiglow** — pending (276 lines LEARNINGS)
- ⏳ **freelance / jobsearch** — pending (54+66+47)
- ⏳ all others — migrate on first painful hit
