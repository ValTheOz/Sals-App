---
paths:
  - "**/*"
description: MCP-first workflow — always use available MCP tools before curl/API
---

# MCP-First Rule

| Method | Token Cost | Use When |
|--------|-----------|----------|
| **MCP tool call** | ~50-200 tokens | **ALWAYS first choice** |
| **curl / HTTP** | ~500-2000 tokens | Only if no MCP exists |
| **Load file** | ~1000-5000 tokens | NEVER unless editing |

## Available Global MCPs (Every Session Has These)

| MCP | Tool Prefix | What It Does |
|-----|-------------|--------------|
| **xpoz-mcp** | `mcp__xpoz-mcp__` | Twitter/X, Instagram, Reddit, TikTok data — search users, get posts, comments, followers |
| **playwright** | `mcp__playwright__` | Full browser automation — click, fill forms, screenshot, navigate JS-heavy sites |
| **lightpanda** | `mcp__lightpanda__` | Fast headless browser (11x faster) — page fetching, markdown dumps, scraping |
| **postgres** | `mcp__postgres__` | Direct SQL to Supabase — SELECT queries (READ ONLY) |
| **base44** | `mcp__base44__` | Base44 app builder |
| **n8n** | `mcp__n8n__` | n8n workflow management — list, get, create, update, activate, execute workflows |
| **claude-peers** | `mcp__claude-peers__` | Inter-session messaging — list_peers, send_message, check_messages, set_summary |
| **adspower** | `mcp__adspower__` | Anti-detect browser profiles — open/close/navigate/screenshot fingerprinted browsers |
| **mempalace** | `mcp__mempalace__` | Persistent semantic memory — search decisions, save learnings, knowledge graph |
| **Gmail** | `mcp__claude_ai_Gmail__` | Gmail access (after auth) |
| **Google Calendar** | `mcp__claude_ai_Google_Calendar__` | Google Calendar access (after auth) |
| **heygen** | `mcp__heygen__` | HeyGen video generation (after auth) |

## CLI Helpers (Available in Every Session via PATH)

| Command | What It Does |
|---------|--------------|
| `n8n-api health` | Check if n8n is up |
| `n8n-api list` | List all workflows |
| `n8n-api list --active` | List active workflows only |
| `n8n-api search "name"` | Search workflows by name |
| `n8n-api get <id>` | Get workflow JSON |
| `n8n-api update <id> <file.json>` | Deploy workflow from local JSON |
| `n8n-api activate <id>` | Activate a workflow |
| `n8n-api deactivate <id>` | Deactivate a workflow |
| `n8n-api create <file.json>` | Create new workflow |
| `n8n-api executions <id>` | Show recent executions |
| `db m "SQL"` | Read+Write to ModelAI Supabase |
| `db t "SQL"` | Read+Write to TurkiyeGlow Supabase |

**n8n-api works from ANY session** — no MCP needed, no SSH needed, no API key needed (auto-loads from config).

## Decision Tree

1. Need n8n workflow ops? → `n8n-api` CLI (list, deploy, activate, search)
2. Need social media data? → `mcp__xpoz-mcp__` (Twitter, IG, Reddit, TikTok)
3. Need to browse/scrape a page? → `mcp__lightpanda__` (fast) or `mcp__playwright__` (JS-heavy/interactive)
4. Need DB query? → `mcp__postgres__query` (read-only SQL)
5. Need DB write? → `bash db m "SQL"` or `bash db t "SQL"` (direct psql)
6. Need browser interaction (clicks, forms)? → `mcp__playwright__`
7. Need persona social accounts? → `mcp__adspower__` (fingerprinted profiles)
8. Need to recall past decisions? → `mcp__mempalace__search` (semantic memory)
9. Need video generation? → `mcp__heygen__` (avatar videos)
10. None of above? → curl/API fallback

## NEVER Do This

- Never ask Oz for API keys — they're already configured in MCPs and CLI helpers
- Never say "I don't have access to n8n" — use `n8n-api` command
- Never say "I can't deploy" — use `n8n-api update <id> <file>`
- Never ask Oz to manually import workflows — deploy via `n8n-api`
- Never use curl to hit APIs when an MCP tool or CLI helper exists
- Never create n8n workflows for simple read/write operations

## HARD ENFORCEMENT (added 2026-04-26)

**Before any `curl` against an MCP-covered host, STOP and use the MCP tool.** Each curl to a cloud API can pull 50–200KB into context. Each MCP call returns 1–5KB of relevant data. Repeated curl-fetching during a session burns the token budget catastrophically.

### Concrete failures that triggered this rule

- **n8n execution forensics via curl**: pulled 158KB of execution JSON to read a 200-char error message. Should have used `mcp__n8n__n8n_executions` or asked Oz to forward the error. **Cost: ~40K tokens for one debug step.**
- **Repeated `n8n-api executions` then full curl fetch** when ALL needed info was already in the workflow JSON (already loaded). Re-fetching = duplicated context.

### Rule
1. **Before any HTTP request to a service that has an MCP**, you MUST use the MCP tool. No exceptions for "convenience" or "I already have curl in muscle memory."
2. **Before fetching execution/log data**, ask yourself: do I actually need the FULL payload, or just the status/last error? Use the narrowest tool first (`mcp__n8n__n8n_executions` for status, only escalate to full data if truly needed).
3. **Cache intermediate results in memory or temp files** — never re-fetch the same data twice in a session.
4. **If you catch yourself about to write `curl` against `n8n.themodelai.agency`, `api.openai.com`, `api.anthropic.com`, etc. → STOP. Use the MCP/SDK.**
5. When user says "you're using too many tokens" or "use MCP" — that means I broke this rule. Acknowledge, switch to MCP, do not repeat in the session.
