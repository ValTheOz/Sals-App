"""Member portal — customer-facing app for Brentwood Country Club members."""
import os
from functools import wraps
from flask import Blueprint, render_template, request, redirect, url_for, session, jsonify, send_file, abort
from werkzeug.security import check_password_hash, generate_password_hash
from db import query, query_one, execute, insert_returning
from datetime import datetime
import io

member_bp = Blueprint("member", __name__, template_folder="../templates/member")


# ── Auth ──────────────────────────────────────────────────────
def member_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if "member_id" not in session:
            return redirect(url_for("member.login"))
        return f(*args, **kwargs)
    return decorated


def get_current_member():
    """Return current logged-in member dict or None."""
    mid = session.get("member_id")
    if not mid:
        return None
    return query_one("SELECT * FROM sas_members WHERE id = %s AND is_active = TRUE", (mid,))


@member_bp.route("/demo")
def demo_login():
    """Dev shortcut — auto-login as first member for demo.
    Disabled in production: only active when SAS_ENABLE_DEMO=1 (set locally, never in prod env)."""
    if os.environ.get("SAS_ENABLE_DEMO") != "1":
        abort(404)
    member = query_one("SELECT id FROM sas_members WHERE is_active = TRUE ORDER BY id LIMIT 1")
    if member:
        session["member_id"] = member["id"]
        session.permanent = True
    return redirect(url_for("member.home"))


@member_bp.route("/login", methods=["GET", "POST"])
def login():
    if "member_id" in session:
        return redirect(url_for("member.home"))
    error = None
    if request.method == "POST":
        phone = request.form.get("phone", "").strip()
        pin = request.form.get("pin", "").strip()
        member = query_one(
            "SELECT id, full_name, pin_hash FROM sas_members WHERE phone = %s AND is_active = TRUE",
            (phone,)
        )
        if member and member["pin_hash"] and check_password_hash(member["pin_hash"], pin):
            session["member_id"] = member["id"]
            session.permanent = True
            execute("UPDATE sas_members SET last_login = NOW() WHERE id = %s", (member["id"],))
            return redirect(url_for("member.home"))
        error = "Invalid phone number or PIN"
    return render_template("login.html", error=error)


@member_bp.route("/logout")
def logout():
    session.pop("member_id", None)
    return redirect(url_for("member.login"))


# ── Home ──────────────────────────────────────────────────────
@member_bp.route("/")
@member_required
def home():
    member = get_current_member()
    # Active ticket (queued or in_progress)
    active = query_one("""
        SELECT t.*, s.name as service_name, s.duration_minutes,
               st.full_name as staff_name
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_staff st ON t.staff_id = st.id
        WHERE t.member_id = %s AND t.status IN ('queued', 'in_progress')
        ORDER BY t.queued_at DESC LIMIT 1
    """, (member["id"],))
    # Recent completed
    recent = query("""
        SELECT t.ticket_ref, s.name as service_name, t.service_price,
               t.completed_at, t.status
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        WHERE t.member_id = %s AND t.status = 'done'
        ORDER BY t.completed_at DESC LIMIT 5
    """, (member["id"],))
    # Active promotions
    promos = query("""
        SELECT * FROM sas_promotions
        WHERE is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW())
        ORDER BY created_at DESC LIMIT 3
    """)
    return render_template("home.html", member=member, active=active, recent=recent, promos=promos)


# ── Book ──────────────────────────────────────────────────────
@member_bp.route("/book")
@member_required
def book():
    member = get_current_member()
    mode = request.args.get("mode", "club")  # club or mobile
    services = query("""
        SELECT id, name, slug, price_sedan, price_suv, category, duration_minutes,
               includes, available_mobile, available_store, description
        FROM sas_services WHERE is_active = TRUE AND service_type = 'main'
        ORDER BY sort_order
    """)
    if mode == "mobile":
        services = [s for s in services if s.get("available_mobile")]
    return render_template("book.html", member=member, services=services, mode=mode)


