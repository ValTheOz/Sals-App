# Known Issues — SAS Detail Shine

## SQL double updated_at assignment (FIXED)

- **Symptom**: 500 error on drag-to-queued, cancel ticket, or any status change where ts_field resolves to "updated_at"
- **Root cause**: `SET status = %s, {ts_field} = NOW(), updated_at = NOW()` — when ts_field is "updated_at", PostgreSQL rejects duplicate column assignment
- **Fix**: Use `extra_ts` pattern: `SET status = %s, updated_at = NOW(){extra_ts}` where extra_ts is `, started_at = NOW()` etc. or empty string

## Staff hours inflated by cross-product join (FIXED)

- **Symptom**: Staff cards show 2,379h instead of 44h for monthly hours
- **Root cause**: Joining sas_tickets AND sas_shifts in same query creates cartesian product (each ticket × each shift)
- **Fix**: Use subqueries — aggregate ticket stats and shift stats separately, then LEFT JOIN to sas_staff

## Seed data has bad timestamps (OPEN)

- **Symptom**: Some tickets show negative wait/work durations (e.g. -905 minutes)
- **Root cause**: Seed script generated completed_at timestamps before started_at (likely timezone or random time generation bug)
- **Fix**: `_serialize_tickets()` in dashboard.py clamps negative durations to null. Root fix: re-seed with corrected timestamps or fix seed script
