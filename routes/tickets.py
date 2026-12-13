"""Ticket routes — create, update status, view queue, photo upload."""
import os
import time
import uuid
from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify
from db import query, query_one, execute, insert_returning
from werkzeug.utils import secure_filename

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static", "uploads")

tickets_bp = Blueprint("tickets", __name__)


def _next_ticket_ref():
    """Generate next ticket ref like T-0001."""
    row = query_one("SELECT MAX(id) as max_id FROM sas_tickets")
    next_id = (row["max_id"] or 0) + 1
    return f"T-{next_id:04d}"


@tickets_bp.route("/")
def queue():
    """Live ticket queue."""
    return render_template("tickets/queue_phase2.html")


@tickets_bp.route("/tv")
def tv_display():
    """Big-screen TV queue display."""
    return render_template("tickets/tv.html")


@tickets_bp.route("/crew")
def crew_screen():
    """Simple employee screen — big cards, START and DONE only. For the wash-area iPad."""
    return render_template("tickets/crew.html")


@tickets_bp.route("/new")
def new_ticket():
    """New ticket — simple visual form."""
    return render_template("tickets/new_simple.html")


@tickets_bp.route("/create", methods=["POST"])
def create_ticket():
    """Create a new ticket — auto-starts immediately."""
    raw_service_id = request.form.get("service_id", "").strip()
    if not raw_service_id.isdigit():
        flash("Please select a service before creating the ticket.", "error")
        return redirect(url_for("tickets.new_ticket"))
    service_id = int(raw_service_id)

    vehicle_type = request.form["vehicle_type"]

    # member_id must be the member's numeric database ID (resolved client-side
    # via /lookup-member from the typed ref like "SAS-001"), never the raw ref
    # itself — the column is an integer foreign key. Validate defensively so a
    # stale/garbled value can never crash the insert.
    raw_member_id = request.form.get("member_id", "").strip()
    raw_member_ref = request.form.get("member_ref_text", "").strip()
    member_id = None

    # Try existing DB member first
    if raw_member_id.isdigit():
        if query_one("SELECT id FROM sas_members WHERE id = %s", (int(raw_member_id),)):
            member_id = int(raw_member_id)

    # If member ref was typed but not in DB yet, auto-create a minimal record
    if not member_id and raw_member_ref:
        existing = query_one("SELECT id FROM sas_members WHERE member_ref = %s", (raw_member_ref,))
        if existing:
            member_id = existing["id"]
        else:
            new_m = insert_returning("""
                INSERT INTO sas_members (member_ref, full_name, is_active)
                VALUES (%s, %s, TRUE) RETURNING id
            """, (raw_member_ref, f"Member #{raw_member_ref}"))
            if new_m:
                member_id = new_m["id"]

    customer_name = request.form.get("customer_name", "").strip() or None
    customer_phone = request.form.get("customer_phone", "").strip() or None
    sms_opt_in = request.form.get("sms_opt_in") == "1"
    tip_amount = float(request.form.get("tip_amount", "0") or 0)
    license_plate = request.form.get("license_plate", "").strip() or None
    source = request.form.get("source", "walk_in")
    addon_ids = request.form.getlist("addon_ids")
    urgent = request.form.get("urgent", "false").lower() == "true"
    # pickup_time arrives as "HH:MM" — combine with today's date for a full timestamp
    pickup_time_raw = request.form.get("pickup_time", "").strip()
    pickup_time = None
    if pickup_time_raw:
        from datetime import datetime, date
        try:
            t = datetime.strptime(pickup_time_raw, "%H:%M").time()
            pickup_time = datetime.combine(date.today(), t)
        except ValueError:
            pickup_time = None

    # Get service price, duration, and addon names
    svc = query_one("""
        SELECT price_sedan, price_suv, duration_minutes, name
        FROM sas_services WHERE id = %s
    """, (service_id,))

    if not svc:
        flash("That service could not be found — please pick a service again.", "error")
        return redirect(url_for("tickets.new_ticket"))

    price = float(svc["price_suv"] if vehicle_type == "suv" else svc["price_sedan"])
    duration = svc["duration_minutes"]

    # Add addon prices
    addon_names = []
    for aid in addon_ids:
        addon = query_one("""
            SELECT name, price_sedan, price_suv
            FROM sas_services WHERE id = %s
        """, (int(aid),))
        if addon:
            price += float(addon["price_suv"] if vehicle_type == "suv" else addon["price_sedan"])
            addon_names.append(addon["name"])

    # Build notes
    notes_parts = []
    if addon_names:
        notes_parts.append("Add-ons: " + ", ".join(addon_names))
    if tip_amount > 0:
        notes_parts.append(f"Tip: ${tip_amount:.0f}")
    notes = " | ".join(notes_parts) if notes_parts else None

    ticket_ref = _next_ticket_ref()

    payment_method = 'brentwood' if member_id else 'square'

    # Auto-start ticket immediately when created
    new_ticket = insert_returning("""
        INSERT INTO sas_tickets (
            ticket_ref, service_id, member_id, customer_name, customer_phone,
            vehicle_type, license_plate, service_price, duration_minutes,
            source, notes, urgent, pickup_time, payment_method, status, queued_at, started_at
        )
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW(), NOW())
        RETURNING id
    """, (ticket_ref, service_id, member_id, customer_name, customer_phone,
          vehicle_type, license_plate, price, duration,
          source, notes, urgent, pickup_time, payment_method, 'in_progress'))

    # Schedule SMS if opted in and phone provided
    if sms_opt_in and customer_phone:
        try:
            from routes.sms import store_sms_pending
            store_sms_pending(new_ticket['id'], customer_phone)
        except Exception:
            pass

    flash(f"Ticket {ticket_ref} started", "success")
    return redirect(url_for("tickets.queue"))


