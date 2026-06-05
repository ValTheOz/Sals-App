# n8n Factory Organizer

Organize ALL n8n workflows into a module-by-module factory structure — on the server (via **real folders** + tags) AND locally (download into proper project folders).

## Instructions

### API Access — Two APIs Available

n8n has TWO APIs. Use the right one for each task:

| API | Auth Method | Use For |
|-----|------------|---------|
| **Public API** (`/api/v1/`) | `X-N8N-API-KEY` header | Workflow CRUD, activate/deactivate, tags, executions |
| **Internal REST API** (`/rest/`) | Cookie auth + `browser-id` header | **Folders**, moving workflows, project management |

#### Public API (for tags, workflow content, activate/deactivate)
```bash
N8N_KEY=$(python3 -c "import json; c=json.load(open('$HOME/.claude/n8n-config.json')); print(c[c['default']]['api_key'])")
N8N_URL="https://n8n.themodelai.agency"
curl -sk "$N8N_URL/api/v1/workflows" -H "X-N8N-API-KEY: $N8N_KEY"
```

#### Internal REST API (for folders — REQUIRED for folder operations)
```bash
# Step 1: Login to get session cookie (field is emailOrLdapLoginId, NOT email)
curl -sk -c /tmp/n8n_cookies.txt -X POST "$N8N_URL/rest/login" \
  -H "Content-Type: application/json" \
  -H "browser-id: cli-session-oz" \
  -d '{"emailOrLdapLoginId":"mysticmopp@gmail.com","password":"OzN8n2026!"}'

# Step 2: Use cookie + browser-id header for ALL subsequent REST calls
curl -sk -b /tmp/n8n_cookies.txt -H "browser-id: cli-session-oz" \
  "$N8N_URL/rest/workflows?includeFolders=true&filter=..."
```

**CRITICAL: The `browser-id` header is REQUIRED for every REST API call, not just login.**

### Folder Operations (Internal REST API)

| Operation | Method | Endpoint | Body |
|-----------|--------|----------|------|
| **List folders + workflows at root** | GET | `/rest/workflows?includeScopes=true&includeFolders=true&filter={"isArchived":false,"parentFolderId":"0","projectId":"m7EE6XQUghA6pB0k"}&skip=0&take=100&sortBy=updatedAt:desc` | — |
| **List contents of a folder** | GET | `/rest/workflows?includeScopes=true&includeFolders=true&filter={"isArchived":false,"parentFolderId":"{FOLDER_ID}","projectId":"m7EE6XQUghA6pB0k"}&skip=0&take=100` | — |
| **Move workflow into folder** | PATCH | `/rest/workflows/{WORKFLOW_ID}` | `{"parentFolderId": "{FOLDER_ID}"}` |
| **Move workflow to root** | PATCH | `/rest/workflows/{WORKFLOW_ID}` | `{"parentFolderId": null}` |

The response mixes folders (`resource: "folder"`) and workflows in the same `data` array. Filter by `resource` field.

Personal project ID: `m7EE6XQUghA6pB0k`

### Existing Folder IDs (as of Feb 2026)

| Folder | ID | Purpose |
|--------|-----|---------|
| Oz Orchestration | `39a7851a585b4ae39180` | Factory, OzNet, orchestration workflows |
| OzX (Legacy) | `cFbvwp8vhsYImNPI` | Legacy OzX workflows |
| ASMR | `ZU7a2WOBnf1tHcx2` | ASMR-Adrian project |
| Templates | `5kKXCMGVerlIvwtJ` | Downloaded templates |
| Utility | `Hd5HxcaM1gGddsGL` | Utility, TEMP, error handlers |
| Reddit | `K4uKJhOuIznQh7GQ` | Reddit scanning & posting |
| Video | `9gHH15qpVKgxH66e` | Video generation |
| Scrapers | `XGcHEqBJDnj3eYyI` | Data collection |
| Social | `MjXMgZdx6L5ICQtH` | Social media utilities |
| Job Search | `I9hi9xOajzdKekkM` | Job search pipelines |
| Trading & Polymarket | `2on1uZj4GEq3Zrwb` | Trading & prediction markets |
| TestiGlow | `6W6R6eoJQZjhTF0I` | TestiGlow SaaS |
| ModelAI | `jQ3mL8ibjEZE2ZPO` | AI personas (has 5 subfolders) |
| Glowmancer | `9FDRkn12c9PuBUb1` | Glowmancer X persona |
| Booking | `qSf9NBgYZwCOihRV` | Legacy booking (has 3 subfolders) |

### Step 1: Fetch & Classify

Fetch all workflows from production n8n and classify each into a **module** and **subfolder**.

```bash
N8N_KEY=$(python3 -c "import json; c=json.load(open('$HOME/.claude/n8n-config.json')); print(c[c['default']]['api_key'])")
N8N_URL="https://n8n.themodelai.agency"
```

### Classification Rules (name pattern → module/subfolder)

