# P1·QA — Run QA Suite

Trigger P1·QA scan on any URL. Runs 20 AI agents, generates branded HTML report.

## Usage
```
/p1qa <url> [options]
```

## Arguments
- `$ARGUMENTS` — URL to test (required). Options: `maxPages=N`, `clientName=Name`, `--direct`, `--demo`

## Instructions

Parse the arguments from `$ARGUMENTS`:
- Extract the URL (first argument, must start with http:// or https://)
- Extract `maxPages` if provided (default: 15)
- Extract `clientName` if provided (default: extract domain from URL)
- Check for `--direct` flag (skip n8n, hit Hetzner directly)
- Check for `--demo` flag (run demo-audit with 3 agents only)

### Mode 1: Pipeline (default) — Full 20-Agent Suite

**Step 1 — Trigger:**
```bash
curl -sk -X POST "https://n8n.themodelai.agency/webhook/qa/pipeline/trigger" \
  -H "Content-Type: application/json" \
  -d '{"url":"<URL>","maxPages":<MAXPAGES>,"clientName":"<CLIENT_NAME>"}'
```

Save the `runId` from the response. Tell Oz:
- Pipeline running — 20 agents scanning in 2 batches (5-10 min)
- **Batch A (11):** Aegis, Indexer, Pulse, Schema, Vault, Prism, Blitz, Canvas, Reach, Qubit, Deps
- **Batch B (7):** Phantom, Logic, Sentinel, Guardian, Oracle, Dimension, Beacon
- **+ QA Lead** aggregates and grades

**Step 2 — Poll until complete (check every 60 seconds, max 12 attempts):**
```bash
curl -s "https://wnecyogohwosrlphmwsg.supabase.co/rest/v1/qas_test_runs?run_id=eq.<RUN_ID>&select=run_id,grade,score,pass_rate,total_bugs,status,client_name" \
  -H "apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InduZWN5b2dvaHdvc3JscGhtd3NnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjUzNDk2OCwiZXhwIjoyMDgyMTEwOTY4fQ.-tapk-NduTNS5Hb5zpzpNND7nAuou8aZZKqPjfq82tA" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InduZWN5b2dvaHdvc3JscGhtd3NnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjUzNDk2OCwiZXhwIjoyMDgyMTEwOTY4fQ.-tapk-NduTNS5Hb5zpzpNND7nAuou8aZZKqPjfq82tA"
```

Poll logic: run this in background with `sleep 60` between attempts. Check `status` field:
- `"running"` or `"planned"` → keep waiting
- `"complete"` → proceed to Step 3
- If not found after first check → wait, Step 1 may still be creating the row

**Step 3 — Show results table:**

When status is `"complete"`, present:
| Metric | Value |
|--------|-------|
| Grade | {grade} |
| Score | {score}/100 |
| Pass Rate | {pass_rate}% |
| Total Bugs | {total_bugs} |
| Status | complete |

**Step 4 — Fetch full report JSON:**
```bash
curl -s "https://wnecyogohwosrlphmwsg.supabase.co/rest/v1/qas_test_runs?run_id=eq.<RUN_ID>&select=report_json" \
  -H "apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InduZWN5b2dvaHdvc3JscGhtd3NnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjUzNDk2OCwiZXhwIjoyMDgyMTEwOTY4fQ.-tapk-NduTNS5Hb5zpzpNND7nAuou8aZZKqPjfq82tA" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InduZWN5b2dvaHdvc3JscGhtd3NnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NjUzNDk2OCwiZXhwIjoyMDgyMTEwOTY4fQ.-tapk-NduTNS5Hb5zpzpNND7nAuou8aZZKqPjfq82tA" > /tmp/qc_raw.json
```

**Step 5 — Generate branded HTML report and open it:**
```bash
node /Users/caneroz/quantacore/core/scripts/render-report.mjs /tmp/qc_raw.json /tmp/qc_report.html && open /tmp/qc_report.html
```

This generates the full interactive branded report with:
- SVG severity donut chart + agent bar charts
- All agent results with grades per module
- Clickable bug cards sorted by severity
- Category tabs (Security, A11y, Performance, etc.)
- Screenshots with lightbox
- P1·QA branding

Also save a dated copy:
```bash
cp /tmp/qc_report.html ~/quantacore/reports/<CLIENT_NAME>-report-$(date +%Y-%m-%d).html
```

**IMPORTANT:** Use `service_role` key for ALL Supabase queries (the anon key cannot read qas_test_runs due to RLS).

### Mode 2: Direct (`--direct`) — Hit Hetzner Engine

For faster results without the n8n pipeline:

**Full suite (20 agents) with HTML report:**
```bash
curl -s -X POST "http://46.225.140.242:4400/api/suite/smart" \
  -H "Content-Type: application/json" \
  -H "x-api-key: qc_live_s3cR3tK3y_2024" \
  -d '{"url":"<URL>","maxPages":<MAXPAGES>}' > /tmp/qc_raw_direct.json
```

Then wrap it for the render script and generate HTML:
```bash
python3 -c "import json; d=json.load(open('/tmp/qc_raw_direct.json')); json.dump([{'report_json':d}], open('/tmp/qc_raw.json','w'))"
node /Users/caneroz/quantacore/core/scripts/render-report.mjs /tmp/qc_raw.json /tmp/qc_report.html && open /tmp/qc_report.html
```

**Demo audit (3 agents — Security, A11y, SEO):**
```bash
curl -s -X POST "http://46.225.140.242:4400/api/demo-audit" \
  -H "Content-Type: application/json" \
  -d '{"url":"<URL>"}' > /tmp/qaai_demo.json
```
Then wrap + render same as above.

**Individual agent endpoints:**
`/api/security`, `/api/performance`, `/api/accessibility`, `/api/seo`, `/api/functional`, `/api/e2e`, `/api/api-testing`, `/api/auth-testing`, `/api/vibe-code`, `/api/database`, `/api/design-review`, `/api/mobile`, `/api/visual-regression`, `/api/credential-scanner`, `/api/prompt-injection`, `/api/webgl`, `/api/quantum-ready`, `/api/pwa`, `/api/dependency-audit`

## Pipeline Workflow IDs
| Step | n8n ID | Purpose |
|------|--------|---------|
| 1 | `rfplL0dNpyERfs1N` | Trigger & Plan |
| 2 | `0i4JfpJSigUmMoHs` | Execute Suite (5-10 min) |
| 3 | `fMqil8ugXQjDpm8W` | Parse Results |
| 4 | `IoSzSUcGrBIpsvJC` | Alerts & Delivery |
| 5 | `7wHgPrYy6Qg6CbTW` | Trend Tracker |

## 20 Agents (Codenames)
| Codename | Agent | Focus |
|----------|-------|-------|
| Aegis | Security | Headers, OWASP, misconfig |
| Blitz | Performance | Load times, CWV, resources |
| Prism | Accessibility | WCAG, a11y, keyboard |
| Indexer | SEO | Meta, OG, structured data |
| Phantom | E2E | Critical user paths |
| Sentinel | API | Contracts, CORS, status |
| Logic | Functional | Forms, nav, interactions |
| Guardian | Auth | Login, RBAC, sessions |
| Hound | Bug Reporter | Aggregation, QA Lead |
| Pulse | Vibe Code | Code quality, bundles |
| Schema | Database | SQL injection, leaks |
| Canvas | Design Review | UX, spacing, touch |
| Reach | Mobile | Viewports, touch targets |
| Vault | Credential Scanner | Secrets, API keys |
| Oracle | Prompt Injection | LLM security, jailbreak |
| Pixel | Visual Regression | Screenshot diffs |
| Dimension | WebGL/3D | Three.js, glTF, FPS |
| Qubit | Quantum Ready | PQC, TLS, CNSA 2.0 |
| Beacon | PWA | Manifest, SW, offline |
| Deps | Dependencies | CVEs, supply chain |
