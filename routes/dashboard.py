"""Dashboard routes — management overview, P&L, staff costs, revenue."""
from flask import Blueprint, render_template, request, jsonify
from db import query, query_one, query_many
from decimal import Decimal

dashboard_bp = Blueprint("dashboard", __name__)

CLUB_FEE_PCT = 0.15
DEFAULT_HOURLY_RATE = 18


def _d(val):
    return float(val) if isinstance(val, Decimal) else (val or 0)


def _period_sql(view):
    if view == "today":
        return "queued_at::date = CURRENT_DATE", "sh.shift_date = CURRENT_DATE"
    elif view == "week":
        return "queued_at >= date_trunc('week', CURRENT_DATE)", "sh.shift_date >= date_trunc('week', CURRENT_DATE)::date"
    elif view == "month":
        return "queued_at >= date_trunc('month', CURRENT_DATE)", "sh.shift_date >= date_trunc('month', CURRENT_DATE)::date"
    return "1=1", "1=1"


def _build_pnl(view):
    """Build P&L data + period tickets for a given view."""
    ticket_filter, shift_filter = _period_sql(view)

    results = query_many([
        # 0: P&L stats + timing averages
        (f"""
            SELECT
                COALESCE(SUM(service_price) FILTER (WHERE status = 'done' AND {ticket_filter}), 0) as gross,
                COALESCE(SUM(tips) FILTER (WHERE status = 'done' AND {ticket_filter}), 0) as tips,
                COUNT(*) FILTER (WHERE status = 'done' AND {ticket_filter}) as tickets,
                COALESCE(AVG(EXTRACT(EPOCH FROM (started_at - queued_at))/60)
                    FILTER (WHERE status = 'done' AND started_at IS NOT NULL AND {ticket_filter}), 0) as avg_wait,
                COALESCE(AVG(EXTRACT(EPOCH FROM (completed_at - started_at))/60)
                    FILTER (WHERE status = 'done' AND completed_at IS NOT NULL AND started_at IS NOT NULL AND {ticket_filter}), 0) as avg_work,
                COALESCE(AVG(EXTRACT(EPOCH FROM (completed_at - queued_at))/60)
                    FILTER (WHERE status = 'done' AND completed_at IS NOT NULL AND {ticket_filter}), 0) as avg_total
            FROM sas_tickets
        """, None),
        # 1: Labor
        (f"""
            SELECT COALESCE(SUM(sh.hours_worked), 0) as total_hours,
                   COUNT(DISTINCT sh.staff_id) as staff_count
            FROM sas_shifts sh WHERE {shift_filter}
        """, None),
        # 2: Period ticket breakdown
        (f"""
            SELECT t.ticket_ref, t.vehicle_type, t.service_price, t.tips,
                   t.queued_at, t.started_at, t.completed_at,
                   t.status, s.name as service_name,
                   st.full_name as staff_name,
                   COALESCE(m.full_name, t.customer_name, 'Walk-in') as customer
            FROM sas_tickets t
            JOIN sas_services s ON t.service_id = s.id
            LEFT JOIN sas_staff st ON t.staff_id = st.id
            LEFT JOIN sas_members m ON t.member_id = m.id
            WHERE t.status = 'done' AND {ticket_filter}
            ORDER BY t.queued_at DESC
        """, None),
    ])

    stats_row = results[0][0]
    labor_row = results[1][0]
    tickets = results[2]

    gross = _d(stats_row["gross"])
    club_fee = gross * CLUB_FEE_PCT
    total_hours = _d(labor_row["total_hours"])
    labor_cost = total_hours * DEFAULT_HOURLY_RATE

    pnl = {
        "gross": gross, "tips": _d(stats_row["tips"]),
        "tickets": stats_row["tickets"] or 0,
        "club_pct": CLUB_FEE_PCT * 100, "club_fee": club_fee,
        "hours": total_hours, "staff_count": labor_row["staff_count"] or 0,
        "rate": DEFAULT_HOURLY_RATE, "labor": labor_cost,
        "net": gross - club_fee - labor_cost,
        "avg_wait": round(_d(stats_row["avg_wait"])),
        "avg_work": round(_d(stats_row["avg_work"])),
        "avg_total": round(_d(stats_row["avg_total"])),
    }

    return pnl, tickets


def _serialize_dt(dt):
    return dt.strftime("%b %d, %I:%M %p") if dt else None


def _serialize_date(d):
    return d.strftime("%a %b %d") if d else None


