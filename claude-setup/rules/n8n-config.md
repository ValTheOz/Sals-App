---
paths:
  - "n8n-workspace/**/*"
  - "clawd-team/**/*"
description: n8n configuration and API access patterns
---

# n8n Configuration

## Instances

| Instance | URL | Default |
|----------|-----|---------|
| **Hetzner (24/7)** | `https://n8n.themodelai.agency` / `http://46.225.140.242:5678` | Yes |
| **Local (Docker)** | `http://localhost:5678` | No |
| **Cloud (oztoz)** | `https://oztoz.app.n8n.cloud` | No |

## API Access

Config file: `~/.claude/n8n-config.json`

```bash
N8N_KEY=$(python3 -c "import json; c=json.load(open('$HOME/.claude/n8n-config.json')); print(c[c['default']]['api_key'])")
N8N_URL=$(python3 -c "import json; c=json.load(open('$HOME/.claude/n8n-config.json')); print(c[c['default']]['api_url'])")
```

## MCP Servers

| Server | Purpose |
|--------|---------|
| `n8n-workflow-builder` | Workflow CRUD, execute, activate (Hetzner) |
| `postgres` | Direct Supabase queries |
| `memory` | Knowledge graph persistence |
| `playwright` | Browser automation |
| `firecrawl` | Web scraping |
| `apify` | Web scraping actors |
| `manus-mcp` | Web + code execution |

## Rules

- **ALWAYS use n8n MCP** for workflow operations — not curl
- **NEVER use `localhost:5678`** for production — use `n8n.themodelai.agency`
- **ALWAYS use production webhooks** (`/webhook/`) not test (`/webhook-test/`)
- **n8n MCP limitation:** `mcp__n8n__` points to cloud, NOT Hetzner. Use `n8n-workflow-builder` MCP or REST API for Hetzner.
