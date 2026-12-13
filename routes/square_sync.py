"""Pull contractor shift hours from Square Labor API → sas_shifts table."""
import os
from datetime import date, datetime, timezone, timedelta
from db import query_one, execute, insert_returning, query

DEFAULT_HOURLY_RATE = 18


def sync_shifts_for_date(target_date: date = None):
    """Pull Square shifts for a given date and upsert into sas_shifts."""
    if target_date is None:
        target_date = date.today()

    access_token = os.getenv("SQUARE_ACCESS_TOKEN")
    if not access_token:
        return {"ok": False, "error": "No SQUARE_ACCESS_TOKEN in .env"}

    try:
        from square import Square
        from square.requests.timecard_query import TimecardQueryParams, TimecardFilterParams
        from square.requests.time_range import TimeRangeParams

        client = Square(token=access_token)

        # Filter to shifts that START within the target date (UTC)
        day_start = datetime(target_date.year, target_date.month, target_date.day,
                             0, 0, 0, tzinfo=timezone.utc).isoformat()
        day_end = datetime(target_date.year, target_date.month, target_date.day,
                           23, 59, 59, tzinfo=timezone.utc).isoformat()

        result = client.labor.search_timecards(
            query=TimecardQueryParams(
                filter=TimecardFilterParams(
                    start=TimeRangeParams(start_at=day_start, end_at=day_end)
                )
            ),
            limit=200
        )

        timecards = result.timecards or []
        synced = 0

        for tc in timecards:
            team_member_id = tc.team_member_id
            if not tc.start_at:
                continue

            clock_in = datetime.fromisoformat(str(tc.start_at).replace("Z", "+00:00"))
            clock_out = datetime.fromisoformat(str(tc.end_at).replace("Z", "+00:00")) if tc.end_at else None
            # If still clocked in (no clock-out), count hours from clock-in until now
            # so labor shows live during the workday instead of $0.
            end_for_calc = clock_out or datetime.now(timezone.utc)
            hours_worked = round((end_for_calc - clock_in).total_seconds() / 3600, 2)

            # Match to sas_staff by square_employee_id
            staff = query_one(
                "SELECT id FROM sas_staff WHERE square_employee_id = %s AND is_active = TRUE",
                (team_member_id,)
            )

            if not staff:
                # Look up their name from Square
                try:
                    tm_result = client.team_members.get(team_member_id)
                    tm = tm_result.team_member
                    name = f"{getattr(tm, 'given_name', '')} {getattr(tm, 'family_name', '')}".strip()
                except Exception:
                    name = f"Employee {str(team_member_id)[:8]}"

                new_staff = insert_returning("""
                    INSERT INTO sas_staff (full_name, role, hourly_rate, is_active, square_employee_id)
                    VALUES (%s, 'detailer', %s, TRUE, %s)
                    ON CONFLICT (square_employee_id) DO UPDATE SET full_name = EXCLUDED.full_name
                    RETURNING id
                """, (name or team_member_id, DEFAULT_HOURLY_RATE, team_member_id))
                staff_id = new_staff["id"] if new_staff else None
            else:
                staff_id = staff["id"]

            if not staff_id:
                continue

            execute("""
                INSERT INTO sas_shifts (staff_id, shift_date, clock_in, clock_out, hours_worked)
                VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (staff_id, shift_date)
                DO UPDATE SET clock_in = EXCLUDED.clock_in,
                              clock_out = EXCLUDED.clock_out,
                              hours_worked = EXCLUDED.hours_worked
            """, (staff_id, target_date, clock_in, clock_out, hours_worked))
            synced += 1

        return {"ok": True, "synced": synced, "date": target_date.isoformat()}

    except Exception as e:
        return {"ok": False, "error": str(e)}


def get_labor_for_date(target_date: date = None):
    """Return total labor hours + cost for a given date (syncs from Square first)."""
    if target_date is None:
        target_date = date.today()

    sync_shifts_for_date(target_date)

    row = query_one("""
        SELECT COALESCE(SUM(sh.hours_worked), 0) as total_hours,
               COALESCE(SUM(sh.hours_worked * COALESCE(st.hourly_rate, %s)), 0) as total_cost
        FROM sas_shifts sh
        JOIN sas_staff st ON sh.staff_id = st.id
        WHERE sh.shift_date = %s
    """, (DEFAULT_HOURLY_RATE, target_date))

    return {
        "hours": float(row["total_hours"]),
        "cost": float(row["total_cost"]),
    }
