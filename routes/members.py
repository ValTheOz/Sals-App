"""Member routes — directory, add, edit."""
import random
from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify
from werkzeug.security import generate_password_hash
from db import query, query_one, execute, insert_returning

members_bp = Blueprint("members", __name__)


@members_bp.route("/")
def index():
    """Member directory."""
    search = request.args.get("q", "").strip()
    if search:
        members = query("""
            SELECT *, (SELECT COUNT(*) FROM sas_tickets WHERE member_id = sas_members.id) as visit_count,
                   (SELECT MAX(queued_at) FROM sas_tickets WHERE member_id = sas_members.id) as last_visit
            FROM sas_members
            WHERE is_active = TRUE
              AND (full_name ILIKE %s OR member_ref ILIKE %s OR license_plate ILIKE %s OR phone ILIKE %s)
            ORDER BY full_name
        """, (f"%{search}%", f"%{search}%", f"%{search}%", f"%{search}%"))
    else:
        members = query("""
            SELECT *, (SELECT COUNT(*) FROM sas_tickets WHERE member_id = sas_members.id) as visit_count,
                   (SELECT MAX(queued_at) FROM sas_tickets WHERE member_id = sas_members.id) as last_visit
            FROM sas_members WHERE is_active = TRUE ORDER BY full_name
        """)
    return render_template("members/index.html", members=members, search=search)


@members_bp.route("/add", methods=["POST"])
def add():
    """Add a new member using their Brentwood member number."""
    ref = request.form.get("member_ref", "").strip()
    if not ref:
        flash("Member number is required", "error")
        return redirect(url_for("members.index"))
    # Check for duplicate
    existing = query_one("SELECT id FROM sas_members WHERE member_ref = %s", (ref,))
    if existing:
        flash(f"Member #{ref} already exists", "error")
        return redirect(url_for("members.index"))
    insert_returning("""
        INSERT INTO sas_members (member_ref, full_name, email, phone, membership_tier,
            vehicle_type, vehicle_make, vehicle_model, vehicle_year, vehicle_color, license_plate, notes)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        RETURNING id
    """, (ref, request.form["full_name"], request.form.get("email"),
          request.form.get("phone"), request.form.get("membership_tier", "standard"),
          request.form.get("vehicle_type", "sedan"), request.form.get("vehicle_make"),
          request.form.get("vehicle_model"), request.form.get("vehicle_year") or None,
          request.form.get("vehicle_color"), request.form.get("license_plate"),
          request.form.get("notes")))
    flash(f"Member #{ref} added", "success")
    return redirect(url_for("members.index"))


@members_bp.route("/<int:member_id>")
def detail(member_id):
    """Member detail with visit history."""
    member = query_one("SELECT * FROM sas_members WHERE id = %s", (member_id,))
    if not member:
        flash("Member not found", "error")
        return redirect(url_for("members.index"))
    tickets = query("""
        SELECT t.*, s.name as service_name, st.full_name as staff_name
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_staff st ON t.staff_id = st.id
        WHERE t.member_id = %s
        ORDER BY t.queued_at DESC LIMIT 50
    """, (member_id,))
    return render_template("members/detail.html", member=member, tickets=tickets)


@members_bp.route("/api/<int:member_id>")
def api_detail(member_id):
    """JSON API for inline member expansion."""
    member = query_one("SELECT * FROM sas_members WHERE id = %s", (member_id,))
    if not member:
        return jsonify({"error": "Not found"}), 404
    stats = query_one("""
        SELECT COUNT(*) as visits,
               COALESCE(SUM(service_price), 0) as total_spent,
               MAX(queued_at) as last_visit
        FROM sas_tickets WHERE member_id = %s AND status = 'done'
    """, (member_id,))
    vehicle_parts = [p for p in [
        member.get("vehicle_year"), member.get("vehicle_color"),
        member.get("vehicle_make"), member.get("vehicle_model")
    ] if p]
    return jsonify({
        "id": member["id"],
        "full_name": member["full_name"],
        "phone": member.get("phone"),
        "email": member.get("email"),
        "membership_tier": member.get("membership_tier", "standard"),
        "vehicle_display": " ".join(str(p) for p in vehicle_parts) if vehicle_parts else None,
        "vehicle_type": member.get("vehicle_type"),
        "license_plate": member.get("license_plate"),
        "joined_at": member["joined_at"].strftime("%b %d, %Y") if member.get("joined_at") else None,
        "notes": member.get("notes"),
        "stats": {
            "visits": stats["visits"] if stats else 0,
            "total_spent": int(stats["total_spent"]) if stats else 0,
            "last_visit": stats["last_visit"].strftime("%b %d, %Y") if stats and stats.get("last_visit") else None,
        }
    })


@members_bp.route("/<int:member_id>/edit", methods=["POST"])
def edit(member_id):
    """Update member info."""
    execute("""
        UPDATE sas_members SET full_name=%s, email=%s, phone=%s, membership_tier=%s,
            vehicle_type=%s, vehicle_make=%s, vehicle_model=%s, vehicle_year=%s,
            vehicle_color=%s, license_plate=%s, notes=%s, updated_at=NOW()
        WHERE id=%s
    """, (request.form["full_name"], request.form.get("email"),
          request.form.get("phone"), request.form.get("membership_tier", "standard"),
          request.form.get("vehicle_type", "sedan"), request.form.get("vehicle_make"),
          request.form.get("vehicle_model"), request.form.get("vehicle_year") or None,
          request.form.get("vehicle_color"), request.form.get("license_plate"),
          request.form.get("notes"), member_id))
    flash("Member updated", "success")
    return redirect(url_for("members.detail", member_id=member_id))


@members_bp.route("/<int:member_id>/generate-pin", methods=["POST"])
def generate_pin(member_id):
    """Generate a random 6-digit PIN for a member."""
    pin = str(random.randint(100000, 999999))
    execute("UPDATE sas_members SET pin_hash = %s WHERE id = %s",
            (generate_password_hash(pin), member_id))
    flash(f"PIN generated: {pin} — share with member securely", "success")
    return redirect(url_for("members.detail", member_id=member_id))


@members_bp.route("/<int:member_id>/reset-pin", methods=["POST"])
def reset_pin(member_id):
    """Reset PIN — clears the hash so member can't log in until new PIN is set."""
    execute("UPDATE sas_members SET pin_hash = NULL WHERE id = %s", (member_id,))
    flash("PIN cleared — member will need a new PIN to log in", "warning")
    return redirect(url_for("members.detail", member_id=member_id))
