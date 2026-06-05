"""Financials / Bookkeeping — the QuickBooks replacement.

Revenue + labor come from Square (synced into sas_fin_monthly via scripts/sync_square_financials.py).
Expenses + owner payroll live in sas_expenses (seeded from QB history, then manual/Chase going forward).
P&L = net revenue (gross tickets - 15% club cut) - labor - expenses.
"""
from flask import Blueprint, render_template, request, jsonify, redirect, url_for
from db import query, query_one, execute
from decimal import Decimal
import datetime

financials_bp = Blueprint("financials", __name__)

CLUB_CUT_PCT = 0.15  # club keeps 15% of club ("Other") tickets


def _f(v):
    return float(v) if isinstance(v, Decimal) else float(v or 0)


def _month_filter(view):
    """Return a SQL WHERE fragment on the `month` text column (YYYY-MM)."""
    now = datetime.date.today()
    if view == "mtd":
        return f"month = '{now:%Y-%m}'"
    if view == "ytd":
        return f"month >= '{now.year}-01'"
    if view == "year1":
        return "month >= '2024-05' AND month <= '2025-04'"
    if view == "year2":
        return "month >= '2025-05' AND month <= '2026-04'"
    return "1=1"  # all-time


def _pnl(view="all"):
    mf = _month_filter(view)
    rev = query_one(f"""
        SELECT COALESCE(SUM(net_sales),0) gross, COALESCE(SUM(club),0) club,
               COALESCE(SUM(card),0) card, COALESCE(SUM(orders),0) orders,
               COALESCE(SUM(labor_cost),0) labor, COALESCE(SUM(labor_hrs),0) hrs
        FROM sas_fin_monthly WHERE {mf}
    """) or {}
    gross = _f(rev.get("gross")); club = _f(rev.get("club")); card = _f(rev.get("card"))
    labor = _f(rev.get("labor")); hrs = _f(rev.get("hrs")); orders = int(_f(rev.get("orders")))
    club_cut = club * CLUB_CUT_PCT
    net_rev = gross - club_cut

    # expenses: month-tagged ones honor the filter; all-time (month IS NULL) only count in 'all' view
    if view == "all":
        exp_rows = query("SELECT category, subcategory, amount FROM sas_expenses ORDER BY amount DESC") or []
    else:
        exp_rows = query(f"SELECT category, subcategory, amount FROM sas_expenses WHERE month IS NOT NULL AND ({mf}) ORDER BY amount DESC") or []
    expenses = sum(_f(r["amount"]) for r in exp_rows)
    payroll = sum(_f(r["amount"]) for r in exp_rows if "payroll" in (r["category"] or "").lower())
    opex = expenses - payroll

    net_profit = net_rev - labor - expenses
    return {
        "view": view, "gross": gross, "club": club, "card": card, "club_cut": club_cut,
        "net_rev": net_rev, "labor": labor, "hrs": hrs, "orders": orders,
        "payroll": payroll, "opex": opex, "expenses": expenses, "net_profit": net_profit,
        "margin": (net_profit / net_rev * 100) if net_rev else 0,
        "labor_pct": (labor / gross * 100) if gross else 0,
        "exp_rows": [{"category": r["category"], "subcategory": r["subcategory"], "amount": _f(r["amount"])} for r in exp_rows],
    }


def _monthly_series():
    rows = query("""
        SELECT month, net_sales, club, card, orders, labor_cost, labor_hrs
        FROM sas_fin_monthly ORDER BY month
    """) or []
    out = []
    for r in rows:
        gross = _f(r["net_sales"]); club = _f(r["club"]); labor = _f(r["labor_cost"])
        net_rev = gross - club * CLUB_CUT_PCT
        out.append({
            "month": r["month"], "gross": gross, "club": club, "card": _f(r["card"]),
            "orders": int(_f(r["orders"])), "labor": labor, "hrs": _f(r["labor_hrs"]),
            "net_rev": round(net_rev, 2), "gp_after_labor": round(net_rev - labor, 2),
        })
    return out


@financials_bp.route("/")
def index():
    view = request.args.get("view", "all")
    return render_template("financials/index.html",
                           pnl=_pnl(view), months=_monthly_series(), view=view)


@financials_bp.route("/api/pnl")
def api_pnl():
    return jsonify({"pnl": _pnl(request.args.get("view", "all")), "months": _monthly_series()})


@financials_bp.route("/expense/add", methods=["POST"])
def add_expense():
    execute(
        "INSERT INTO sas_expenses (month, category, subcategory, amount, source, note) VALUES (%s,%s,%s,%s,'manual',%s)",
        (request.form.get("month") or None, request.form["category"], request.form.get("subcategory") or None,
         request.form["amount"], request.form.get("note") or None),
    )
    return redirect(url_for("financials.index"))
