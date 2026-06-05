# `db` CLI — Supabase Pooler Modes

## TL;DR

| CLI | Port | Mode | Pool size | Use for |
|---|---|---|---|---|
| `db` (default) | **6543** | Transaction | ~200 clients | All ad-hoc single-statement queries |
| `db-session` | 5432 | Session | 15 clients | Prepared stmts, SET LOCAL, advisory locks, multi-statement txns |

Switched 2026-05-05. Session-mode (5432) was capped at 15 clients and caused
`EMAXCONNSESSION max clients reached` failures across agents + supervisors.
Transaction-mode (6543) handles ~200 concurrent clients — perfect for the
short-query workload that `db` is used for.

## When to use `db` (transaction mode, default)

Pretty much always. Single statement = transaction mode is safe and fast.

```bash
db "SELECT count(*) FROM oztrader_releases"
db "INSERT INTO scenes (name) VALUES ('foo')"
db -f /tmp/migration.sql                # single-file SQL is fine too
```

## When to use `db-session` (session mode)

Only when the SQL relies on state that must persist past one statement:

- **Prepared statements** that you'll call multiple times in the session
- **`SET LOCAL`** that should survive past one statement
- **Advisory locks** held across statements: `pg_advisory_lock(...)`
- **Multi-statement transactions** issued from separate `db` invocations
  (within a single `db -f file.sql` call, transactions inside the file work
  in either mode — the question is whether state needs to outlive `db`'s
  process)

If unsure, use `db` first. If your specific query breaks because it relies
on session state, switch that one call to `db-session`.

## Don't change other connection strings

The Mac uvicorn backend, Hetzner supervisors, and other services have their
own DSNs. Don't switch them to 6543 without checking — they may rely on
session-mode features (long-lived connections, prepared stmts, etc).

This rule covers only the `db` CLI helper.

## Path

- CLI: `~/.claude/scripts/db` (transaction mode, port 6543)
- Sibling: `~/.claude/scripts/db-session` (session mode, port 5432)
- Backup of original: `~/.claude/scripts/db.session.bak`
