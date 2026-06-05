# Sal's Detailed Shine — Business System

Internal operations + bookkeeping for Sal's Detailed Shine (Aquantas LLC).
Replaces QuickBooks. Revenue + labor live from Square; expenses tracked here.

## What's here
| Folder | What |
|---|---|
| `app.py`, `routes/`, `templates/` | Flask app — member portal (`/m/`), ops dashboard, `/api/dashboard` |
| `scripts/sync_square_financials.py` | Pulls Square revenue + labor → Postgres `sas_fin_monthly` |
| `dashboard-app/` | **Standalone SAS Command Center** (Vite+React) — runs on its own |
| `claude-setup/` | Oz's Claude Code rules, skills, slash-commands, voice setup — install on your machine |
| `data_*.md`, `BOOKKEEPING_PLAN.md` | The financial analysis + reconciliation (real numbers) |
| `memory/` | Project memory (accounting model, etc.) |

## Quick start (Valerie)
1. `git pull`
2. Install Claude setup: see `claude-setup/README.md`
3. Get logins from Oz (QuickBooks / Square / DB) — not in git
4. Run the app: `pip install -r requirements.txt && python3 app.py` → http://localhost:5050
5. Refresh financials: `python3 scripts/sync_square_financials.py`

## The numbers (May 2024 – Jun 2026, ~25 months)
- Gross tickets billed: **$520,255**  ·  Club commission (15%): **−$73,966**
- Net revenue: **$446,247**  ·  Contractor labor: **$194,640**  ·  Owner payroll: **$122,103**
- Net profit (Square-labor basis): **~$70k**  (QuickBooks cash basis: ~$116k — labor reconciliation pending)

See `data_quickbooks_pnl.md` + `data_revenue_square.md` for full detail.
