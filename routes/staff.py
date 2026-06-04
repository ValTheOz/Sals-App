"""Staff routes — roster, shifts, clock in/out, detail API."""
from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify
from db import query, query_one, query_many, execute, insert_returning
from datetime import date

staff_bp = Blueprint("staff", __name__)


@staff_bp.route("/")
def index():
    """Staff roster with today's shift status."""
    staff_list = query("""
        SELECT s.*,
            (SELECT COUNT(*) FROM sas_tickets WHERE staff_id = s.id AND status = 'done'
                AND queued_at::date = CURRENT_DATE) as tickets_today,
            (SELECT clock_in FROM sas_shifts WHERE staff_id = s.id
                AND shift_date = CURRENT_DATE ORDER BY id DESC LIMIT 1) as today_clock_in,
            (SELECT clock_out FROM sas_shifts WHERE staff_id = s.id
                AND shift_date = CURRENT_DATE ORDER BY id DESC LIMIT 1) as today_clock_out
        FROM sas_staff s WHERE s.is_active = TRUE ORDER BY s.full_name
    """)
    return render_template("staff/index.html", staff=staff_list)


@staff_bp.route("/api/<int:staff_id>")
def api_detail(staff_id):
    """JSON detail endpoint for staff expansion panel — stats, recent tickets, shifts."""
    results = query_many([
        # Stats: week tickets, month tickets, total revenue, total tips, hours this week, hours this month
        ("""
            SELECT
                COUNT(*) FILTER (WHERE status = 'done'
                    AND queued_at >= date_trunc('week', CURRENT_DATE)) as week_tickets,
                COUNT(*) FILTER (WHERE status = 'done'
                    AND queued_at >= date_trunc('month', CURRENT_DATE)) as month_tickets,
                COALESCE(SUM(service_price) FILTER (WHERE status = 'done'), 0) as total_revenue,
                COALESCE(SUM(tips) FILTER (WHERE status = 'done'), 0) as total_tips
            FROM sas_tickets WHERE staff_id = %s
        """, (staff_id,)),

        # Hours this week / this month from shifts
        ("""
            SELECT
                COALESCE(SUM(hours_worked) FILTER (
                    WHERE shift_date >= date_trunc('week', CURRENT_DATE)::date), 0) as hours_week,
                COALESCE(SUM(hours_worked) FILTER (
                    WHERE shift_date >= date_trunc('month', CURRENT_DATE)::date), 0) as hours_month
            FROM sas_shifts WHERE staff_id = %s
        """, (staff_id,)),

        # Recent tickets (last 5)
        ("""
            SELECT t.ticket_ref, t.status, t.service_price as price,
                   sv.name as service_name, t.queued_at
            FROM sas_tickets t
            LEFT JOIN sas_services sv ON sv.id = t.service_id
            WHERE t.staff_id = %s
            ORDER BY t.queued_at DESC
            LIMIT 5
        """, (staff_id,)),

        # Recent shifts (last 7)
        ("""
            SELECT id, shift_date, clock_in, clock_out, hours_worked, tickets_completed
            FROM sas_shifts
            WHERE staff_id = %s
            ORDER BY shift_date DESC, id DESC
            LIMIT 7
        """, (staff_id,)),
    ])

    stats_row = results[0][0] if results[0] else {}
    hours_row = results[1][0] if results[1] else {}
    recent_tickets = results[2]
    recent_shifts = results[3]

    stats = {
        "week_tickets": int(stats_row.get("week_tickets", 0) or 0),
        "month_tickets": int(stats_row.get("month_tickets", 0) or 0),
        "total_revenue": float(stats_row.get("total_revenue", 0) or 0),
        "total_tips": float(stats_row.get("total_tips", 0) or 0),
        "hours_week": float(hours_row.get("hours_week", 0) or 0),
        "hours_month": float(hours_row.get("hours_month", 0) or 0),
    }

    tickets = [{
        "ticket_ref": t["ticket_ref"],
        "status": t["status"],
        "price": float(t["price"] or 0),
        "service_name": t.get("service_name") or "Unknown",
    } for t in recent_tickets]

    shifts = [{
        "id": sh["id"],
        "date": sh["shift_date"].strftime("%b %d") if sh.get("shift_date") else "",
        "clock_in": sh["clock_in"].strftime("%I:%M %p").lstrip("0") if sh.get("clock_in") else "",
        "clock_out": sh["clock_out"].strftime("%I:%M %p").lstrip("0") if sh.get("clock_out") else "",
        "hours": float(sh["hours_worked"]) if sh.get("hours_worked") else None,
        "tickets_completed": int(sh.get("tickets_completed") or 0),
    } for sh in recent_shifts]

    return jsonify({"stats": stats, "recent_tickets": tickets, "shifts": shifts})


@staff_bp.route("/add", methods=["POST"])
def add():
    """Add staff member."""
    insert_returning("""
        INSERT INTO sas_staff (full_name, phone, email, role, hourly_rate)
        VALUES (%s, %s, %s, %s, %s) RETURNING id
    """, (request.form["full_name"], request.form.get("phone"),
          request.form.get("email"), request.form.get("role", "detailer"),
          request.form.get("hourly_rate") or None))
    flash("Staff member added", "success")
    return redirect(url_for("staff.index"))


@staff_bp.route("/clock-in", methods=["POST"])
def clock_in():
    """Clock in a staff member."""
    staff_id = int(request.form["staff_id"])
    # Check if already clocked in today
    existing = query_one("""
        SELECT id FROM sas_shifts WHERE staff_id = %s AND shift_date = CURRENT_DATE AND clock_out IS NULL
    """, (staff_id,))
    if existing:
        flash("Already clocked in", "warning")
    else:
        insert_returning("""
            INSERT INTO sas_shifts (staff_id, shift_date, clock_in)
            VALUES (%s, CURRENT_DATE, NOW()) RETURNING id
        """, (staff_id,))
        flash("Clocked in", "success")
    return redirect(url_for("staff.index"))


@staff_bp.route("/clock-out", methods=["POST"])
def clock_out():
    """Clock out a staff member and compute hours."""
    staff_id = int(request.form["staff_id"])
    execute("""
        UPDATE sas_shifts
        SET clock_out = NOW(),
            hours_worked = EXTRACT(EPOCH FROM (NOW() - clock_in)) / 3600.0,
            tickets_completed = (SELECT COUNT(*) FROM sas_tickets
                WHERE staff_id = %s AND status = 'done'
                AND queued_at::date = CURRENT_DATE)
        WHERE staff_id = %s AND shift_date = CURRENT_DATE AND clock_out IS NULL
    """, (staff_id, staff_id))
    flash("Clocked out", "success")
    return redirect(url_for("staff.index"))
