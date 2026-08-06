"""SMS notifications via Twilio — fires when a car is marked done."""
import os

# In-memory store for SMS opt-ins: {ticket_id: phone_number}
_pending_sms = {}


def store_sms_pending(ticket_id: int, phone: str):
    """Remember that this ticket's customer wants an SMS when done."""
    _pending_sms[ticket_id] = phone


def send_ready_sms(ticket_id: int):
    """Send 'your car is ready' SMS if customer opted in."""
    phone = _pending_sms.pop(ticket_id, None)
    if not phone:
        return

    account_sid = os.getenv("TWILIO_ACCOUNT_SID")
    auth_token = os.getenv("TWILIO_AUTH_TOKEN")
    from_number = os.getenv("TWILIO_FROM_NUMBER")

    if not all([account_sid, auth_token, from_number]):
        return

    try:
        from twilio.rest import Client
        client = Client(account_sid, auth_token)
        client.messages.create(
            body=(
                "Your car is ready at Sal's Detailed Shine! 🚗✨\n"
                "Su auto está listo en Sal's Detailed Shine!"
            ),
            from_=from_number,
            to=_normalize_phone(phone),
        )
    except Exception as e:
        print(f"[SMS] Failed for ticket {ticket_id}: {e}")


def _normalize_phone(phone: str) -> str:
    """Strip non-digits and ensure +1 prefix for US numbers."""
    digits = "".join(c for c in phone if c.isdigit())
    if len(digits) == 10:
        return f"+1{digits}"
    if len(digits) == 11 and digits.startswith("1"):
        return f"+{digits}"
    return phone
