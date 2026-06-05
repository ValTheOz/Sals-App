---
description: "Sync X likes to Google Sheets via Xpoz MCP with categorization"
allowed-tools: Bash, Read, Write, Edit, mcp__xpoz-mcp__getTwitterPostsByAuthor, mcp__xpoz-mcp__getTwitterPostsByKeywords, mcp__xpoz-mcp__getTwitterUser
---

# /x-likes — X Likes Sync (Xpoz MCP)

Sync Oz's X likes and Glowmancer data to Google Sheets using **Xpoz MCP** (not cookies).

**Arguments:** `$ARGUMENTS`

## Architecture

- **ALL scraping/reading:** Xpoz MCP (`mcp__xpoz-mcp__*` tools) — free, 100K results/mo
- **Posting only:** X API (OAuth 1.0a in n8n workflows)
- **Cookie scrapers:** Legacy fallback only if Xpoz is down

## Workflow

1. Parse arguments:
   - No args or `sync` → fetch latest posts from tracked accounts
   - `glowmancer` → fetch @theglowmancer posts + engagement stats
   - `likes` → fetch Oz's liked tweets (cookie fallback — Xpoz doesn't have likes API)
   - `polymarket` → topic: search Xpoz for polymarket/prediction market tweets
   - `openclaw` → topic: search for openclaw/agent/MCP tweets
   - `trading` → topic: search for trading/crypto/algo tweets
   - `vibecoding` → topic: search for vibe coding/Cursor/AI dev tweets
   - `ai` → topic: search for AI agents/automation/LLM tweets
   - `status` → show sheet stats only
   - `test` → dry run, print results but don't write to sheet

2. If `status`:
   ```bash
   /Library/Frameworks/Python.framework/Versions/3.10/bin/python3 -c "
   import gspread
   gc = gspread.service_account(filename='/Users/caneroz/.config/gcp/service-account.json')
   sheet = gc.open_by_key('1OzQ8vtcVxlG1sTm_giHPtO9it4VD-fJ4vDkY5CrUBRw')
   for ws in sheet.worksheets():
       rows = len(ws.get_all_values()) - 1
       if rows > 0: print(f'  {ws.title}: {rows} tweets')
   "
   ```

3. If `glowmancer`:
   Use `mcp__xpoz-mcp__getTwitterPostsByAuthor` with:
   - `username: "theglowmancer"`
   - `fields: ["id", "text", "createdAtDate", "likeCount", "retweetCount", "replyCount", "impressionCount", "bookmarkCount"]`
   - `limit: 50`
   Show engagement stats summary. Write to Google Sheet "Glowmancer" tab.

4. If a topic is given (polymarket, openclaw, trading, vibecoding, ai):
   Use `mcp__xpoz-mcp__getTwitterPostsByKeywords` with topic-specific queries:

   | Topic | Query | Fields |
   |-------|-------|--------|
   | `polymarket` | `"prediction market" OR polymarket OR "event contracts"` | id, text, authorUsername, likeCount, bookmarkCount |
   | `openclaw` | `"AI agents" OR MCP OR "multi-agent" OR "claude code"` | id, text, authorUsername, likeCount, bookmarkCount |
   | `trading` | `"algo trading" OR "trading bot" OR DeFi OR "quant trading"` | id, text, authorUsername, likeCount, bookmarkCount |
   | `vibecoding` | `"vibe coding" OR "cursor IDE" OR "AI coding" OR "claude code"` | id, text, authorUsername, likeCount, bookmarkCount |
   | `ai` | `"AI agents" AND automation` | id, text, authorUsername, likeCount, bookmarkCount, impressionCount |

   Write results to corresponding Google Sheet tab.

5. If `likes` (cookie fallback for actual liked tweets):
   ```bash
   /Library/Frameworks/Python.framework/Versions/3.10/bin/python3 \
     ~/n8n-workspace/_resources/scripts/x_likes_puller.py \
     $( echo "$ARGUMENTS" | grep -q "full" && echo "--full" ) \
     $( echo "$ARGUMENTS" | grep -q "test" && echo "--test" )
   ```

6. Default (no args / `sync`): Run Glowmancer stats + top AI topic search.

7. Show the Google Sheet link after: `https://docs.google.com/spreadsheets/d/1OzQ8vtcVxlG1sTm_giHPtO9it4VD-fJ4vDkY5CrUBRw`

## Topic Sessions

| Topic | Query | What It Catches |
|-------|-------|----------------|
| `polymarket` | prediction markets, event contracts, Polymarket | Trading, arbitrage, whale wallets |
| `openclaw` | AI agents, MCP, multi-agent, claude code | Agent frameworks, skills, orchestration |
| `trading` | algo trading, trading bots, DeFi, quant | All trading content |
| `vibecoding` | vibe coding, Cursor IDE, AI coding | AI-assisted dev, no-code, SaaS |
| `ai` | AI agents AND automation | General AI/automation content |

## Key Info

| Item | Value |
|------|-------|
| **Primary Source** | Xpoz MCP (`mcp__xpoz-mcp__*`) — 100K results/mo free |
| **Fallback** | Cookie scraper (`x_likes_puller.py`) for actual likes |
| **Sheet** | `1OzQ8vtcVxlG1sTm_giHPtO9it4VD-fJ4vDkY5CrUBRw` |
| **Xpoz Creds** | `~/.claude/credentials/xpoz.json` |
| **Cookie Creds** | `~/.config/credentials/x-cookies.json` (fallback only) |

## Rule

**Xpoz MCP first for ALL reading/scraping. Cookies only for likes (Xpoz doesn't have likes endpoint). X API only for posting (in n8n workflows).**

## Examples

```
/x-likes                → Glowmancer stats + AI topic search
/x-likes glowmancer     → @theglowmancer engagement breakdown
/x-likes polymarket      → polymarket tweets from Xpoz
/x-likes ai              → AI agents/automation tweets
/x-likes vibecoding      → vibe coding content
/x-likes likes           → actual liked tweets (cookie fallback)
/x-likes likes full      → full likes sync (cookie)
/x-likes status          → show sheet stats
/x-likes test            → dry run
```
