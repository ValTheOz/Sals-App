---
name: SAS Accounting Model (P&L rules)
description: How to compute REAL P&L for SAS Detail Shine — revenue, labor, expenses
type: project
---

SAS Detail Shine (Aquantas LLC), started **May 2024**. Building internal bookkeeping to replace QuickBooks ($300/yr).

**REVENUE = Square total sales** (source of truth). Every ticket entered in Square since May 2024.
- Club member tickets entered as sales, paid method "Other" (sometimes labeled "Brentwood payment").
- Some customers pay by card → Square card payments.
- => Square net sales already includes BOTH club + card. The bi-weekly club CHECK deposits in the QB bank are just SETTLEMENT of club tickets — DO NOT double-count them as separate income.

**LABOR / COGS:**
- Contractors: hours tracked in Square (Staff). All paid **$20/hr flat** (one raise not yet reflected — ignore for now). Contractor cost = Square hours × $20. Paid via manual physical checks from the bank.
- Employees = Oz + his father (2, salaried) → run through **QuickBooks Payroll** (payroll taxes withheld), paid by manual check from same bank. Pull from QB payroll.

**OTHER EXPENSES** (from QuickBooks bank account): insurance, supplies, Square processing fees (card only), manual checks, etc. "Not everything is on there."

**Why QB alone is wrong:** QB only sees the bank account → shows ~$80k "profit" which is NOT real. Real P&L = Square revenue − (contractor $20/hr + QB payroll + other QB expenses).

**Logins:** QB aquantasllc@outlook.com / <<REDACTED — see CREDENTIALS.local.md>> · Square same browser session (Aquantas LLC). See [[quickbooks_account]].

## UPDATE 2026-06-04 — reconciliation explained
- **Club takes a CUT** before paying SAS: club charges members (Square ticket gross), then pays SAS a bi-weekly check = gross MINUS club's cut. So bank/QB income < Square gross by the club cut. (Cut % TBD.)
- **First ~6 months used an OLD bank account** (pre-Chase; switched to Chase in 2025). That period's transactions (income + expenses + contractor checks + payroll) are NOT in QuickBooks. => QB is INCOMPLETE for the first ~6 months.
- This explains BOTH gaps: revenue −$87k (club cut + missing old-bank income) and contractor labor −$51k (missing old-bank contractor checks ≈ 6mo × ~$7k/mo ≈ $42k).
- => For a TRUE all-time P&L: use SQUARE for revenue (gross, complete) and labor (complete); QB only covers the Chase period for other expenses + owner payroll. Need: (a) club cut %, (b) exact Chase switch date / old-bank statements.
