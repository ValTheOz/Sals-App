# 🧭 SAS Detail Shine — Session Handoff / Boot Context

> Full context of the bookkeeping + dashboard build (Oz + Claude, May–Jun 2026).
> Read this first (it's the `/boot` resume point). Pairs with `memory/*.md`, `data_*.md`, `BOOKKEEPING_PLAN.md`.

## What this project is
Internal ops + **bookkeeping system to replace QuickBooks** ($300/yr) for Sal's Detailed Shine (Aquantas LLC).
Mobile/club car-detailing at Brentwood Country Club. Revenue + labor come **live from Square**; expenses tracked here.

## Connections / integrations done
| System | What | Where |
|---|---|---|
| **Square API** | Production token (app "Rideslick", App ID sq0idp-UC61TK-Z1DIi-EzBGXzztg). Pulls orders (revenue) + labor shifts. Location SDS = `LGX4GAS3V3VA2`. | Token: `~/.claude/credentials/sas-square.json` (NOT in git — get from Oz). Sync: `scripts/sync_square_financials.py` |
| **QuickBooks** | Read-only source for expenses/payroll. Login aquantasllc@outlook.com. Being CANCELLED — capture before then. | Creds: `CREDENTIALS.local.md` (not in git) |
| **Supabase (Postgres)** | `sas_` tables incl new `sas_fin_monthly` (Square revenue+labor by month) + `sas_expenses` (QB history + manual). | `SAS_DATABASE_URL` env = modelai pooler :6543 (get from Oz) |
| **Dashboard** | Standalone SAS Command Center. | `dashboard-app/` (Vite+React, `npm run dev` → :5173). Fetches Flask `/api/dashboard`. |

## The real numbers (May 2024 – Jun 2026, ~25 months)
- Gross tickets billed: **$520,255** · Club commission (15%): **−$73,966** · Net revenue: **$446,247**
- Contractor labor (Square hours×rate): **$194,640** · Owner payroll (Valerie + Salvador): **$122,103** · Operating expenses: **~$59,517**
- **Net profit: ~$70k (Square-labor basis)** ≈ $2,799/mo — OR **~$116k (QuickBooks cash basis)**. The $46k swing = the open labor reconciliation (below).
- Detail: `data_revenue_square.md`, `data_labor_square.md`, `data_quickbooks_pnl.md`.

## Key decisions / rules (don't re-derive)
- Revenue = Square (complete). Club tickets entered as "Other"/"Brentwood" payment. Bi-weekly club check = settlement, do NOT double-count.
- Club takes a **15% commission** before paying SAS (it's the "Club cut" line — NOT rent; the QB "Equipment rental $7,964" is a separate real expense).
- Owners = **Valerie + Salvador** (salaried via QB payroll, do NOT clock into Square). All Square timecard people = contractors.
- "Val Perez" on Square = Jose's hours logged under that card (pre-add, to dodge a member fee) → it's contractor labor, include it.

## OPEN ITEMS (next session)
1. **Labor reconciliation** (decides true net profit $70k vs $116k): pull QB contractor *transaction detail*, match to Square's $194,640. Either QB under-recorded contractor checks (real ≈ $70k) or Square over-estimates hours (real ≈ $116k).
2. **Capture QB monthly** expense data BEFORE cancelling QB (currently expenses are all-time only).
3. Mute the Overview tab colors (Financials tab already done — blue/plain).
4. Member-app deploy (Render) — see `TASKS.md`.
5. Chase bank CSV import for ongoing expense entry (post-QB).

## How to continue
```bash
export SAS_DATABASE_URL="<get from Oz>"
pip install -r requirements.txt && python3 app.py          # :5050 (data + API)
python3 scripts/sync_square_financials.py                   # refresh Square numbers
cd dashboard-app && npm install && npm run dev              # :5173 (Command Center)
```
Then run `/boot` — it reads this file + `memory/` + `STATE.md`.
