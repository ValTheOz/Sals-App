# SAS Detail Shine — Square Revenue (source of truth)
> Pulled 2026-06-04 from Square Sales Summary (Aquantas LLC). Excludes today (Jun 4, not yet entered).
> Square caps reports at 1 yr → pulled in 3 periods. "Net sales" = gross − returns − discounts (P&L revenue line).
> Card/Other split is on Total Payments Collected (includes tips). Other = club ("Brentwood"/house) payments.

| Period | Net sales | Sales# | Club (Other) | Card | Tips | Sq Fees | Returns |
|---|---|---|---|---|---|---|---|
| Y1 May'24–Apr'25 | $218,747.59 | 4,729 | $207,471.59 | $12,089.20 | $813.20 | -$345.79 | -$300.00 |
| Y2 May'25–Apr'26 | $269,319.82 | 5,682 | $255,626.82 | $14,992.40 | $1,299.40 | -$439.65 | $0 |
| Y3 May'26–Jun3'26 | $31,888.00 | 665 | $30,009.00 | $2,130.10 | $251.10 | -$62.25 | $0 |
| **LIFETIME** | **$519,955.41** | **11,076** | **$493,107.41** | **$29,211.70** | **$2,363.70** | **-$847.69** | **-$300.00** |

**Revenue mix:** Club ~94.4% · Card ~5.6%.
**Growth:** Y2 +23.1% vs Y1.
**Avg ticket:** ~$47 net (519,955 / 11,076).

## Reconciliation note (vs QuickBooks)
- QB bank only sees: club bi-weekly CHECK deposits + Square card payouts + expenses. QB's ~$80k "profit" is wrong (incomplete categorization).
- Club revenue ($493k Square) should ≈ sum of club check deposits in QB bank over same window (settlement). Verify next.

## Still needed for full P&L (expense side)
- Contractor cost = Square hours × $20/hr (pull from Staff > Time tracking)
- Employee payroll (Oz + father, salaried) from QuickBooks Payroll
- Other expenses (insurance, supplies, manual checks) from QB bank

## Monthly data (Square API, 2024-05 → 2026-06) — financials_monthly.json
- 11,077 orders, total net sales $520,255 (matches UI). Labor $194,640 (full range).
- Growth: 2024 ~$18k/mo → 2025 ~$20-26k/mo → 2026 ~$24-29k/mo.