@tickets_bp.route("/update-status", methods=["POST"])
def update_status():
    """Update ticket status (queued -> in_progress -> done)."""
    ticket_id = int(request.form["ticket_id"])
    new_status = request.form["status"]

    extra_ts = {
        "in_progress": ", started_at = NOW()",
        "done": ", completed_at = NOW()",
    }.get(new_status, "")

    execute(f"""
        UPDATE sas_tickets
        SET status = %s, updated_at = NOW(){extra_ts}
        WHERE id = %s
    """, (new_status, ticket_id))

    if request.headers.get("X-Requested-With") == "XMLHttpRequest" or request.is_json:
        return jsonify({"ok": True})
    return redirect(url_for("tickets.queue"))


@tickets_bp.route("/api/move-ticket", methods=["POST"])
def api_move_ticket():
    """AJAX endpoint for drag-and-drop status changes."""
    data = request.get_json()
    ticket_id = int(data["ticket_id"])
    new_status = data["status"]
    if new_status not in ('queued', 'in_progress', 'done', 'cancelled'):
        return jsonify({"ok": False, "error": "Invalid status"}), 400

    extra_ts = {
        "in_progress": ", started_at = NOW()",
        "done": ", completed_at = NOW()",
    }.get(new_status, "")

    execute(f"""
        UPDATE sas_tickets
        SET status = %s, updated_at = NOW(){extra_ts}
        WHERE id = %s
    """, (new_status, ticket_id))
    return jsonify({"ok": True})


@tickets_bp.route("/api/queue-today")
def api_queue_today():
    """Real-time queue data with time calculations for the queue display."""
    tickets = query("""
        SELECT t.id, t.ticket_ref, t.status, t.service_price, t.duration_minutes,
               t.started_at, t.completed_at, t.pickup_time, t.urgent,
               t.member_id, t.customer_name, t.payment_method, t.paid_at,
               t.vehicle_type,
               s.name as service_name,
               m.full_name as member_name, m.member_ref
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_members m ON t.member_id = m.id
        WHERE t.queued_at::date = CURRENT_DATE
        ORDER BY CASE WHEN t.status = 'in_progress' THEN 0
                     WHEN t.status = 'queued' THEN 1
                     ELSE 2 END,
                t.queued_at DESC
    """)

    # Add calculated time fields
    from datetime import datetime, timezone
    now = datetime.now(timezone.utc)

    for t in tickets:
        if t["status"] == "in_progress" and t["started_at"]:
            elapsed_sec = (now - t["started_at"].replace(tzinfo=timezone.utc)).total_seconds()
            remaining_sec = max(0, (t["duration_minutes"] * 60) - elapsed_sec)
            t["elapsed_minutes"] = int(elapsed_sec / 60)
            t["remaining_minutes"] = int(remaining_sec / 60)
            t["is_expired"] = remaining_sec <= 0
        else:
            t["elapsed_minutes"] = 0
            t["remaining_minutes"] = t["duration_minutes"] or 0
            t["is_expired"] = False

    return jsonify({
        "tickets": tickets,
        "count_waiting": len([t for t in tickets if t["status"] == "queued"]),
        "count_working": len([t for t in tickets if t["status"] == "in_progress"]),
        "count_done": len([t for t in tickets if t["status"] == "done"])
    })


