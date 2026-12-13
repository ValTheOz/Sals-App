"""Nightly backup — emails a CSV of every ticket to the owner so data is never lost."""
import os
import io
import csv
import smtplib
from datetime import datetime
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email.mime.text import MIMEText
from email import encoders
from db import query


def build_tickets_csv():
    """Export EVERY ticket (all-time) as CSV text."""
    tickets = query("""
        SELECT t.ticket_ref, t.queued_at, t.completed_at, t.status,
               s.name as service_name, t.vehicle_type, t.service_price, t.tips,
               t.payment_method, t.paid_at,
               COALESCE(m.full_name, t.customer_name, 'Guest') as customer,
               m.member_ref, t.customer_phone, t.notes
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_members m ON t.member_id = m.id
        ORDER BY t.queued_at
    """)
    out = io.StringIO()
    w = csv.writer(out)
    w.writerow(["Ticket #", "Created", "Completed", "Status", "Service", "Vehicle",
                "Price", "Tips", "Payment", "Paid At", "Customer", "Member #", "Phone", "Notes"])
    for t in tickets:
        w.writerow([
            t["ticket_ref"],
            t["queued_at"].strftime("%Y-%m-%d %I:%M %p") if t["queued_at"] else "",
            t["completed_at"].strftime("%Y-%m-%d %I:%M %p") if t["completed_at"] else "",
            t["status"],
            t["service_name"],
            (t["vehicle_type"] or "").upper(),
            f"{float(t['service_price'] or 0):.2f}",
            f"{float(t['tips'] or 0):.2f}",
            t["payment_method"] or "",
            t["paid_at"].strftime("%Y-%m-%d %I:%M %p") if t["paid_at"] else "",
            t["customer"],
            t["member_ref"] or "",
            t["customer_phone"] or "",
            t["notes"] or "",
        ])
    return out.getvalue(), len(tickets)


def email_backup():
    """Email the full ticket CSV to the owner. Returns dict."""
    smtp_user = os.getenv("SMTP_USER")
    smtp_pass = os.getenv("SMTP_PASS")
    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    to_email = os.getenv("BACKUP_EMAIL", smtp_user)

    if not smtp_user or not smtp_pass:
        return {"ok": False, "error": "Email not configured"}

    csv_text, count = build_tickets_csv()
    today = datetime.now().strftime("%Y-%m-%d")

    msg = MIMEMultipart()
    msg["From"] = smtp_user
    msg["To"] = to_email
    msg["Subject"] = f"Sal's Detailed Shine — Ticket Backup {today} ({count} tickets)"
    msg.attach(MIMEText(
        f"Automatic nightly backup of all tickets.\n\n"
        f"Total tickets: {count}\n"
        f"Date: {today}\n\n"
        f"Keep this email — it's your safety copy of every ticket.", "plain"))

    attach = MIMEBase("text", "csv")
    attach.set_payload(csv_text.encode())
    encoders.encode_base64(attach)
    attach.add_header("Content-Disposition", f"attachment; filename=sals-tickets-backup-{today}.csv")
    msg.attach(attach)

    try:
        with smtplib.SMTP(smtp_host, smtp_port) as s:
            s.starttls()
            s.login(smtp_user, smtp_pass)
            s.sendmail(smtp_user, to_email, msg.as_string())
        return {"ok": True, "count": count, "sent_to": to_email}
    except Exception as e:
        return {"ok": False, "error": str(e)}