@dashboard_bp.route("/api/dashboard/ticket/<ref>")
def api_ticket_detail(ref):
    """Drill-down: full ticket detail by ticket_ref."""
    t = query_one("""
        SELECT t.*, s.name as service_name, s.category as service_category,
               s.duration_minutes, st.full_name as staff_name, st.role as staff_role,
               m.full_name as member_name, m.member_ref, m.membership_tier,
               m.phone as member_phone
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_staff st ON t.staff_id = st.id
        LEFT JOIN sas_members m ON t.member_id = m.id
        WHERE t.ticket_ref = %s
    """, (ref,))
    if not t:
        return jsonify({"error": "not found"}), 404

    # Calculate duration if started and completed
    duration = None
    if t["started_at"] and t["completed_at"]:
        delta = t["completed_at"] - t["started_at"]
        duration = int(delta.total_seconds() / 60)

    return jsonify({
        "ticket_ref": t["ticket_ref"], "status": t["status"],
        "service_name": t["service_name"], "service_category": t["service_category"],
        "duration_minutes": t["duration_minutes"], "actual_duration": duration,
        "vehicle_type": (t["vehicle_type"] or "").upper(),
        "vehicle_info": t["vehicle_info"], "license_plate": t["license_plate"],
        "service_price": float(t["service_price"] or 0),
        "tips": float(t["tips"] or 0),
        "source": t["source"], "notes": t["notes"],
        "additional_requests": t["additional_requests"],
        "eta_rush": t["eta_rush"],
        "customer_name": t["customer_name"], "customer_phone": t["customer_phone"],
        "staff_name": t["staff_name"], "staff_role": t["staff_role"],
        "member_name": t["member_name"], "member_ref": t["member_ref"],
        "membership_tier": t["membership_tier"], "member_phone": t["member_phone"],
        "queued_at": _serialize_dt(t["queued_at"]),
        "started_at": _serialize_dt(t["started_at"]),
        "completed_at": _serialize_dt(t["completed_at"]),
    })


@dashboard_bp.route("/api/dashboard/staff/<int:staff_id>")
def api_staff_detail(staff_id):
    """Drill-down: staff profile + recent tickets + shifts."""
    results = query_many([
        # 0: Staff info
        ("""SELECT * FROM sas_staff WHERE id = %s""", (staff_id,)),
        # 1: Recent tickets (last 20)
        ("""
            SELECT t.ticket_ref, t.status, t.service_price, t.tips, t.vehicle_type,
                   t.queued_at, t.completed_at, s.name as service_name,
                   COALESCE(m.full_name, t.customer_name, 'Walk-in') as customer
            FROM sas_tickets t
            JOIN sas_services s ON t.service_id = s.id
            LEFT JOIN sas_members m ON t.member_id = m.id
            WHERE t.staff_id = %s ORDER BY t.queued_at DESC LIMIT 20
        """, (staff_id,)),
        # 2: Recent shifts (last 14)
        ("""
            SELECT shift_date, clock_in, clock_out, hours_worked, tickets_completed, notes
            FROM sas_shifts WHERE staff_id = %s ORDER BY shift_date DESC LIMIT 14
        """, (staff_id,)),
        # 3: All-time stats
        ("""
            SELECT COUNT(*) as total_tickets,
                   COALESCE(SUM(service_price), 0) as total_revenue,
                   COALESCE(SUM(tips), 0) as total_tips,
                   COALESCE(AVG(service_price), 0) as avg_ticket
            FROM sas_tickets WHERE staff_id = %s AND status = 'done'
        """, (staff_id,)),
    ])

    staff = results[0][0] if results[0] else None
    if not staff:
        return jsonify({"error": "not found"}), 404

    tickets = [{
        "ticket_ref": t["ticket_ref"], "status": t["status"],
        "service_name": t["service_name"], "customer": t["customer"],
        "vehicle_type": (t["vehicle_type"] or "").upper(),
        "price": float(t["service_price"] or 0), "tips": float(t["tips"] or 0),
        "queued_at": _serialize_dt(t["queued_at"]),
        "completed_at": _serialize_dt(t["completed_at"]),
    } for t in results[1]]

    shifts = [{
        "date": _serialize_date(s["shift_date"]),
        "clock_in": _serialize_dt(s["clock_in"]),
        "clock_out": _serialize_dt(s["clock_out"]),
        "hours": float(s["hours_worked"] or 0),
        "tickets": s["tickets_completed"] or 0,
        "notes": s["notes"],
    } for s in results[2]]

    all_time = results[3][0]

    return jsonify({
        "name": staff["full_name"], "role": staff["role"],
        "phone": staff["phone"], "email": staff["email"],
        "hourly_rate": float(staff["hourly_rate"] or 18),
        "since": _serialize_date(staff["created_at"]),
        "all_time": {
            "tickets": all_time["total_tickets"],
            "revenue": float(all_time["total_revenue"]),
            "tips": float(all_time["total_tips"]),
            "avg_ticket": float(all_time["avg_ticket"]),
        },
        "recent_tickets": tickets,
        "recent_shifts": shifts,
    })


