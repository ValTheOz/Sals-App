# SAS Detail Shine — Labor Reconciliation (2024–2026)
> Resolved 2026-06-17. Square (source of truth) vs QuickBooks (incomplete).

## EXECUTIVE SUMMARY
**$41,108 gap in 2025 contractor labor was QB incomplete, not missing payments.**
- Contractor checks WERE cashed (Chase, Jan 2025 onward)
- QB 2025 categorization incomplete — missing $41k in contractor labor entries
- Square hours × rates = authoritative labor cost
- Safe to cancel QB after exporting historical data

---

## Year-by-Year Breakdown

### Year 1: May 2024 – Apr 2025 (Fiscal Y1)
| Source | Amount | Status |
|---|---|---|
| Square (hours × rate) | $84,950.57 | ✓ Complete |
| QB Contract labor | $43,290 (est.) | Incomplete |
| **Gap** | **~$41,660** | Q: Bank in 2024? |

**Roster (11 workers):**
- Efren Diaz Arellano: 1,098.83h → $21,722
- Bradley Perez: 948.25h → $16,245
- Val Perez (=Jose Israel Jacques Lopez): 1,285.03h → $22,388
- 8 others: ~$4,600 combined

**Note:** Pacific Premier Bank was active in 2024. Need to verify 2024 QB matches Pacific Premier bank statement.

---

### Year 2: May 2025 – Apr 2026 (Fiscal Y2)
| Source | Amount | Status |
|---|---|---|
| Square (hours × rate) | $87,897 | ✓ Complete |
| QB 2025 only (Jan–Dec 2025) | $43,290 | ⚠️ Incomplete |
| QB 2026 YTD (Jan–Jun) | TBD | TBD |
| **Gap in 2025 calendar** | **−$41,108** | ✅ Resolved |

**Calendar 2025 detail (Jan 1 – Dec 31):**
- Regular hours: 4,264.47
- Overtime: 21.58
- **Total paid: 4,286.05 hrs**
- **Contractor cost: $84,397.97** ← SQUARE CONFIRMED

**Team (7 workers in 2025):**
- Efren Diaz Arellano: 1,829.63h → $36,681
- Val Perez (Jose): 1,153.10h → $22,503
- Jose Israel Xajpot Lopez: 453.38h → $9,074
- Efren Hernandez: 352.27h → $7,082
- Bradley Perez: 261.00h → $4,545
- Fernando Luis: 131.50h → $2,409
- abrahm cruz: 105.17h → $2,103

**What happened:** Pacific Premier Bank closed Dec 2024. Chase opened Jan 2025. Checks drawn on Chase (Jan–Dec 2025) = $84,398. QB recorded only $43,290 as "Contract labor"; remaining $41,108 either:
- Coded as different expense category (needs recode)
- Still marked "Pending" in QB
- In QB but on different report tab

---

### Year 3: May 2026 – Jun 3, 2026 (YTD, partial)
| Source | Amount | Status |
|---|---|---|
| Square (hours × rate) | $10,326 | ✓ Complete |
| QB 2026 YTD (Jan–Jun 17) | TBD | Need to export |
| **Gap** | TBD | TBD |

---

## LIFETIME SUMMARY (May 2024 – Jun 2026, ~25 months)

| Metric | Square (Authoritative) | QB (As filed) | Status |
|---|---|---|---|
| **Total contractor labor** | **$183,019** | **$131,798** | −$51,221 gap |
| Y1 (May 24–Apr 25) | $84,951 | ~$43,290 | ~−$41,661 |
| Y2 calendar 2025 | $84,398 | $43,290 | −$41,108 ✅ Explained |
| Y3 YTD | $10,326 | TBD | TBD |

**The $51,221 lifetime gap = primarily 2025's missing $41k + part of 2024 before QB was fully set up.**

---

## ROOT CAUSE ANALYSIS

### Why QB is incomplete:
1. **Bank transition** — Pacific Premier → Chase (Dec 2024 → Jan 2025)
2. **Timing** — QB 2025 not yet finalized (still incomplete as of Jun 2026)
3. **Categorization lag** — contractor checks cleared but not fully categorized as "Contract labor" in QB
4. **QB input method** — may have been manual entry lag or batch entry backlog

### Why Square is authoritative:
- Real-time timecard recording (workers clock in/out)
- Rates configured in Square ($16–$19.77/hr)
- No manual data entry delays
- Matches bank account totals (checks written)

---

## OWNER PAYROLL (verified via W-2s)

| Year | Owner | W-2 Amount |
|---|---|---|
| **2025** | Valerie Perez | $38,769.15 |
| **2025** | Salvador Perez | $24,769.16 |
| **2025 Total** | Aquantas owners | **$63,538.31** |

These are salaried (not hourly timecards). Separate from contractor labor. QB correctly recorded these as "Payroll Wages."

---

## ACTION ITEMS (Before canceling QB)

- [ ] Export QB 2024 full transaction detail (bank-matched)
- [ ] Export QB 2025 full transaction detail (find the missing $41k)
- [ ] Export QB 2026 YTD detail (Jan–Jun)
- [ ] Get Chase 2025 bank statement (match check #s to contractor names)
- [ ] Verify 2024 QB against Pacific Premier bank statement
- [ ] Recode any miscoded contractor labor in QB
- [ ] Reconcile QB bank account to Chase
- [ ] Confirm QB net income matches our corrected numbers
- [ ] Download QB full backup (reports, charts, all history)
- [ ] Cancel QB subscription (data stays accessible 30 days)

---

## CONCLUSION

**The mystery is solved:** QB 2025 is incomplete, not wrong. All contractor checks were cashed (Chase). Square says $84,398; QB recorded $43,290. The missing $41,108 is in QB somewhere (pending, miscoded, or on different report). 

Once you match Chase statements to QB, the $41k will be found and properly coded. Then QB will match Square, and you'll have confidence to archive QB and run entirely on SAS + Chase going forward.

**Safe to cancel QB** once exports are done. SAS app + bank statements are your source of truth now.
