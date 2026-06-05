#!/usr/bin/env python3
"""Sync Square revenue + labor into sas_fin_monthly (the bookkeeping data layer).

Run periodically (cron) to keep the Financials dashboard current.
  python3 scripts/sync_square_financials.py [--from YYYY-MM-DD] [--to YYYY-MM-DD]

Token: ~/.claude/credentials/sas-square.json (square_production_access_token).
Writes one row per month: net_sales, club (Other tenders), card, orders, labor_cost, labor_hrs.
"""
import json, os, sys, subprocess, datetime, collections

CREDS = os.path.expanduser("~/.claude/credentials/sas-square.json")
TOKEN = json.load(open(CREDS))["square_production_access_token"]
BASE = "https://connect.squareup.com"
LOC = "LGX4GAS3V3VA2"  # SDS
START = "2024-05-01T00:00:00-07:00"
END = datetime.datetime.now().strftime("%Y-%m-%dT00:00:00-07:00")
# allow CLI overrides
for i, a in enumerate(sys.argv):
    if a == "--from" and i + 1 < len(sys.argv):
        START = sys.argv[i + 1] + "T00:00:00-07:00"
    if a == "--to" and i + 1 < len(sys.argv):
        END = sys.argv[i + 1] + "T00:00:00-07:00"


def post(path, body):
    out = subprocess.run(
        ["curl", "-s", "-X", "POST", BASE + path,
         "-H", f"Authorization: Bearer {TOKEN}", "-H", "Square-Version: 2025-04-16",
         "-H", "Content-Type: application/json", "-d", json.dumps(body)],
        capture_output=True, text=True).stdout
    return json.loads(out)


def money(m):
    return (m or {}).get("amount", 0) / 100.0


def pull_orders():
    orders, cursor = [], None
    while True:
        q = {"location_ids": [LOC], "query": {"filter": {
            "date_time_filter": {"created_at": {"start_at": START, "end_at": END}},
            "state_filter": {"states": ["COMPLETED"]}}}, "limit": 500}
        if cursor:
            q["cursor"] = cursor
        d = post("/v2/orders/search", q)
        if "errors" in d:
            raise SystemExit("Orders error: " + json.dumps(d["errors"]))
        orders += d.get("orders", [])
        cursor = d.get("cursor")
        if not cursor:
            break
    return orders


def pull_shifts():
    shifts, cursor = [], None
    while True:
        q = {"query": {"filter": {"start": {"start_at": START, "end_at": END}}}, "limit": 200}
        if cursor:
            q["cursor"] = cursor
        d = post("/v2/labor/shifts/search", q)
        if "errors" in d:
            raise SystemExit("Shifts error: " + json.dumps(d["errors"]))
        shifts += d.get("shifts", [])
        cursor = d.get("cursor")
        if not cursor:
            break
    return shifts


def main():
    mrev = collections.defaultdict(lambda: {"net": 0, "club": 0, "card": 0, "n": 0})
    for o in pull_orders():
        ca = o.get("created_at")
        if not ca:
            continue
        mk = ca[:7]
        net = money(o.get("total_money")) - money(o.get("total_tax_money")) - money(o.get("total_tip_money"))
        mrev[mk]["net"] += net
        mrev[mk]["n"] += 1
        for t in o.get("tenders", []):
            base = money(t.get("amount_money")) - money(t.get("tip_money"))
            if t.get("type") == "CARD":
                mrev[mk]["card"] += base
            else:
                mrev[mk]["club"] += base

    mlab = collections.defaultdict(lambda: {"hrs": 0, "cost": 0})
    for s in pull_shifts():
        st, en = s.get("start_at"), s.get("end_at")
        if not st or not en:
            continue
        hrs = (datetime.datetime.fromisoformat(en) - datetime.datetime.fromisoformat(st)).total_seconds() / 3600
        hr = ((s.get("wage") or {}).get("hourly_rate") or {}).get("amount")
        mlab[st[:7]]["hrs"] += hrs
        mlab[st[:7]]["cost"] += hrs * (hr / 100.0 if hr else 0)

    months = sorted(set(list(mrev) + list(mlab)))
    vals = []
    for m in months:
        r = mrev.get(m, {"net": 0, "club": 0, "card": 0, "n": 0})
        l = mlab.get(m, {"hrs": 0, "cost": 0})
        vals.append(f"('{m}',{r['net']:.2f},{r['club']:.2f},{r['card']:.2f},{r['n']},{l['cost']:.2f},{l['hrs']:.2f})")
    sql = ("INSERT INTO sas_fin_monthly (month,net_sales,club,card,orders,labor_cost,labor_hrs) VALUES "
           + ",".join(vals) +
           " ON CONFLICT (month) DO UPDATE SET net_sales=EXCLUDED.net_sales, club=EXCLUDED.club, "
           "card=EXCLUDED.card, orders=EXCLUDED.orders, labor_cost=EXCLUDED.labor_cost, "
           "labor_hrs=EXCLUDED.labor_hrs, updated_at=now();")
    db = os.path.expanduser("~/.claude/scripts/db")
    out = subprocess.run([db, sql], capture_output=True, text=True)
    print(f"Synced {len(months)} months.", out.stdout.strip()[-80:], out.stderr.strip()[-200:])


if __name__ == "__main__":
    main()
