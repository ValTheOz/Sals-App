#!/usr/bin/env python3
"""
SAL'S Detailed Shine — JSON API for OZ Desktop Dashboard.
Usage: python3 -m json_api all|queue|members|staff|revenue|services
"""
import sys
import os
import json
from decimal import Decimal
from datetime import datetime, date

# Add parent dir for db import
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from db import query, query_one


class DecimalEncoder(json.JSONEncoder):
    def default(self, o):
        if isinstance(o, Decimal):
            return float(o)
        if isinstance(o, (datetime, date)):
            return o.isoformat()
        return super().default(o)


def cmd_all():
    """Full dashboard payload."""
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
        FROM sas_tickets WHERE queued_at::date = CURRENT_DATE
    """)

    revenue = query_one("""
        SELECT
            COALESCE(SUM(service_price) FILTER (
                WHERE status = 'done' AND queued_at >= date_trunc('week', CURRENT_DATE)
            ), 0) as this_week,
            COALESCE(SUM(service_price) FILTER (
                WHERE status = 'done' AND queued_at >= date_trunc('month', CURRENT_DATE)
            ), 0) as this_month
        FROM sas_tickets
    """)

    tickets = query("""
        SELECT t.id, t.ticket_ref, t.status, t.vehicle_type, t.vehicle_info,
               t.license_plate, t.service_price, t.source, t.customer_name,
               t.queued_at, t.started_at, t.completed_at,
               s.name as service_name, s.duration_minutes,
               st.full_name as staff_name, m.full_name as member_name, m.member_ref
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_staff st ON t.staff_id = st.id
        LEFT JOIN sas_members m ON t.member_id = m.id
        WHERE t.queued_at::date = CURRENT_DATE
        ORDER BY t.queued_at DESC
    """)

    members = query_one("""
        SELECT COUNT(*) FILTER (WHERE is_active) as total_active,
               COUNT(*) FILTER (WHERE is_active AND created_at >= date_trunc('month', CURRENT_DATE)) as new_this_month
        FROM sas_members
    """)

    staff = query("""
        SELECT s.id, s.full_name, s.role, sh.clock_in,
            (SELECT COUNT(*) FROM sas_tickets WHERE staff_id = s.id AND status = 'done'
                AND queued_at::date = CURRENT_DATE) as tickets_today
        FROM sas_staff s
        LEFT JOIN sas_shifts sh ON sh.staff_id = s.id AND sh.shift_date = CURRENT_DATE AND sh.clock_out IS NULL
        WHERE s.is_active = TRUE ORDER BY s.full_name
    """)

    by_service = query("""
        SELECT s.name, COUNT(*) as count, SUM(t.service_price) as total
        FROM sas_tickets t JOIN sas_services s ON t.service_id = s.id
        WHERE t.status = 'done' AND t.queued_at >= date_trunc('month', CURRENT_DATE)
        GROUP BY s.name ORDER BY total DESC
    """)

    return {
        "timestamp": datetime.now().isoformat(),
        "queue": {
            "total_today": stats["total_today"],
            "queued": stats["queued"],
            "in_progress": stats["in_progress"],
            "completed": stats["completed"],
            "cancelled": stats["cancelled"],
            "avg_wait_minutes": round(float(stats["avg_wait_minutes"]), 1),
            "tickets": tickets,
        },
        "revenue": {
            "today": stats["revenue_today"],
            "this_week": revenue["this_week"],
            "this_month": revenue["this_month"],
            "by_service": by_service,
        },
        "members": {
            "total_active": members["total_active"],
            "new_this_month": members["new_this_month"],
        },
        "staff": staff,
    }


def cmd_queue():
    return query("""
        SELECT t.*, s.name as service_name, st.full_name as staff_name,
               m.full_name as member_name, m.member_ref
        FROM sas_tickets t
        JOIN sas_services s ON t.service_id = s.id
        LEFT JOIN sas_staff st ON t.staff_id = st.id
        LEFT JOIN sas_members m ON t.member_id = m.id
        WHERE t.queued_at::date = CURRENT_DATE
        ORDER BY t.queued_at DESC
    """)


def cmd_members():
    return query("""
        SELECT *, (SELECT COUNT(*) FROM sas_tickets WHERE member_id = sas_members.id) as visit_count,
               (SELECT MAX(queued_at) FROM sas_tickets WHERE member_id = sas_members.id) as last_visit
        FROM sas_members WHERE is_active = TRUE ORDER BY full_name
    """)


def cmd_staff():
    return query("""
        SELECT s.*,
            (SELECT COUNT(*) FROM sas_tickets WHERE staff_id = s.id AND status = 'done'
                AND queued_at::date = CURRENT_DATE) as tickets_today,
            (SELECT clock_in FROM sas_shifts WHERE staff_id = s.id
                AND shift_date = CURRENT_DATE ORDER BY id DESC LIMIT 1) as today_clock_in,
            (SELECT clock_out FROM sas_shifts WHERE staff_id = s.id
                AND shift_date = CURRENT_DATE ORDER BY id DESC LIMIT 1) as today_clock_out
        FROM sas_staff s WHERE s.is_active = TRUE ORDER BY s.full_name
    """)


def cmd_revenue():
    return query_one("""
        SELECT
            COALESCE(SUM(service_price) FILTER (WHERE status='done' AND queued_at::date = CURRENT_DATE), 0) as today,
            COALESCE(SUM(service_price) FILTER (WHERE status='done' AND queued_at >= date_trunc('week', CURRENT_DATE)), 0) as this_week,
            COALESCE(SUM(service_price) FILTER (WHERE status='done' AND queued_at >= date_trunc('month', CURRENT_DATE)), 0) as this_month,
            COUNT(*) FILTER (WHERE status='done' AND queued_at::date = CURRENT_DATE) as tickets_today,
            COUNT(*) FILTER (WHERE status='done' AND queued_at >= date_trunc('month', CURRENT_DATE)) as tickets_month
        FROM sas_tickets
    """)


def cmd_services():
    return query("SELECT * FROM sas_services WHERE is_active = TRUE ORDER BY sort_order")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "all"
    commands = {
        "all": cmd_all,
        "queue": cmd_queue,
        "members": cmd_members,
        "staff": cmd_staff,
        "revenue": cmd_revenue,
        "services": cmd_services,
    }
    fn = commands.get(cmd)
    if not fn:
        print(json.dumps({"error": f"Unknown command: {cmd}"}))
        sys.exit(1)
    print(json.dumps(fn(), cls=DecimalEncoder, default=str))
