---
description: "Trigger project pipelines via n8n webhooks"
allowed-tools: Bash, Read
user-invocable: true
---

# /pipeline — Trigger Project Pipelines

Trigger a specific project pipeline action via n8n webhook or local script.

**Arguments:** `$ARGUMENTS`

Expected format: `<project> <action>` (e.g., `polymarket scrape`, `glowmancer publish`, `jobs search`)

## Steps

1. **Parse arguments**: Extract project name and action from `$ARGUMENTS`
2. **Read factory.json**: `~/clawd-team/factory.json` — look up the project's pipeline definition
3. **Read workspaces.json**: `~/clawd-team/workspaces.json` — get workspace context and vars
4. **Determine trigger method**:
   - If the pipeline has a matching webhook for the action → trigger via `curl -X POST` to n8n webhook
   - If no webhook → check if there's a ClawdBot skill script for it
   - If neither → report that the action isn't wired yet

5. **Execute the trigger** and show the response

## Available Pipeline Actions

### By Project

| Project | Available Actions | Method |
|---------|-------------------|--------|
| **isla** | `generate`, `publish`, `orchestrate` | n8n webhook |
| **arya** | `generate`, `publish`, `orchestrate` | n8n webhook |
| **glowmancer** | `bridge`, `publish` | n8n webhook |
| **polymarket** | `scan`, `trade` | local script |
| **jobs** | `search`, `apply` | local script |
| **testiglow** | `deploy`, `test` | manual |

### Webhook Mapping

When triggering via n8n webhook, read the API key:
```bash
N8N_KEY=$(python3 -c "import json; c=json.load(open('$HOME/.claude/n8n-config.json')); print(c[c['default']]['api_key'])")
```

Then POST to `https://n8n.themodelai.agency/webhook/<path>` with appropriate JSON body including `{"project": "<project>", "action": "<action>"}`.

## Error Handling

- If project not found in factory.json → list available projects
- If action not found → list available actions for that project
- If webhook fails → show error and suggest checking n8n health
- If no arguments → show usage help with examples

## Examples

```
/pipeline isla generate    → POST /webhook/generate-single-image
/pipeline glowmancer bridge → POST /webhook/glowmancer/bridge
/pipeline jobs search      → Run job search research pipeline
```