@dashboard_bp.route("/api/dashboard/member/<ref>")
def api_member_detail(ref):
    """Drill-down: member profile + visit history."""
    m = query_one("""SELECT * FROM sas_members WHERE member_ref = %s""", (ref,))
    if not m:
        return jsonify({"error": "not found"}), 404

    results = query_many([
        # 0: Visit history (last 20)
        ("""
            SELECT t.ticket_ref, t.status, t.service_price, t.tips, t.vehicle_type,
                   t.queued_at, t.completed_at, s.name as service_name,
                   st.full_name as staff_name
            FROM sas_tickets t
            JOIN sas_services s ON t.service_id = s.id
            LEFT JOIN sas_staff st ON t.staff_id = st.id
            WHERE t.member_id = %s ORDER BY t.queued_at DESC LIMIT 20
        """, (m["id"],)),
        # 1: Lifetime stats
        ("""
            SELECT COUNT(*) as visits, COALESCE(SUM(service_price), 0) as total_spent,
                   COALESCE(SUM(tips), 0) as total_tips,
                   MAX(queued_at) as last_visit
            FROM sas_tickets WHERE member_id = %s AND status = 'done'
        """, (m["id"],)),
    ])

    visits = [{
        "ticket_ref": t["ticket_ref"], "status": t["status"],
        "service_name": t["service_name"], "staff_name": t["staff_name"] or "—",
        "vehicle_type": (t["vehicle_type"] or "").upper(),
        "price": float(t["service_price"] or 0), "tips": float(t["tips"] or 0),
        "date": _serialize_dt(t["queued_at"]),
    } for t in results[0]]

    stats = results[1][0]

    return jsonify({
        "member_ref": m["member_ref"], "name": m["full_name"],
        "email": m["email"], "phone": m["phone"],
        "tier": m["membership_tier"],
        "vehicle": f"{m['vehicle_year'] or ''} {m['vehicle_make'] or ''} {m['vehicle_model'] or ''}".strip(),
        "vehicle_type": m["vehicle_type"], "vehicle_color": m["vehicle_color"],
        "license_plate": m["license_plate"], "notes": m["notes"],
        "joined": _serialize_dt(m["joined_at"]) or _serialize_dt(m["created_at"]),
        "is_active": m["is_active"],
        "lifetime": {
            "visits": stats["visits"],
            "spent": float(stats["total_spent"]),
            "tips": float(stats["total_tips"]),
            "last_visit": _serialize_dt(stats["last_visit"]),
        },
        "history": visits,
    })


@dashboard_bp.route("/api/dashboard/day/<date>")
def api_day_detail(date):
    """Drill-down: all tickets for a specific day."""
    tickets = query("""
        SELECT t.ticket_ref, t.status, t.service_price, t.tips, t.vehicle_type,
               t.queued_at, t.started_at, t.completed_at, t.source, t.notes,
               s.name as service_name,
               COALESCE(st.full_name, 'Unassigned') as staff_name,
               COALESCE(m.full_name, t.customer_name, 'Walk-in') as customer
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_staff st ON t.staff_id = st.id
        LEFT JOIN sas_members m ON t.member_id = m.id
        WHERE t.queued_at::date = %s::date
        ORDER BY t.queued_at DESC
    """, (date,))

    total_rev = sum(float(t["service_price"] or 0) for t in tickets if t["status"] == "done")
    total_tips = sum(float(t["tips"] or 0) for t in tickets if t["status"] == "done")

    return jsonify({
        "date": date,
        "total_tickets": len(tickets),
        "done": sum(1 for t in tickets if t["status"] == "done"),
        "revenue": total_rev, "tips": total_tips,
        "tickets": [{
            "ticket_ref": t["ticket_ref"], "status": t["status"],
            "service_name": t["service_name"], "staff_name": t["staff_name"],
            "customer": t["customer"],
            "vehicle_type": (t["vehicle_type"] or "").upper(),
            "price": float(t["service_price"] or 0),
            "tips": float(t["tips"] or 0),
            "source": t["source"],
            "queued_at": _serialize_dt(t["queued_at"]),
            "started_at": _serialize_dt(t["started_at"]),
            "completed_at": _serialize_dt(t["completed_at"]),
            "notes": t["notes"],
        } for t in tickets],
    })


