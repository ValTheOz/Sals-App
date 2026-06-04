# SAS Detail Shine — Tasks to Finish

> Canonical list (confirmed by Oz 2026-05-30). These are the tech tasks his wife
> couldn't finish while running ops. Drive these to done.

## The 4 majors

### 1. Productionize member app  ⭐ closest to done
- Member booking portal (`/m/`) Phase 1 is built: 8 pages, PIN auth, PWA manifest.
- **To finish:**
  - [ ] Oz reviews UI at `localhost:5050/m/demo` (auto-login bypass)
  - [ ] Remove `/m/demo` route (`routes/member_portal.py:30`) before prod
  - [ ] Deploy live (host + domain decision needed)
- Test members: SAS-001/100001, SAS-002/100002, SAS-003/100003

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