@tickets_bp.route("/api/auto-complete", methods=["POST"])
def api_auto_complete():
    """Auto-complete tickets that have exceeded their duration."""
    data = request.get_json()
    ticket_id = int(data["ticket_id"])

    execute("""
        UPDATE sas_tickets
        SET status = 'done', completed_at = NOW(), updated_at = NOW()
        WHERE id = %s AND status = 'in_progress'
    """, (ticket_id,))

    _try_send_sms(ticket_id)
    return jsonify({"ok": True})


def _try_send_sms(ticket_id):
    """Fire SMS to customer if they opted in."""
    try:
        from routes.sms import send_ready_sms
        send_ready_sms(ticket_id)
    except Exception:
        pass


@tickets_bp.route("/api/services")
def api_services():
    """Get all active services as JSON."""
    try:
        services = query("""
            SELECT id, name, slug, price_sedan, price_suv, category,
                   duration_minutes, available_mobile, available_store, service_type
            FROM sas_services
            WHERE is_active = TRUE
            ORDER BY sort_order
        """)
    except Exception:
        # service_type column may not exist yet if scripts/update_menu_2026.py
        # hasn't been run against this database. Fall back without it so the
        # ticket form still works (just without add-on filtering).
        services = query("""
            SELECT id, name, slug, price_sedan, price_suv, category,
                   duration_minutes, available_mobile, available_store
            FROM sas_services
            WHERE is_active = TRUE
            ORDER BY sort_order
        """)
        for s in services:
            s["service_type"] = "main"
    return jsonify(services)


@tickets_bp.route("/api/square-init")
def api_square_init():
    """Get Square initialization data for Web Payments SDK."""
    import os
    return jsonify({
        "app_id": os.getenv("SQUARE_APPLICATION_ID"),
        "location_id": "default"  # Will need to fetch actual location from Square
    })


@tickets_bp.route("/api/complete-early", methods=["POST"])
def api_complete_early():
    """Complete ticket before timer expires."""
    data = request.get_json()
    ticket_id = int(data["ticket_id"])

    execute("""
        UPDATE sas_tickets
        SET status = 'done', completed_at = NOW(), updated_at = NOW()
        WHERE id = %s AND status = 'in_progress'
    """, (ticket_id,))

    _try_send_sms(ticket_id)
    return jsonify({"ok": True})


@tickets_bp.route("/square-callback")
def square_callback():
    """Square POS API returns here after payment. Auto-marks ticket paid."""
    status = request.args.get("status")
    ticket_id = request.args.get("ticket_id")
    transaction_id = request.args.get("transaction_id", "")

    if status == "ok" and ticket_id:
        execute("""
            UPDATE sas_tickets
            SET payment_method = 'square', paid_at = NOW(),
                square_payment_id = %s, updated_at = NOW()
            WHERE id = %s
        """, (transaction_id or "pos-paid", int(ticket_id)))
        flash(f"Payment recorded ✓", "success")
    elif status == "cancel":
        flash("Payment cancelled", "warning")
    else:
        flash("Payment failed — try again", "error")

    return redirect(url_for("tickets.queue"))


@tickets_bp.route("/api/mark-paid", methods=["POST"])
def api_mark_paid():
    """Mark a guest/card ticket as paid after charging on Square terminal."""
    data = request.get_json()
    ticket_id = int(data["ticket_id"])
    execute("""
        UPDATE sas_tickets
        SET payment_method = 'square', paid_at = NOW(), updated_at = NOW()
        WHERE id = %s
    """, (ticket_id,))
    return jsonify({"ok": True})


