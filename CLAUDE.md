# SAL'S Detailed Shine — Internal Operations App

## Overview
Internal ticket management + dashboard for SAL'S Detailed Shine car wash at Brentwood Country Club. Private membership club + mobile wash service.

## Tech Stack
| Component | Tech |
|-----------|------|
| Backend | Flask, psycopg2 |
| Database | Supabase (shared instance, `sas_` prefixed tables) |
| Frontend | Tailwind CSS (CDN), Alpine.js |
| Dashboard | OZ Desktop (Tauri + React) |

## Key Files
| File | Purpose |
|------|---------|
| `app.py` | Flask init, blueprint registration |
| `db.py` | Supabase connection helper |
| `schema.sql` | Table definitions + seed data |
| `routes/tickets.py` | Ticket CRUD, queue, status updates |
| `routes/members.py` | Member directory, add/edit |
| `routes/staff.py` | Staff roster, clock in/out |
| `routes/api.py` | JSON API for OZ Desktop |
| `scripts/json_api.py` | CLI for OZ Desktop data fetching |

## Database Tables
- `sas_services` — 6 services from salsdetailedshine.com
- `sas_tickets` — wash orders (queued→in_progress→done)
- `sas_members` — Brentwood Country Club members
- `sas_staff` — detailers, managers
- `sas_shifts` — staff hours tracking

## Service Menu (from website)
| Service | Sedan | SUV & Van |
|---------|-------|-----------|
| Vacuum Only | $15 | $20 |
| Exterior Wash Only | $20 | $30 |
| Super Wash | $36 | $46 |
| Interior Detail Only | $65 | $80 |
| Deluxe Wash | $75 | $95 |
| Executive Detail | $175 | $195 |

## Run Locally
```bash
cd ~/sas-detail-shine && python3 app.py  # http://localhost:5050
```

## OZ Desktop Integration
```bash
cd ~/sas-detail-shine/scripts && python3 json_api.py all
```

## Rules
- No payment processing in this app (Square + Stripe handle payments separately)
- 2 vehicle types only: Sedan and SUV & Van
- Match salsdetailedshine.com branding: dark theme, gold accents
