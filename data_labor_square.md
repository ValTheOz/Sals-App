# SAS Detail Shine — Contractor Labor (Square Timecards)
> Pulled 2026-06-04. Basis (Oz confirmed): use Square's COMPUTED labor cost (real configured rates $16–$19.77, accurate). ALL Square timecard hours = contractor labor.
> "Val Perez" card = Jose Israel Jacques Lopez's hours logged under that name BEFORE he was added as a member (to dodge the new-member subscription). So INCLUDE Val Perez. Owners (Valerie/Oz/father) are salaried via QB Payroll and do NOT clock into Square.
> Square caps reports at 1 year → need 3 pulls. Date picker is very flaky to automate.

## Year 1 (May 1 2024 – Apr 30 2025) — COMPLETE
- Total paid hours: 4,734.92
- **Total contractor labor cost: $84,950.57** (Square computed, all 11 workers incl Val/Jose card)
- = 38.8% of Y1 net sales ($218,747.59)
- Roster (11): Efren Diaz Arellano 1,098.83h/$21,722; Bradley Perez 948.25h/$16,245; Val Perez(=Jose) 1,285.03h/$22,388; Santiago P 395.58h/$6,887; Fernando Luis 318.08h/$5,674; Javier Manuel Lopez 200.48h/$3,408; Pedro Cruz Carreon 188.90h/$3,496; Juan Martinez 177.83h/$3,121; Berkin Hamdi Nebol 76.45h/$1,261; Enrique Alvarez flores 41.97h/$692; Marco A. Calderon Sanchez 3.50h/$56.
- Rates configured $16.00–$19.77/hr (NOT flat $20). Heavy turnover — none of today's contractors (Abraham Cruz/Jose Hernandez/Efren Hernandez) worked in Y1.

## Year 2 (May'25–Apr'26) — PENDING (blocked by flaky Square date picker)
## Year 3 (May–Jun3 '26) — PENDING

## Estimate (until Y2/Y3 pulled): if labor stays ~38.8% of net sales:
- Y2 net $269,320 → labor ~$104,500
- Y3 net $31,888 → labor ~$12,400
- Lifetime labor estimate ~$201,800 (CONFIRM via actual pull or Square API)

## ✅ COMPLETE via Square API (2026-06-04) — 1,469 shifts
| Year | Shifts | Hours | Labor cost (hrs×rate) |
|---|---|---|---|
| Y1 | 729 | 4,734.92 | $84,796 (exact w/OT $84,950.57) |
| Y2 | 669 | 4,395.37 | $87,897 |
| Y3 partial | 71 | 509.58 | $10,326 |
| LIFETIME | 1,469 | 9,639.87 | **$183,019** |
- Y1 hours matched UI exactly (4,734.92) → method validated. API undercounts by OT premium only (~$155/yr).
- Labor as % of net sales: Y1 38.8%, Y2 32.6% (more efficient at higher volume).
- Script: /tmp/sas_labor.py · per-member data: /tmp/sas_labor_out.json
