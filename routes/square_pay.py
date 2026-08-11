"""Text-to-Pay — generate a Square payment link and text it to the customer."""
import os
import time
from db import query_one, execute

SQUARE_LOCATION_ID = os.getenv("SQUARE_LOCATION_ID", "LGX4GAS3V3VA2")  # SDS (active)


def create_and_send_pay_link(ticket_id: int):
    """Create a Square payment link for a ticket and text it to the customer.

    Returns dict: {ok, url?, error?}
    """
    ticket = query_one("""
        SELECT t.id, t.ticket_ref, t.service_price, t.customer_phone,
               t.customer_name, s.name as service_name,
               m.full_name as member_name
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_members m ON t.member_id = m.id
        WHERE t.id = %s
    """, (ticket_id,))

    if not ticket:
        return {"ok": False, "error": "Ticket not found"}

    phone = (ticket["customer_phone"] or "").strip()
    if not phone:
        return {"ok": False, "error": "No phone number on this ticket"}

    amount_cents = int(round(float(ticket["service_price"]) * 100))
    if amount_cents <= 0:
        return {"ok": False, "error": "Ticket amount is $0"}

    access_token = os.getenv("SQUARE_ACCESS_TOKEN")
    if not access_token:
        return {"ok": False, "error": "Square not configured"}

    # 1. Create the payment link
    try:
        from square import Square
        client = Square(token=access_token)
        result = client.checkout.payment_links.create(
            idempotency_key=f"ticket-{ticket_id}-{int(time.time())}",
            quick_pay={
                "name": f"{ticket['service_name']} — {ticket['ticket_ref']}",
                "price_money": {"amount": amount_cents, "currency": "USD"},
                "location_id": SQUARE_LOCATION_ID,
            },
        )
        pay_link = result.payment_link
        url = pay_link.url
        order_id = pay_link.order_id
    except Exception as e:
        return {"ok": False, "error": f"Square error: {e}"}

    # 2. Save order_id → ticket so the webhook can auto-mark it paid
    execute("""
        UPDATE sas_tickets
        SET square_order_id = %s, pay_link_url = %s, updated_at = NOW()
        WHERE id = %s
    """, (order_id, url, ticket_id))

    # 3. Text the link to the customer via Twilio
    sms_result = _send_pay_sms(phone, url, float(ticket["service_price"]))
    if not sms_result["ok"]:
        # Link was created but text failed — still return the URL so staff can share manually
        return {"ok": True, "url": url, "sms_sent": False, "sms_error": sms_result["error"]}

    return {"ok": True, "url": url, "sms_sent": True}


def _send_pay_sms(phone: str, url: str, amount: float):
    """Text the payment link to the customer."""
    account_sid = os.getenv("TWILIO_ACCOUNT_SID")
    auth_token = os.getenv("TWILIO_AUTH_TOKEN")
    from_number = os.getenv("TWILIO_FROM_NUMBER")
    if not all([account_sid, auth_token, from_number]):
        return {"ok": False, "error": "Twilio not configured"}

    try:
        from twilio.rest import Client
        client = Client(account_sid, auth_token)
        client.messages.create(
            body=(
                f"Sal's Detailed Shine — your total is ${amount:.2f}.\n"
                f"Tap to pay securely: {url}\n\n"
                f"Su total es ${amount:.2f}. Toque para pagar: {url}"
            ),
            from_=from_number,
            to=_normalize_phone(phone),
        )
        return {"ok": True}
    except Exception as e:
        return {"ok": False, "error": str(e)}


def _normalize_phone(phone: str) -> str:
    digits = "".join(c for c in phone if c.isdigit())
    if len(digits) == 10:
        return f"+1{digits}"
    if len(digits) == 11 and digits.startswith("1"):
        return f"+{digits}"
    return phone


def mark_paid_by_order(order_id: str, payment_id: str = None):
    """Called by the Square webhook when a payment completes. Marks ticket paid."""
    ticket = query_one(
        "SELECT id FROM sas_tickets WHERE square_order_id = %s", (order_id,)
    )
    if not ticket:
        return False
    execute("""
        UPDATE sas_tickets
        SET payment_method = 'square_link', paid_at = NOW(),
            square_payment_id = %s, updated_at = NOW()
        WHERE id = %s
    """, (payment_id or "link-paid", ticket["id"]))
    return True
