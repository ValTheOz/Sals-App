---
description: "OzCommand Dashboard — start, manage, and orchestrate"
---

# OzCommand Dashboard

Start or manage the OzCommand unified dashboard.

## Usage
- `/dash` — Start the dashboard (API :8877 + UI :3001)
- `/dash status` — Check if running
- `/dash stop` — Stop both servers

## Quick Start
```bash
bash ~/n8n-workspace/projects/OzCommand/dashboard/start.sh
```

## URLs
- **UI**: http://localhost:3001
- **API**: http://localhost:8877
- **API Docs**: http://localhost:8877/docs

## What This Is
OzCommand is Oz's unified command center for all 12+ projects. It provides:
- **Mission Control** — Overview of all projects with tier/health/workflow counts
- **Project Deep-Dive** — Planning notes + execution panel per project
- **Cmd+K Command Bar** — Navigate, trigger workflows, check status
- **Service Badges** — Live n8n/Supabase/Hetzner status
- **Workflow Triggers** — Run n8n workflows directly from dashboard
- **Quick Actions** — Open n8n, copy paths, open Supabase per project

## Stack
- Frontend: Next.js 16 + TailwindCSS 4 → :3001
- Backend: FastAPI + httpx → :8877
- Data: workspaces.json + n8n REST API

## Project Path
`~/n8n-workspace/projects/OzCommand/dashboard/`

Start the dashboard now. If argument is "status", check port availability. If "stop", kill processes on :8877 and :3001.