@member_bp.route("/book/confirm", methods=["POST"])
@member_required
def book_confirm():
    member = get_current_member()
    service_id = int(request.form["service_id"])
    mode = request.form.get("mode", "club")
    notes = request.form.get("notes", "").strip() or None
    vehicle_type = member.get("vehicle_type") or "sedan"

    svc = query_one("SELECT price_sedan, price_suv FROM sas_services WHERE id = %s", (service_id,))
    price = float(svc["price_suv"] if vehicle_type == "suv" else svc["price_sedan"])

    # Generate ticket ref
    row = query_one("SELECT MAX(id) as max_id FROM sas_tickets")
    next_id = (row["max_id"] or 0) + 1
    ticket_ref = f"T-{next_id:04d}"

    source = "mobile" if mode == "mobile" else "member_portal"

    # Mobile-specific fields
    mobile_address = None
    preferred_date = None
    preferred_time = None
    if mode == "mobile":
        mobile_address = request.form.get("address", "").strip() or member.get("address")
        preferred_date = request.form.get("preferred_date") or None
        preferred_time = request.form.get("preferred_time") or None

    vehicle_info = " ".join(filter(None, [
        str(member.get("vehicle_year") or ""),
        member.get("vehicle_color") or "",
        member.get("vehicle_make") or "",
        member.get("vehicle_model") or ""
    ])).strip() or None

    ticket = insert_returning("""
        INSERT INTO sas_tickets (ticket_ref, member_id, service_id, vehicle_type, vehicle_info,
            license_plate, service_price, status, source, notes,
            mobile_address, preferred_date, preferred_time,
            queued_at, created_at, updated_at)
        VALUES (%s, %s, %s, %s, %s, %s, %s, 'queued', %s, %s, %s, %s, %s, NOW(), NOW(), NOW())
        RETURNING id, ticket_ref
    """, (ticket_ref, member["id"], service_id, vehicle_type, vehicle_info,
          member.get("license_plate"), price, source, notes,
          mobile_address, preferred_date, preferred_time))

    return redirect(url_for("member.status", ref=ticket["ticket_ref"]))


# ── Status ────────────────────────────────────────────────────
@member_bp.route("/status")
@member_bp.route("/status/<ref>")
@member_required
def status(ref=None):
    member = get_current_member()
    if ref:
        ticket = query_one("""
            SELECT t.*, s.name as service_name, s.duration_minutes,
                   st.full_name as staff_name
            FROM sas_tickets t
            JOIN sas_services s ON t.service_id = s.id
            LEFT JOIN sas_staff st ON t.staff_id = st.id
            WHERE t.ticket_ref = %s AND t.member_id = %s
        """, (ref, member["id"]))
    else:
        ticket = query_one("""
            SELECT t.*, s.name as service_name, s.duration_minutes,
                   st.full_name as staff_name
            FROM sas_tickets t
            JOIN sas_services s ON t.service_id = s.id
            LEFT JOIN sas_staff st ON t.staff_id = st.id
            WHERE t.member_id = %s AND t.status IN ('queued', 'in_progress')
            ORDER BY t.queued_at DESC LIMIT 1
        """, (member["id"],))
    return render_template("status.html", member=member, ticket=ticket)


@member_bp.route("/api/status/<ref>")
@member_required
def api_status(ref):
    """JSON endpoint for auto-refresh polling."""
    member = get_current_member()
    ticket = query_one("""
        SELECT t.ticket_ref, t.status, t.started_at, t.completed_at,
               s.name as service_name, s.duration_minutes,
               st.full_name as staff_name
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_staff st ON t.staff_id = st.id
        WHERE t.ticket_ref = %s AND t.member_id = %s
    """, (ref, member["id"]))
    if not ticket:
        return jsonify({"error": "not found"}), 404
    return jsonify({
        "ref": ticket["ticket_ref"],
        "status": ticket["status"],
        "service": ticket["service_name"],
        "duration": ticket["duration_minutes"],
        "staff": ticket["staff_name"],
        "started_at": ticket["started_at"].isoformat() if ticket["started_at"] else None,
        "completed_at": ticket["completed_at"].isoformat() if ticket["completed_at"] else None,
    })