@tickets_bp.route("/api/text-to-pay", methods=["POST"])
def api_text_to_pay():
    """Generate a Square payment link for the ticket and text it to the customer."""
    from routes.square_pay import create_and_send_pay_link
    data = request.get_json()
    ticket_id = int(data["ticket_id"])
    result = create_and_send_pay_link(ticket_id)
    return jsonify(result), (200 if result.get("ok") else 400)


@tickets_bp.route("/square-webhook", methods=["POST"])
def square_webhook():
    """Square calls this when a payment completes. Auto-marks the ticket paid (#6)."""
    import os
    import hmac
    import hashlib
    import base64

    raw_body = request.get_data()

    # Verify the request truly came from Square (if signature key is configured)
    sig_key = os.getenv("SQUARE_WEBHOOK_SIGNATURE_KEY")
    if sig_key:
        notification_url = request.url
        payload = notification_url.encode() + raw_body
        expected = base64.b64encode(
            hmac.new(sig_key.encode(), payload, hashlib.sha256).digest()
        ).decode()
        received = request.headers.get("x-square-hmacsha256-signature", "")
        if not hmac.compare_digest(expected, received):
            return jsonify({"ok": False, "error": "bad signature"}), 403

    event = request.get_json(silent=True) or {}
    event_type = event.get("type", "")

    # We care about completed payments
    if event_type in ("payment.created", "payment.updated"):
        payment = event.get("data", {}).get("object", {}).get("payment", {})
        if payment.get("status") == "COMPLETED":
            order_id = payment.get("order_id")
            payment_id = payment.get("id")
            if order_id:
                from routes.square_pay import mark_paid_by_order
                mark_paid_by_order(order_id, payment_id)

    # Always 200 so Square doesn't retry endlessly
    return jsonify({"ok": True})


@tickets_bp.route("/api/void-ticket", methods=["POST"])
def api_void_ticket():
    """Void/cancel a ticket with reason."""
    data = request.get_json()
    ticket_id = int(data["ticket_id"])
    reason = data.get("reason", "No reason provided").strip()

    execute("""
        UPDATE sas_tickets
        SET status = 'voided', void_reason = %s, updated_at = NOW()
        WHERE id = %s
    """, (reason, ticket_id))

    return jsonify({"ok": True})


@tickets_bp.route("/api/charge-square", methods=["POST"])
def api_charge_square():
    """Process Square payment for walk-in ticket."""
    import os
    from square import Square as Client

    data = request.get_json()
    ticket_id = int(data["ticket_id"])
    amount_cents = int(data["amount_cents"])  # Amount in cents (e.g., 4600 for $46.00)

    # Get ticket
    ticket = query_one("""
        SELECT id, ticket_ref, service_price, member_id
        FROM sas_tickets WHERE id = %s
    """, (ticket_id,))

    if not ticket:
        return jsonify({"ok": False, "error": "Ticket not found"}), 404

    # Member tickets don't get charged in app
    if ticket["member_id"]:
        return jsonify({"ok": False, "error": "Member tickets charged through Brentwood"}), 400

    # Initialize Square client
    client = Client()
    client.access_token = os.getenv("SQUARE_ACCESS_TOKEN")
    client.environment = "production"

    try:
        # Create payment
        from squareup.models.money import Money
        from squareup.models.create_payment_request import CreatePaymentRequest

        amount_money = Money()
        amount_money.amount = amount_cents
        amount_money.currency = "USD"

        body = CreatePaymentRequest()
        body.source_id = data.get("source_id")  # From Square Web Payments SDK
        body.amount_money = amount_money
        body.autocomplete = True
        body.idempotency_key = f"sas-ticket-{ticket_id}-{int(time.time())}"

        result = client.payments.create_payment(body)

        if result.is_success():
            payment_id = result.result.payment.id

            # Update ticket with payment info
            execute("""
                UPDATE sas_tickets
                SET payment_method = 'square',
                    payment_amount = %s,
                    square_payment_id = %s,
                    paid_at = NOW(),
                    updated_at = NOW()
                WHERE id = %s
            """, (amount_cents / 100.0, payment_id, ticket_id))

            return jsonify({
                "ok": True,
                "payment_id": payment_id,
                "amount": amount_cents / 100.0
            })
        else:
            return jsonify({
                "ok": False,
                "error": result.errors[0]["detail"] if result.errors else "Payment failed"
            }), 400

    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500


