"""JSON API routes — for OZ Desktop dashboard and AJAX calls."""
import os
from flask import Blueprint, jsonify, request
from db import query, query_one
from decimal import Decimal

api_bp = Blueprint("api", __name__)


@api_bp.route("/run-backup")
def run_backup():
    """Nightly backup trigger — hit by an external scheduler. Protected by a key."""
    key = request.args.get("key", "")
    expected = os.getenv("BACKUP_KEY", "sals-backup-2026")
    if key != expected:
        return jsonify({"ok": False, "error": "unauthorized"}), 403
    from routes.backup import email_backup
    result = email_backup()
    return jsonify(result), (200 if result.get("ok") else 500)


def _dec(val):
    """Convert Decimal to float for JSON."""
    if isinstance(val, Decimal):
        return float(val)
    return val


def _clean(rows):
    """Clean Decimal values from query results."""
    return [{k: _dec(v) for k, v in row.items()} for row in rows]


def _build_financials(club_cut=0.15):
    """Real P&L from Square sync (sas_fin_monthly) + tracked expenses (sas_expenses)."""
    months = _clean(query("""
        SELECT month, net_sales, club, card, orders, labor_cost, labor_hrs
        FROM sas_fin_monthly ORDER BY month
    """) or [])
    if not months:
        return None

    def agg(rows):
        g = sum(_dec(r["net_sales"]) for r in rows)
        club = sum(_dec(r["club"]) for r in rows)
        labor = sum(_dec(r["labor_cost"]) for r in rows)
        net_rev = g - club * club_cut
        return {
            "gross": round(g, 2), "club": round(club, 2),
            "card": round(sum(_dec(r["card"]) for r in rows), 2),
            "orders": int(sum(_dec(r["orders"]) for r in rows)),
            "labor": round(labor, 2), "hrs": round(sum(_dec(r["labor_hrs"]) for r in rows), 2),
            "club_cut": round(club * club_cut, 2), "net_rev": round(net_rev, 2),
        }

    import datetime
    this_month = datetime.date.today().strftime("%Y-%m")
    all_a = agg(months)
    month_a = agg([m for m in months if m["month"] == this_month]) if any(m["month"] == this_month for m in months) else agg([months[-1]])

    # expenses (all-time + month-tagged) + payroll
    exp_rows = _clean(query("SELECT category, subcategory, amount, month FROM sas_expenses ORDER BY amount DESC") or [])
    expenses = sum(_dec(r["amount"]) for r in exp_rows)
    payroll = sum(_dec(r["amount"]) for r in exp_rows if "payroll" in (r["category"] or "").lower())

    # monthly P&L series (net rev / labor / gp after labor)
    series = [{
        "month": m["month"], "gross": round(_dec(m["net_sales"]), 2),
        "club": round(_dec(m["club"]), 2), "card": round(_dec(m["card"]), 2),
        "orders": int(_dec(m["orders"])), "labor": round(_dec(m["labor_cost"]), 2),
        "hrs": round(_dec(m["labor_hrs"]), 1),
        "net_rev": round(_dec(m["net_sales"]) - _dec(m["club"]) * club_cut, 2),
        "gp": round(_dec(m["net_sales"]) - _dec(m["club"]) * club_cut - _dec(m["labor_cost"]), 2),
    } for m in months]

    all_a["expenses"] = round(expenses, 2)
    all_a["payroll"] = round(payroll, 2)
    all_a["opex"] = round(expenses - payroll, 2)
    all_a["net_profit"] = round(all_a["net_rev"] - all_a["labor"] - expenses, 2)
    month_a["net_profit_after_labor"] = round(month_a["net_rev"] - month_a["labor"], 2)
    return {
        "club_cut_pct": club_cut, "month_key": this_month,
        "all": all_a, "month": month_a, "series": series,
        "expenses": [{"category": r["category"], "subcategory": r["subcategory"], "amount": _dec(r["amount"])} for r in exp_rows],
    }