def _serialize_tickets(tickets):
    """Shared ticket serializer with timestamps and durations."""
    result = []
    for t in tickets:
        queued = t["queued_at"]
        started = t.get("started_at")
        completed = t.get("completed_at")

        # Wait time: queued → started (minutes), clamp negatives to None
        wait_min = None
        if queued and started:
            v = int((started - queued).total_seconds() / 60)
            wait_min = v if v >= 0 else None

        # Work time: started → completed (minutes)
        work_min = None
        if started and completed:
            v = int((completed - started).total_seconds() / 60)
            work_min = v if v >= 0 else None

        # Total time: queued → completed (minutes)
        total_min = None
        if queued and completed:
            v = int((completed - queued).total_seconds() / 60)
            total_min = v if v >= 0 else None

        result.append({
            "ticket_ref": t["ticket_ref"],
            "service_name": t["service_name"],
            "vehicle_type": (t["vehicle_type"] or "").upper(),
            "service_price": float(t["service_price"] or 0),
            "tips": float(t["tips"] or 0),
            "staff_name": t["staff_name"] or "—",
            "customer": t["customer"],
            "queued_at": _serialize_dt(queued),
            "started_at": _serialize_dt(started),
            "completed_at": _serialize_dt(completed),
            "wait_min": wait_min,
            "work_min": work_min,
            "total_min": total_min,
        })
    return result


@dashboard_bp.route("/api/dashboard-pnl")
def api_dashboard_pnl():
    """AJAX endpoint for instant P&L view switching."""
    view = request.args.get("view", "today")
    pnl, tickets = _build_pnl(view)
    return jsonify({"pnl": pnl, "tickets": _serialize_tickets(tickets)})