@tickets_bp.route("/lookup-plate")
def lookup_plate():
    """AJAX: look up member by last digits of license plate."""
    plate = request.args.get("plate", "").strip().upper()
    if not plate:
        return jsonify({"found": False})
    # Match by last N digits (supports both full plate and last 3 digits)
    member = query_one("""
        SELECT id, member_ref, full_name, phone, vehicle_type, vehicle_make,
               vehicle_model, vehicle_color, license_plate, membership_tier
        FROM sas_members
        WHERE (UPPER(license_plate) = %s OR UPPER(license_plate) LIKE %s)
          AND is_active = TRUE
        LIMIT 1
    """, (plate, f"%{plate}"))
    if member:
        return jsonify({"found": True, "member": member})
    return jsonify({"found": False})


@tickets_bp.route("/lookup-member")
def lookup_member():
    """AJAX: look up member by Brentwood member number (any format: 2, 453, 0485)."""
    ref = request.args.get("ref", "").strip()
    if not ref:
        return jsonify({"found": False})

    # Strip leading zeros for flexible matching — "0485" and "485" both find the same member
    ref_stripped = ref.lstrip("0") or "0"

    member = query_one("""
        SELECT id, member_ref, full_name, phone, vehicle_type,
               vehicle_make, vehicle_model, vehicle_color, license_plate, membership_tier
        FROM sas_members
        WHERE (member_ref = %s OR member_ref = %s OR LTRIM(member_ref, '0') = %s)
          AND is_active = TRUE
        LIMIT 1
    """, (ref, ref_stripped, ref_stripped))

    if member:
        return jsonify({"found": True, "member": member})
    return jsonify({"found": False})


@tickets_bp.route("/history")
def history():
    """Ticket history with date, date range, and status filters."""
    date = request.args.get("date")
    date_from = request.args.get("date_from")
    date_to = request.args.get("date_to")
    status_filter = request.args.get("status", "")

    # Build WHERE clauses
    conditions = []
    params = []

    if date_from and date_to:
        conditions.append("t.queued_at::date BETWEEN %s AND %s")
        params.extend([date_from, date_to])
    elif date:
        conditions.append("t.queued_at::date = %s")
        params.append(date)

    if status_filter and status_filter in ('queued', 'in_progress', 'done', 'cancelled'):
        conditions.append("t.status = %s")
        params.append(status_filter)

    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""
    limit = "" if conditions else "LIMIT 100"

    tickets = query(f"""
        SELECT t.*, s.name as service_name, st.full_name as staff_name,
               m.full_name as member_name, m.member_ref
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_staff st ON t.staff_id = st.id
        LEFT JOIN sas_members m ON t.member_id = m.id
        {where}
        ORDER BY t.queued_at DESC
        {limit}
    """, tuple(params) if params else None)

    return render_template("tickets/history.html",
        tickets=tickets, date=date, date_from=date_from, date_to=date_to,
        status_filter=status_filter)