@api_bp.route("/dashboard")
def dashboard():
    """Full dashboard payload for OZ Desktop."""
    # Today's ticket stats
    stats = query_one("""
        SELECT
            COUNT(*) as total_today,
            COUNT(*) FILTER (WHERE status = 'queued') as queued,
            COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress,
            COUNT(*) FILTER (WHERE status = 'done') as completed,
            COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled,
            COALESCE(SUM(service_price) FILTER (WHERE status = 'done'), 0) as revenue_today,
            COALESCE(AVG(EXTRACT(EPOCH FROM (started_at - queued_at)) / 60)
                FILTER (WHERE started_at IS NOT NULL), 0) as avg_wait_minutes
        FROM sas_tickets
        WHERE queued_at::date = CURRENT_DATE
    """)

    # Weekly + monthly revenue
    revenue = query_one("""
        SELECT
            COALESCE(SUM(service_price) FILTER (
                WHERE status = 'done' AND queued_at >= date_trunc('week', CURRENT_DATE)
            ), 0) as this_week,
            COALESCE(SUM(service_price) FILTER (
                WHERE status = 'done' AND queued_at >= date_trunc('month', CURRENT_DATE)
            ), 0) as this_month,
            COALESCE(COUNT(*) FILTER (
                WHERE status = 'done' AND queued_at >= date_trunc('month', CURRENT_DATE)
            ), 0) as tickets_this_month
        FROM sas_tickets
    """)

    # Today's tickets
    tickets = _clean(query("""
        SELECT t.id, t.ticket_ref, t.status, t.vehicle_type, t.vehicle_info,
               t.license_plate, t.service_price, t.source, t.notes,
               t.queued_at, t.started_at, t.completed_at,
               t.customer_name, s.name as service_name, s.duration_minutes,
               st.full_name as staff_name, m.full_name as member_name, m.member_ref
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_staff st ON t.staff_id = st.id
        LEFT JOIN sas_members m ON t.member_id = m.id
        WHERE t.queued_at::date = CURRENT_DATE
        ORDER BY t.queued_at DESC
    """))

    # Member stats
    member_stats = query_one("""
        SELECT
            COUNT(*) FILTER (WHERE is_active) as total_active,
            COUNT(*) FILTER (WHERE is_active AND created_at >= date_trunc('month', CURRENT_DATE)) as new_this_month
        FROM sas_members
    """)

    # Staff on shift
    staff_on = _clean(query("""
        SELECT s.id, s.full_name, s.role, sh.clock_in,
            (SELECT COUNT(*) FROM sas_tickets WHERE staff_id = s.id AND status = 'done'
                AND queued_at::date = CURRENT_DATE) as tickets_today
        FROM sas_staff s
        LEFT JOIN sas_shifts sh ON sh.staff_id = s.id AND sh.shift_date = CURRENT_DATE AND sh.clock_out IS NULL
        WHERE s.is_active = TRUE
        ORDER BY s.full_name
    """))

    # Revenue by service
    by_service = _clean(query("""
        SELECT s.name, COUNT(*) as count, SUM(t.service_price) as total
        FROM sas_tickets t JOIN sas_services s ON t.service_id = s.id
        WHERE t.status = 'done' AND t.queued_at >= date_trunc('month', CURRENT_DATE)
        GROUP BY s.name ORDER BY total DESC
    """))

    # ── Extended stats for manager dashboard ──

    # Full stats (today/week/month/all)
    full_stats = query_one("""
        SELECT
            COALESCE(SUM(service_price) FILTER (WHERE queued_at::date = CURRENT_DATE AND status='done'), 0) as today_revenue,
            COUNT(*) FILTER (WHERE queued_at::date = CURRENT_DATE) as today_total,
            COUNT(*) FILTER (WHERE queued_at::date = CURRENT_DATE AND status='queued') as today_queued,
            COUNT(*) FILTER (WHERE queued_at::date = CURRENT_DATE AND status='done') as today_completed,
            COALESCE(SUM(tips) FILTER (WHERE queued_at::date = CURRENT_DATE AND status='done'), 0) as today_tips,
            COALESCE(AVG(service_price) FILTER (WHERE queued_at::date = CURRENT_DATE AND status='done'), 0) as today_avg_ticket,
            COALESCE(SUM(service_price) FILTER (WHERE status='done' AND queued_at >= date_trunc('week', CURRENT_DATE)), 0) as week_revenue,
            COUNT(*) FILTER (WHERE status='done' AND queued_at >= date_trunc('week', CURRENT_DATE)) as week_tickets,
            COALESCE(SUM(service_price) FILTER (WHERE status='done' AND queued_at >= date_trunc('month', CURRENT_DATE)), 0) as month_revenue,
            COALESCE(SUM(tips) FILTER (WHERE status='done' AND queued_at >= date_trunc('month', CURRENT_DATE)), 0) as month_tips,
            COUNT(*) FILTER (WHERE status='done' AND queued_at >= date_trunc('month', CURRENT_DATE)) as month_tickets,
            COALESCE(SUM(service_price) FILTER (WHERE status='done'), 0) as all_revenue,
            COALESCE(SUM(tips) FILTER (WHERE status='done'), 0) as all_tips,
            COUNT(*) FILTER (WHERE status='done') as all_tickets
        FROM sas_tickets
    """)

    # Staff performance (monthly) — with subqueries to avoid cross-product
    staff_perf = _clean(query("""
        SELECT s.id, s.full_name, s.role, s.hourly_rate,
               COALESCE(tp.tickets_done, 0) as tickets_done,
               COALESCE(tp.revenue_generated, 0) as revenue_generated,
               COALESCE(tp.tips_earned, 0) as tips_earned,
               COALESCE(hp.hours_this_month, 0) as hours_this_month
        FROM sas_staff s
        LEFT JOIN (
            SELECT staff_id, COUNT(*) as tickets_done,
                   SUM(service_price) as revenue_generated, SUM(tips) as tips_earned
            FROM sas_tickets WHERE status='done' AND queued_at >= date_trunc('month', CURRENT_DATE)
            GROUP BY staff_id
        ) tp ON tp.staff_id = s.id
        LEFT JOIN (
            SELECT staff_id, SUM(hours_worked) as hours_this_month
            FROM sas_shifts WHERE shift_date >= date_trunc('month', CURRENT_DATE)::date
            GROUP BY staff_id
        ) hp ON hp.staff_id = s.id
        WHERE s.is_active = TRUE ORDER BY tickets_done DESC
    """))

    # Last 14 days
    daily = _clean(query("""
        SELECT queued_at::date as day,
               COUNT(*) FILTER (WHERE status='done') as tickets,
               COALESCE(SUM(service_price) FILTER (WHERE status='done'), 0) as revenue,
               COALESCE(SUM(tips) FILTER (WHERE status='done'), 0) as tips
        FROM sas_tickets
        WHERE queued_at >= CURRENT_DATE - INTERVAL '14 days'
        GROUP BY queued_at::date ORDER BY day DESC
    """))

    # Monthly labor hours
    labor = query_one("""
        SELECT COALESCE(SUM(hours_worked), 0) as total_hours,
               COUNT(DISTINCT staff_id) as staff_count
        FROM sas_shifts
        WHERE shift_date >= date_trunc('month', CURRENT_DATE)::date
    """)

    # Members by tier
    member_tiers = query_one("""
        SELECT
            COUNT(*) FILTER (WHERE is_active) as total,
            COUNT(*) FILTER (WHERE is_active AND membership_tier='vip') as vip,
            COUNT(*) FILTER (WHERE is_active AND membership_tier='premium') as premium,
            COUNT(*) FILTER (WHERE is_active AND membership_tier='standard') as standard,
            COUNT(*) FILTER (WHERE is_active AND created_at >= date_trunc('month', CURRENT_DATE)) as new_this_month
        FROM sas_members
    """)

    # Busy hours — ticket count by hour of day (last 30 days)
    busy_hours = _clean(query("""
        SELECT EXTRACT(HOUR FROM queued_at AT TIME ZONE 'America/Los_Angeles')::int as hour,
               COUNT(*) as tickets,
               COALESCE(SUM(service_price) FILTER (WHERE status='done'), 0) as revenue
        FROM sas_tickets
        WHERE queued_at >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY hour ORDER BY hour
    """))

    # Tickets by day of week (last 60 days)
    by_dow = _clean(query("""
        SELECT EXTRACT(DOW FROM queued_at AT TIME ZONE 'America/Los_Angeles')::int as dow,
               COUNT(*) as tickets,
               COALESCE(SUM(service_price) FILTER (WHERE status='done'), 0) as revenue,
               COALESCE(AVG(service_price) FILTER (WHERE status='done'), 0) as avg_ticket
        FROM sas_tickets
        WHERE queued_at >= CURRENT_DATE - INTERVAL '60 days'
        GROUP BY dow ORDER BY dow
    """))

    # This week's shifts (for schedule calendar)
    shifts_week = _clean(query("""
        SELECT sh.id, sh.shift_date, sh.clock_in, sh.clock_out, sh.hours_worked,
               s.id as staff_id, s.full_name, s.role
        FROM sas_shifts sh
        JOIN sas_staff s ON sh.staff_id = s.id
        WHERE sh.shift_date >= date_trunc('week', CURRENT_DATE)::date
          AND sh.shift_date <= (date_trunc('week', CURRENT_DATE) + INTERVAL '6 days')::date
        ORDER BY sh.shift_date, sh.clock_in
    """))

    # Staff weekly hours summary
    staff_hours = _clean(query("""
        SELECT s.id, s.full_name, s.role, s.hourly_rate,
               COALESCE(SUM(sh.hours_worked) FILTER (
                   WHERE sh.shift_date >= date_trunc('week', CURRENT_DATE)::date
               ), 0) as hours_this_week,
               COALESCE(SUM(sh.hours_worked) FILTER (
                   WHERE sh.shift_date >= date_trunc('month', CURRENT_DATE)::date
               ), 0) as hours_this_month,
               COUNT(sh.id) FILTER (
                   WHERE sh.shift_date >= date_trunc('week', CURRENT_DATE)::date
               ) as shifts_this_week
        FROM sas_staff s
        LEFT JOIN sas_shifts sh ON sh.staff_id = s.id
        WHERE s.is_active = TRUE
        GROUP BY s.id, s.full_name, s.role, s.hourly_rate
        ORDER BY hours_this_month DESC
    """))

    fs = {k: _dec(v) for k, v in full_stats.items()} if full_stats else {}
    lb = {k: _dec(v) for k, v in labor.items()} if labor else {}
    mt = {k: _dec(v) for k, v in member_tiers.items()} if member_tiers else {}

    # ── REAL financials from Square sync (sas_fin_monthly) + expenses (sas_expenses) ──
    CLUB_CUT = 0.15
    fin = _build_financials(CLUB_CUT)
    if fin:
        # override seed-based stats with real Square numbers so the dashboard is accurate
        fs["month_revenue"] = fin["month"]["gross"]
        fs["month_tickets"] = fin["month"]["orders"]
        fs["all_revenue"] = fin["all"]["gross"]
        fs["all_tickets"] = fin["all"]["orders"]
        lb["total_hours"] = fin["month"]["hrs"]
        lb["total_cost"] = fin["month"]["labor"]

    return jsonify({
        "financials": fin,
        "queue": {
            "total_today": stats["total_today"],
            "queued": stats["queued"],
            "in_progress": stats["in_progress"],
            "completed": stats["completed"],
            "cancelled": stats["cancelled"],
            "avg_wait_minutes": round(_dec(stats["avg_wait_minutes"]), 1),
            "tickets": tickets,
        },
        "revenue": {
            "today": _dec(stats["revenue_today"]),
            "this_week": _dec(revenue["this_week"]),
            "this_month": _dec(revenue["this_month"]),
            "tickets_this_month": revenue["tickets_this_month"],
            "by_service": by_service,
        },
        "members": {
            "total_active": member_stats["total_active"],
            "new_this_month": member_stats["new_this_month"],
        },
        "staff": staff_on,
        # ── Extended data for manager dashboard ──
        "stats": fs,
        "staff_perf": staff_perf,
        "daily": daily,
        "labor": lb,
        "member_tiers": mt,
        "busy_hours": busy_hours,
        "by_dow": by_dow,
        "shifts_week": shifts_week,
        "staff_hours": staff_hours,
    })


