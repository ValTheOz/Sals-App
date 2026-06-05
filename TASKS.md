# SAS Detail Shine — Tasks to Finish

> Canonical list (confirmed by Oz 2026-05-30). These are the tech tasks his wife
> couldn't finish while running ops. Drive these to done.

## The 4 majors

### 1. Productionize member app  ⭐ IN PROGRESS
- Member booking portal (`/m/`) Phase 1 is built: 8 pages, PIN auth, PWA manifest.
- **Decisions (2026-06-03):** Host = **Render** (starter ~$7/mo). Domain = **app.salsdetailedshine.com**.
- **Done:**
  - [x] Reviewed UI (home/book/status/chat) — clean, on-brand. Screenshots OK'd.
  - [x] Fixed boot blocker — db.py unexpanded ${POOLER_BASE} DSN
  - [x] `/m/demo` gated behind `SAS_ENABLE_DEMO=1` → 404 in prod
  - [x] Env config: SAS_SECRET_KEY + PORT; requirements.txt; render.yaml; Procfile; runtime.txt; .gitignore
  - [x] Verified gunicorn boots (2 workers); committed locally (7668953)
- **Remaining (needs Oz / external):**
  - [ ] Create PRIVATE GitHub repo + push (CanerTheOz)
  - [ ] Render: new web service from repo, set `SAS_DATABASE_URL` (pooler 6543 string)
  - [ ] Add custom domain app.salsdetailedshine.com + DNS CNAME at registrar
- Test members: SAS-001/100001, SAS-002/100002, SAS-003/100003
- Run local w/ demo: `SAS_ENABLE_DEMO=1 python3 app.py`

### 2. Notifications (SMS / n8n)
- [ ] n8n webhook fires on ticket status change (queued→in_progress→done)
- [ ] Twilio SMS to member on status change
- Needs: n8n workflow + Twilio creds + webhook URL wired into status-update route

### 3. Staff chat + promotions UI
- [ ] Staff-side chat view in ops app (member↔staff via `sas_messages` table)
- [ ] Promotions management UI (campaigns via `sas_promotions` table)
- Tables already exist; just need ops-side pages

### 4. Logo / branding
- [ ] nano-banana-pro logo concepts for Sal's Detailed Shine
- BLOCKED: GEMINI_API_KEY not in shell. Key in `~/turkiyeglow/.env.local` — export manually.
- Biz cards already done (`~/sas-detail-shine/business-cards/`, 4 final PNGs)

## Open bug (not a major)
- Seed data bad timestamps → negative durations. Clamped in `dashboard.py`. Root fix = re-seed.

## Run locally
```bash
cd ~/sas-detail-shine && python3 app.py   # http://localhost:5050
```
