# SAS Bookkeeping System — QuickBooks Replacement

> Goal (Oz 2026-06-04): replace QuickBooks ($300/yr). Strong financial dashboard in the SAS app.
> We have ~a couple days. Capture ALL QB history before canceling.

## Architecture
- **Revenue + Labor**: live from **Square API** (token in ~/.claude/credentials/sas-square.json). Synced to Postgres `sas_fin_monthly`.
- **Expenses + Owner Payroll**: `sas_expenses` table. Seed from QB history (capture now!), then ongoing manual entry / Chase CSV import.
- **P&L**: revenue − 15% club cut − labor − expenses = net profit. By month / year / all-time.

## Build steps
- [ ] 1. Postgres tables: `sas_fin_monthly` (month, net_sales, club, card, orders, labor_cost, labor_hrs), `sas_expenses` (month, category, subcategory, amount, source, note)
- [ ] 2. Square sync script → fills sas_fin_monthly (cron-able). Source: /tmp/sas_monthly.py logic.
- [ ] 3. **CAPTURE QB before cancel**: monthly P&L by category → seed sas_expenses (TIME-SENSITIVE)
- [ ] 4. routes/financials.py — KPIs + monthly P&L + revenue split + expense breakdown
- [ ] 5. templates/financials/index.html — dark dashboard (match existing style)
- [ ] 6. Register blueprint, expense-entry form for ongoing use
- [ ] 7. Oz dashboard tile (optional, oz-desktop)

## Key constants
- Club cut: 15% of club ("Other") tickets
- Square location: LGX4GAS3V3VA2 (SDS)
- Contractors paid hourly (Square rates $16-23, computed cost is truth)
- Owners (Oz + father + Valerie) salaried — payroll was via QB; after cancel, track manually

## Known data (all-time, May 2024 – Jun 2026)
- Gross tickets: $520,255 | Club cut 15%: ~$74k | Labor: ~$194k | QB net: $115,962