| Pattern | Module | Subfolder | Local Path |
|---------|--------|-----------|------------|
| `Glowmancer` + `Publisher` or `X Publisher` | Glowmancer | publishing | `projects/Glowmancer/workflows/publishing/` |
| `Glowmancer` + `Content` or `Tutorial` or `Deep Dive` or `Builder` or `News` or `Rewriter` | Glowmancer | content | `projects/Glowmancer/workflows/content/` |
| `Glowmancer` + `Scraper` or `Analytics` or `Engagement` | Glowmancer | data | `projects/Glowmancer/workflows/data/` |
| `Glowmancer` + `Summary` or `Router` or `Command` | Glowmancer | utility | `projects/Glowmancer/workflows/utility/` |
| `AliveAI` or `Arya` or `Aura` or `Isla` or `Replicate Master` or `NanoBanana` | ModelAI | brain | `projects/ModelAI-Agency/workflows/brain/` |
| `ModelAI` + `Image` or `Flux` or `Cloudinary` | ModelAI | image | `projects/ModelAI-Agency/workflows/image/` |
| `ModelAI` + `Video` or `Kling` or `SVD` or `Veo` or `WAN` | ModelAI | video | `projects/ModelAI-Agency/workflows/video/` |
| `ModelAI` + `Publisher` or `Approval` or `Carousel` or `Scheduled` | ModelAI | publisher | `projects/ModelAI-Agency/workflows/publisher/` |
| `ModelAI` + `Scraper` or `UGC` or `Instagram` | ModelAI | scraper | `projects/ModelAI-Agency/workflows/scraper/` |
| `Factory` or `Brain` or `Task Dispatch` or `Orchestrat` | OzOrchestrator | orchestration | `projects/OzOrchestrator/workflows/` |
| `Glowmancer Bridge` or `Handoff` | OzOrchestrator | bridge | `projects/OzOrchestrator/workflows/bridge/` |
| `Oz —` or `Oz Daily` or `Daily Report` | OzOrchestrator | reports | `projects/OzOrchestrator/workflows/reports/` |
| `PolyBot` or `Poly` or `Trade` | PolymarketBot | — | `projects/PolymarketBot/workflows/` |
| `DOST` | DOST-AI | — | `projects/DOST-AI/workflows/` |
| `Baby` or `Podcast` | BabyPodcast | — | `projects/BabyPodcast/workflows/` |
| `ASMR` or `Adrian` | ASMR-Adrian | — | `projects/ASMR-Adrian/workflows/` |
| `TurkiyeGlow` | TurkiyeGlow | — | `projects/TurkiyeGlow/workflows/` |
| `Job` or `ATS` or `Resume` or `Application Engine` | JobSearch | — | `projects/JobSearch/workflows/` |
| `OzX` | OzX | — | `projects/OzX/workflows/` |
| `Reddit` | Reddit | — | `projects/Reddit/workflows/` |
| `Guest` or `Housing` or `Stay Del Rey` or `IVR` or `Reservation` or `Booking` or `Cleaning` | Booking | — | `archive/legacy-projects/booking/` |
| `Error Handler` or `Fix Agent` or `Telegram Callback` or `Telegram Approval` or `Global Error` or `Smart Error` | Utility | — | `_resources/utility-workflows/` |
| Known template (has `Template` tag) | Template | — | `_resources/downloaded-templates/` |
| Everything else | Uncategorized | — | `_unsorted/` |

### Step 2: Show Dry Run

Display a table showing:
- Each workflow name, current tags, proposed module/subfolder
- Count per module
- Active vs inactive per module
- Any conflicts or ambiguous matches

**DO NOT apply changes yet — show the plan first.**

### Step 3: Apply (after Oz confirms)

For each workflow:

1. **Move into n8n folder** (Internal REST API — PREFERRED method):
   - Login: `POST /rest/login` with `emailOrLdapLoginId` + `password` + `browser-id` header → save cookie
   - Check if target folder exists at root level
   - Move: `PATCH /rest/workflows/{id}` with `{"parentFolderId": "{folder_id}"}` + cookie + `browser-id`
   - Batch example:
     ```python
     import subprocess, json
     for wf_id, folder_id in moves:
         subprocess.run(['curl', '-sk', '-b', '/tmp/n8n_cookies.txt',
           '-H', 'browser-id: cli-session-oz',
           '-H', 'Content-Type: application/json',
           '-X', 'PATCH', f'{N8N_URL}/rest/workflows/{wf_id}',
           '-d', json.dumps({'parentFolderId': folder_id})])
     ```

2. **Assign hierarchical tag** (Public API — for additional categorization):
   - `GET /api/v1/tags` → check if tag exists
   - `POST /api/v1/tags` → create if missing
   - `PUT /api/v1/workflows/{id}/tags` → assign (append, don't replace existing)

3. **Local side** — Download the workflow JSON to its proper folder:
   - Create folder if it doesn't exist: `mkdir -p ~/n8n-workspace/{local_path}`
   - `GET /api/v1/workflows/{id}` → save as `{SafeName}_{id}.json`
   - If file already exists in a DIFFERENT folder, move it (don't duplicate)

### Step 4: Summary

Show final counts:
- Workflows organized per module
- New tags created
- Files downloaded/moved
- Any that need manual review

### Rules
- Use HTTPS URL (`https://n8n.themodelai.agency`), NOT localhost
- **Folders are the primary organization** — move workflows into n8n folders using the Internal REST API
- **Preserve existing tags** — append new module tag, don't delete old tags
- **REST API requires cookie auth** — login first with `POST /rest/login`, then use `-b /tmp/n8n_cookies.txt -H "browser-id: cli-session-oz"` for ALL calls
- **REST login field is `emailOrLdapLoginId`** (NOT `email`) — this is a common gotcha
- File naming: `{WorkflowName}_{id}.json` (sanitize special chars)
- If a workflow matches multiple patterns, use the FIRST match (most specific wins)
- Templates and archived workflows go to `_resources/` not `projects/`
- **This is the DEFAULT organization** — every new workflow should follow this structure
- **Root level should be CLEAN** — only folders at root, no loose workflows