@dashboard_bp.route("/dashboard")
def index():
    """Management dashboard — all data in one connection batch."""
    view = request.args.get("view", "today")

    # All dashboard queries in a SINGLE connection
    results = query_many([
        # 0: Today + period summary stats
        ("""
            SELECT
                COUNT(*) FILTER (WHERE queued_at::date = CURRENT_DATE) as today_total,
                COUNT(*) FILTER (WHERE queued_at::date = CURRENT_DATE AND status = 'queued') as today_queued,
                COUNT(*) FILTER (WHERE queued_at::date = CURRENT_DATE AND status = 'done') as today_completed,
                COALESCE(SUM(service_price) FILTER (WHERE queued_at::date = CURRENT_DATE AND status = 'done'), 0) as today_revenue,
                COALESCE(SUM(tips) FILTER (WHERE queued_at::date = CURRENT_DATE AND status = 'done'), 0) as today_tips,
                COALESCE(AVG(service_price) FILTER (WHERE queued_at::date = CURRENT_DATE AND status = 'done'), 0) as today_avg_ticket,
                COALESCE(SUM(service_price) FILTER (WHERE status = 'done' AND queued_at >= date_trunc('week', CURRENT_DATE)), 0) as week_revenue,
                COALESCE(SUM(tips) FILTER (WHERE status = 'done' AND queued_at >= date_trunc('week', CURRENT_DATE)), 0) as week_tips,
                COUNT(*) FILTER (WHERE status = 'done' AND queued_at >= date_trunc('week', CURRENT_DATE)) as week_tickets,
                COALESCE(SUM(service_price) FILTER (WHERE status = 'done' AND queued_at >= date_trunc('month', CURRENT_DATE)), 0) as month_revenue,
                COALESCE(SUM(tips) FILTER (WHERE status = 'done' AND queued_at >= date_trunc('month', CURRENT_DATE)), 0) as month_tips,
                COUNT(*) FILTER (WHERE status = 'done' AND queued_at >= date_trunc('month', CURRENT_DATE)) as month_tickets,
                COALESCE(SUM(service_price) FILTER (WHERE status = 'done'), 0) as all_revenue,
                COALESCE(SUM(tips) FILTER (WHERE status = 'done'), 0) as all_tips,
                COUNT(*) FILTER (WHERE status = 'done') as all_tickets
            FROM sas_tickets
        """, None),
        # 1: Revenue by service
        ("""
            SELECT s.name, COUNT(*) as count, SUM(t.service_price) as total
            FROM sas_tickets t JOIN sas_services s ON t.service_id = s.id
            WHERE t.status = 'done' AND t.queued_at >= date_trunc('month', CURRENT_DATE)
            GROUP BY s.name ORDER BY total DESC
        """, None),
        # 2: Staff performance (subqueries to avoid cross-product)
        ("""
            SELECT s.id as staff_id, s.full_name, s.role, COALESCE(s.hourly_rate, 18) as hourly_rate,
                COALESCE(tp.tickets_done, 0) as tickets_done,
                COALESCE(tp.revenue_generated, 0) as revenue_generated,
                COALESCE(tp.tips_earned, 0) as tips_earned,
                COALESCE(hp.hours_this_month, 0) as hours_this_month
            FROM sas_staff s
            LEFT JOIN (
                SELECT staff_id,
                    COUNT(*) as tickets_done,
                    SUM(service_price) as revenue_generated,
                    SUM(tips) as tips_earned
                FROM sas_tickets
                WHERE status = 'done' AND queued_at >= date_trunc('month', CURRENT_DATE)
                GROUP BY staff_id
            ) tp ON tp.staff_id = s.id
            LEFT JOIN (
                SELECT staff_id, SUM(hours_worked) as hours_this_month
                FROM sas_shifts
                WHERE shift_date >= date_trunc('month', CURRENT_DATE)::date
                GROUP BY staff_id
            ) hp ON hp.staff_id = s.id
            WHERE s.is_active = TRUE
            ORDER BY tickets_done DESC
        """, None),
        # 3: Daily revenue (14 days)
        ("""
            SELECT queued_at::date as day,
                   COUNT(*) FILTER (WHERE status = 'done') as tickets,
                   COALESCE(SUM(service_price) FILTER (WHERE status = 'done'), 0) as revenue,
                   COALESCE(SUM(tips) FILTER (WHERE status = 'done'), 0) as tips
            FROM sas_tickets WHERE queued_at >= CURRENT_DATE - INTERVAL '14 days'
            GROUP BY queued_at::date ORDER BY day DESC
        """, None),
        # 4: Vehicle type
        ("""
            SELECT vehicle_type, COUNT(*) as count, SUM(service_price) as total
            FROM sas_tickets WHERE status = 'done' AND queued_at >= date_trunc('month', CURRENT_DATE)
            GROUP BY vehicle_type ORDER BY total DESC
        """, None),
        # 5: Members
        ("""
            SELECT COUNT(*) FILTER (WHERE is_active) as total,
                COUNT(*) FILTER (WHERE is_active AND membership_tier = 'vip') as vip,
                COUNT(*) FILTER (WHERE is_active AND membership_tier = 'premium') as premium,
                COUNT(*) FILTER (WHERE is_active AND membership_tier = 'standard') as standard,
                COUNT(*) FILTER (WHERE is_active AND created_at >= date_trunc('month', CURRENT_DATE)) as new_this_month
            FROM sas_members
        """, None),
        # 6: Top members
        ("""
            SELECT m.full_name, m.member_ref, COUNT(*) as visits, SUM(t.service_price) as spent
            FROM sas_members m JOIN sas_tickets t ON t.member_id = m.id
            WHERE t.status = 'done' AND t.queued_at >= date_trunc('month', CURRENT_DATE)
            GROUP BY m.id, m.full_name, m.member_ref
            ORDER BY visits DESC LIMIT 5
        """, None),
    ])

    stats = results[0][0]
    by_service = results[1]
    staff_perf = results[2]
    daily = results[3]
    by_vehicle = results[4]
    members = results[5][0] if results[5] else {}
    top_members = results[6]

    # Build P&L for selected view
    pnl, pnl_tickets = _build_pnl(view)

    # Supplies (optional table)
    try:
        from db import query as q
        supplies = q("""
            SELECT * FROM sas_supplies WHERE is_active = TRUE
            ORDER BY CASE WHEN quantity_on_hand <= reorder_level THEN 0 ELSE 1 END, name
        """)
    except Exception:
        supplies = []

    pnl_tickets_json = _serialize_tickets(pnl_tickets)

    return render_template("dashboard/index.html",
        stats=stats, pnl=pnl, view=view, pnl_tickets_json=pnl_tickets_json,
        by_service=by_service, by_vehicle=by_vehicle,
        staff_perf=staff_perf, daily=daily,
        members=members, top_members=top_members, supplies=supplies)