@tickets_bp.route("/history/export")
def export_tickets():
    """Export tickets as CSV or printable HTML (for PDF via browser print)."""
    from flask import Response, make_response
    import csv
    import io

    date = request.args.get("date")
    date_from = request.args.get("date_from")
    date_to = request.args.get("date_to")
    fmt = request.args.get("format", "csv")

    if date_from and date_to:
        tickets = query("""
            SELECT t.ticket_ref, s.name as service_name, t.vehicle_type,
                   t.service_price, t.status, t.license_plate, t.notes,
                   t.queued_at, t.started_at, t.completed_at,
                   COALESCE(m.full_name, t.customer_name, 'Walk-in') as customer,
                   m.member_ref, st.full_name as staff_name
            FROM sas_tickets t
            JOIN sas_services s ON t.service_id = s.id
            LEFT JOIN sas_staff st ON t.staff_id = st.id
            LEFT JOIN sas_members m ON t.member_id = m.id
            WHERE t.queued_at::date BETWEEN %s AND %s
            ORDER BY t.queued_at
        """, (date_from, date_to))
        period_label = f"{date_from} to {date_to}"
    elif date:
        tickets = query("""
            SELECT t.ticket_ref, s.name as service_name, t.vehicle_type,
                   t.service_price, t.status, t.license_plate, t.notes,
                   t.queued_at, t.started_at, t.completed_at,
                   COALESCE(m.full_name, t.customer_name, 'Walk-in') as customer,
                   m.member_ref, st.full_name as staff_name
            FROM sas_tickets t
            JOIN sas_services s ON t.service_id = s.id
            LEFT JOIN sas_staff st ON t.staff_id = st.id
            LEFT JOIN sas_members m ON t.member_id = m.id
            WHERE t.queued_at::date = %s
            ORDER BY t.queued_at
        """, (date,))
        period_label = date
    else:
        return redirect(url_for("tickets.history"))

    if fmt == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Ticket ID", "Date", "Customer", "Member #", "Service",
                        "Vehicle", "Price", "Status", "Staff", "Plate", "Notes"])
        for t in tickets:
            writer.writerow([
                t["ticket_ref"],
                t["queued_at"].strftime("%Y-%m-%d %I:%M %p") if t["queued_at"] else "",
                t["customer"],
                t["member_ref"] or "",
                t["service_name"],
                (t["vehicle_type"] or "").upper(),
                f"${float(t['service_price']):.0f}",
                t["status"],
                t["staff_name"] or "",
                t["license_plate"] or "",
                t["notes"] or "",
            ])
        resp = make_response(output.getvalue())
        resp.headers["Content-Type"] = "text/csv"
        resp.headers["Content-Disposition"] = f"attachment; filename=sas-tickets-{period_label}.csv"
        return resp

    # PDF format = printable HTML page (user prints via browser)
    done_tickets = [t for t in tickets if t["status"] == "done"]
    total_rev = sum(float(t["service_price"]) for t in done_tickets)
    return render_template("tickets/print.html",
        tickets=tickets, period_label=period_label,
        total_rev=total_rev, done_count=len(done_tickets))


@tickets_bp.route("/upload-ticket", methods=["GET", "POST"])
def upload_ticket():
    """Upload a photo of a paper ticket — creates a ticket from the image."""
    if request.method == "GET":
        services = query("""
            SELECT id, name, price_sedan, price_suv, service_type
            FROM sas_services WHERE is_active = TRUE ORDER BY sort_order
        """)
        staff = query("SELECT id, full_name, role FROM sas_staff WHERE is_active = TRUE ORDER BY full_name")
        return render_template("tickets/upload.html", services=services, staff=staff)

    # POST — handle the upload
    photo = request.files.get("photo")
    service_id = request.form.get("service_id")
    vehicle_type = request.form.get("vehicle_type", "sedan")
    staff_id = request.form.get("staff_id") or None
    tips = float(request.form.get("tips", "0") or 0)
    notes = request.form.get("notes", "").strip() or None

    photo_url = None
    if photo and photo.filename:
        ext = photo.filename.rsplit(".", 1)[-1].lower() if "." in photo.filename else "jpg"
        filename = f"{uuid.uuid4().hex[:12]}.{ext}"
        os.makedirs(UPLOAD_DIR, exist_ok=True)
        photo.save(os.path.join(UPLOAD_DIR, filename))
        photo_url = f"/static/uploads/{filename}"

    if service_id:
        svc = query_one("SELECT price_sedan, price_suv FROM sas_services WHERE id = %s", (int(service_id),))
        price = float(svc["price_suv"] if vehicle_type == "suv" else svc["price_sedan"])
    else:
        # Manual price entry for paper tickets
        price = float(request.form.get("manual_price", "0") or 0)
        service_id = query_one("SELECT id FROM sas_services ORDER BY sort_order LIMIT 1")["id"]

    ticket_ref = _next_ticket_ref()
    insert_returning("""
        INSERT INTO sas_tickets (ticket_ref, service_id, staff_id,
            vehicle_type, service_price, source, notes, tips, photo_url, status)
        VALUES (%s, %s, %s, %s, %s, 'paper_ticket', %s, %s, %s, 'done')
        RETURNING id
    """, (ticket_ref, service_id, staff_id, vehicle_type, price,
          notes, tips, photo_url))

    flash(f"Paper ticket {ticket_ref} uploaded — ${price:.0f}", "success")
    return redirect(url_for("tickets.queue"))
