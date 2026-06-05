---
description: Edit the VC Task Agent Sheet (Valerie & Caner)
---

# VC Task Agent Sheet

Edit the vacation rental (VC) task management sheet. This is **Valerie & Caner's (Oz) mutual sheet** — shared task tracker for vacation/short-term rental and housing operations.

## Sheet Details

| Setting | Value |
|---------|-------|
| **Name** | V & C Task Agent |
| **Sheet ID** | `1npOyWNMimNl3zGyYNzg01n3a8oz_aU1SIE-2BB5suUY` |
| **URL** | `https://docs.google.com/spreadsheets/d/1npOyWNMimNl3zGyYNzg01n3a8oz_aU1SIE-2BB5suUY/edit` |
| **Default Tab** | `Tasks` (GID `2012920582`) |
| **Shared Between** | Valerie & Caner (Oz) |
| **Owner** | Oz |

## Tabs

| Tab | GID | Purpose |
|-----|-----|---------|
| **Tasks** | `2012920582` | Main task list (id, title, outcome, project, category, priority, status, owner, due, blocker, notes) |
| **Projects** | `228931360` | Project definitions |
| **Categories** | `639451312` | Category list |
| **Owners** | `168181100` | Team members |
| **Archive** | `1739186690` | Completed/archived tasks |
| **_Dropdowns** | `454133845` | Dropdown values |

## Context

This sheet tracks tasks for vacation rental business operations:
- Property listings (Vrbo, HousingPal, StayDiary, Furnished Finder, Craigslist)
- Properties: Marina41, Edwin Altavey, Premier Suites, Platinum Suites, Housing Pal LA, Stay Del Rey
- Photo management, listing activation, account setup
- Guest operations, supplies, video guides

## How to Access (ALL AGENTS USE THIS)

**Service Account:** `n8n-sheets-bot@ugi-478303.iam.gserviceaccount.com`
**Credentials:** `~/.config/gcp/service-account.json`

```python
import gspread

gc = gspread.service_account(filename="/Users/caneroz/.config/gcp/service-account.json")
sh = gc.open_by_key("1npOyWNMimNl3zGyYNzg01n3a8oz_aU1SIE-2BB5suUY")

# Read all tasks
ws = sh.worksheet("Tasks")
tasks = ws.get_all_records()

# Add a task (append row)
ws.append_row(["T-XXX", "Title", "Outcome", "Project", "Category", "P1", "pending", "Owner", "", "", "Notes"])

# Update a cell (row, col)
ws.update_cell(row, col, "new value")

# Find next task ID
all_vals = ws.get_all_values()
last_id = all_vals[-1][0]  # e.g. "T-023"
next_num = int(last_id.split("-")[1]) + 1
next_id = f"T-{next_num:03d}"
```

## Task Schema

| Column | Description | Values |
|--------|-------------|--------|
| `id` | Task ID | T-001, T-002, etc. |
| `title` | What to do | Free text |
| `outcome` | Definition of done | Free text |
| `project` | Property/category | 🏠 Marina41, 🌴 Housing Pal LA, 🚙 Cars, etc. |
| `category` | Task type | Operations, Content, Life Stuff |
| `priority` | Urgency | P1 (high), P2 (medium), P3 (low) |
| `status` | Current state | pending, in-progress, done, blocked |
| `owner` | Assigned to | Caner, Valerie |
| `due` | Due date | YYYY-MM-DD or empty |
| `blocker` | What's blocking | Free text or empty |
| `notes` | Extra context | Free text |
