# SAS Detail Shine — Agent Memory

- **SQL updated_at bug:** Never SET `updated_at = NOW()` AND `{ts_field} = NOW()` when ts_field can be "updated_at" — causes "multiple assignments to same column". Use `extra_ts` string concat pattern instead.
- **Staff hours cross-product:** Never join sas_tickets + sas_shifts in same FROM clause — creates cartesian product inflating hours. Use subqueries for ticket stats and shift stats separately.
- **Connection pooling:** `db.py` uses `psycopg2.pool.ThreadedConnectionPool(2, 5)`. Use `query_many()` for batched queries on single connection.
- **App startup:** `python3 app.py` on port 5050. No tmux session — start manually or in background.
- **Supabase tables:** sas_tickets, sas_services, sas_staff, sas_shifts, sas_members, sas_supplies (all `sas_` prefix).
- **Alpine.js x-collapse:** Requires the collapse plugin CDN script loaded before main Alpine.js.
- **SortableJS + buttons:** Use `filter: 'button, form, .no-drag'` and `preventOnFilter: false` to allow button clicks inside draggable cards.
- **Lightpanda limitation:** Doesn't execute Alpine.js, so x-text/x-show content appears empty in markdown snapshots.
- **Oz feedback style:** Oz wants premium dark monospace dashboard (SF Mono, #0a0f1a bg), all sections collapsible, full-width. Dislikes white backgrounds, loading blinks, wasted space.
- **Dashboard is standalone:** `templates/dashboard/index.html` does NOT extend base.html — it's self-contained HTML to avoid white bg/nav bleed-through.
- **Dashboard drill-down APIs:** `/api/dashboard/{ticket,staff,member,day}` — 4 endpoints for clickable row expansion.
- **Ticket timing:** Tickets have queued_at, started_at, completed_at. Dashboard shows wait/work/total minutes. Negative durations (bad seed data) clamped to null.
- **Seed data timezone issue:** Some tickets have completed_at before started_at — generates negative durations. Clamp in `_serialize_tickets()`.
- **Member portal blueprint:** `routes/member_portal.py` at `/m/` prefix. Separate `templates/member/base.html`.
- **Member auth:** Phone + PIN (werkzeug hashed). `@member_required` checks `session["member_id"]`. Test: SAS-001=100001, SAS-002=100002, SAS-003=100003.
- **Booking source tracking:** Member bookings use `source='member_portal'` or `source='mobile'` on same sas_tickets table.
- **New tables (Apr 2026):** sas_messages (chat), sas_promotions (campaigns). New cols on sas_members (pin_hash, last_login, address) and sas_tickets (mobile_address, preferred_date, preferred_time).
- **/m/demo route:** Dev auto-login bypass — REMOVE before production.