# ── History ───────────────────────────────────────────────────
@member_bp.route("/history")
@member_required
def history():
    member = get_current_member()
    tickets = query("""
        SELECT t.ticket_ref, t.status, t.service_price, t.queued_at, t.completed_at,
               t.vehicle_type, t.source, t.notes, t.tips,
               s.name as service_name, st.full_name as staff_name
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_staff st ON t.staff_id = st.id
        WHERE t.member_id = %s
        ORDER BY t.queued_at DESC
    """, (member["id"],))
    total_spent = sum(float(t["service_price"] or 0) for t in tickets if t["status"] == "done")
    return render_template("history.html", member=member, tickets=tickets, total_spent=total_spent)


# ── Profile ───────────────────────────────────────────────────
@member_bp.route("/profile", methods=["GET", "POST"])
@member_required
def profile():
    member = get_current_member()
    saved = False
    if request.method == "POST":
        email = request.form.get("email", "").strip() or None
        phone = request.form.get("phone", "").strip()
        address = request.form.get("address", "").strip() or None
        vehicle_make = request.form.get("vehicle_make", "").strip() or None
        vehicle_model = request.form.get("vehicle_model", "").strip() or None
        vehicle_year = request.form.get("vehicle_year", "").strip() or None
        vehicle_color = request.form.get("vehicle_color", "").strip() or None
        license_plate = request.form.get("license_plate", "").strip() or None
        execute("""
            UPDATE sas_members SET email=%s, phone=%s, address=%s,
                vehicle_make=%s, vehicle_model=%s, vehicle_year=%s,
                vehicle_color=%s, license_plate=%s, updated_at=NOW()
            WHERE id = %s
        """, (email, phone, address, vehicle_make, vehicle_model,
              int(vehicle_year) if vehicle_year else None,
              vehicle_color, license_plate, member["id"]))
        member = get_current_member()
        saved = True
    return render_template("profile.html", member=member, saved=saved)


@member_bp.route("/profile/pin", methods=["POST"])
@member_required
def change_pin():
    member = get_current_member()
    current = request.form.get("current_pin", "")
    new_pin = request.form.get("new_pin", "")
    if not check_password_hash(member["pin_hash"], current):
        return redirect(url_for("member.profile", error="wrong_pin"))
    if len(new_pin) < 4:
        return redirect(url_for("member.profile", error="short_pin"))
    execute("UPDATE sas_members SET pin_hash = %s WHERE id = %s",
            (generate_password_hash(new_pin), member["id"]))
    return redirect(url_for("member.profile", saved="pin"))


# ── QR Code ───────────────────────────────────────────────────
@member_bp.route("/qr")
@member_required
def qr_page():
    member = get_current_member()
    return render_template("qr.html", member=member)


@member_bp.route("/api/qr/<ref>.png")
def qr_image(ref):
    """Generate QR code PNG for a member ref."""
    try:
        import qrcode
    except ImportError:
        return "qrcode library not installed", 500
    qr = qrcode.QRCode(version=1, box_size=10, border=2)
    qr.add_data(ref)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#0a1628", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return send_file(buf, mimetype="image/png")


# ── Chat ──────────────────────────────────────────────────────
@member_bp.route("/chat", methods=["GET", "POST"])
@member_required
def chat():
    member = get_current_member()
    if request.method == "POST":
        msg = request.form.get("message", "").strip()
        if msg:
            execute("""
                INSERT INTO sas_messages (member_id, sender, message, created_at)
                VALUES (%s, 'member', %s, NOW())
            """, (member["id"], msg))
            return redirect(url_for("member.chat"))
    messages = query("""
        SELECT m.*, s.full_name as staff_name
        FROM sas_messages m
        LEFT JOIN sas_staff s ON m.staff_id = s.id
        WHERE m.member_id = %s
        ORDER BY m.created_at ASC
    """, (member["id"],))
    return render_template("chat.html", member=member, messages=messages)