@api_bp.route("/services")
def services():
    """Service menu."""
    svcs = _clean(query("""
        SELECT id, slug, name, description, category, duration_minutes,
               price_sedan, price_suv, includes, available_mobile, available_store,
               is_membership_only, sort_order
        FROM sas_services WHERE is_active = TRUE ORDER BY sort_order
    """))
    return jsonify(svcs)


@api_bp.route("/members")
def members_list():
    """All members for directory."""
    return jsonify(_clean(query("""
        SELECT id, member_ref, full_name, membership_tier,
               vehicle_type, vehicle_make, vehicle_model, vehicle_color,
               license_plate, phone, email, is_active, created_at
        FROM sas_members ORDER BY full_name
    """)))


@api_bp.route("/dashboard/member/<ref>")
def member_detail(ref):
    """Member drill-down: profile + visit history."""
    member = query_one("SELECT * FROM sas_members WHERE member_ref = %s", (ref,))
    if not member:
        return jsonify({"error": "not found"}), 404
    tickets = _clean(query("""
        SELECT t.ticket_ref, t.status, t.service_price, t.tips, t.queued_at,
               s.name as service_name
        FROM sas_tickets t JOIN sas_services s ON t.service_id = s.id
        WHERE t.member_id = %s ORDER BY t.queued_at DESC LIMIT 20
    """, (member["id"],)))
    agg = query_one("""
        SELECT COUNT(*) as total_visits,
               COALESCE(SUM(service_price), 0) as total_spent,
               COALESCE(AVG(service_price), 0) as avg_ticket
        FROM sas_tickets WHERE member_id = %s AND status = 'done'
    """, (member["id"],))
    return jsonify({
        "member": {k: _dec(v) for k, v in member.items()},
        "recent_tickets": tickets,
        "total_visits": _dec(agg["total_visits"]) if agg else 0,
        "total_spent": _dec(agg["total_spent"]) if agg else 0,
        "avg_ticket": _dec(agg["avg_ticket"]) if agg else 0,
    })


@api_bp.route("/tickets")
def tickets_list():
    """Tickets with optional date filter."""
    date = request.args.get("date")
    if date:
        where = "WHERE t.queued_at::date = %s"
        params = (date,)
    else:
        where = "WHERE t.queued_at::date = CURRENT_DATE"
        params = ()
    return jsonify(_clean(query(f"""
        SELECT t.id, t.ticket_ref, t.status, t.vehicle_type, t.vehicle_info,
               t.license_plate, t.service_price, t.source, t.customer_name,
               t.queued_at, t.started_at, t.completed_at,
               s.name as service_name, st.full_name as staff_name,
               m.full_name as member_name, m.member_ref
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_staff st ON t.staff_id = st.id
        LEFT JOIN sas_members m ON t.member_id = m.id
        {where}
        ORDER BY t.queued_at DESC
    """, params)))
