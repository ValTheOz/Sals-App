# 📌 STATE — Sal's Detailed Shine
> Updated 2026-06-04

## Where we are
Bookkeeping system (QuickBooks replacement) built. Revenue + labor live from Square; expenses tracked in Postgres. Standalone Command Center dashboard runs at :5173. Full context → **HANDOFF.md**.

## Active decisions
- 15% club commission; owners = Valerie + Salvador (QB payroll); all Square timecard people = contractors.
- Net profit ~$70k (Square labor) vs ~$116k (QB cash) — labor reconciliation pending.

## Blockers / open
- BLOCKER: labor reconciliation ($70k vs $116k) — pull QB contractor transactions.
- Capture QB monthly expenses before cancelling QuickBooks.
- Needs `SAS_DATABASE_URL` env + Square token (`~/.claude/credentials/sas-square.json`) — get from Oz, not in git.

## Key files
HANDOFF.md · BOOKKEEPING_PLAN.md · data_revenue_square.md · data_labor_square.md · data_quickbooks_pnl.md · TASKS.md · memory/
