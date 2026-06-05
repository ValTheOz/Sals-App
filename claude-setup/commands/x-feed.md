---
description: "Scrape X feed and search tweets via Xpoz MCP"
allowed-tools: Bash, Read, Write, Edit, mcp__xpoz-mcp__getTwitterPostsByAuthor, mcp__xpoz-mcp__getTwitterPostsByKeywords, mcp__xpoz-mcp__getTwitterUser, mcp__xpoz-mcp__getTwitterUsersByKeywords, mcp__xpoz-mcp__searchTwitterUsers
---

# /x-feed — X Feed & Search (Xpoz MCP)

Search X and pull account data using **Xpoz MCP** (not cookies).

**Arguments:** `$ARGUMENTS`

## Architecture

- **ALL scraping/reading:** Xpoz MCP — free, 100K results/mo, 1.5B+ indexed posts
- **Posting only:** X API (OAuth 1.0a in n8n workflows)
- **Cookie scraper:** Legacy fallback only (`x_feed_scraper.py`)

## Workflow

1. Parse arguments:
   - No args → fetch latest from key AI/tech accounts
   - `@username` → fetch posts from specific account via Xpoz
   - `search "query"` → keyword search across all X
   - `trending` → search for trending AI/automation content (high engagement)
   - `glowmancer` → @theglowmancer stats and recent posts
   - `competitors` → check competing AI/tech accounts
   - `status` → show Google Sheet stats
   - `test` → dry run

2. If `@username`:
   Use `mcp__xpoz-mcp__getTwitterPostsByAuthor` with:
   - `username: "<handle without @>"`
   - `fields: ["id", "text", "createdAtDate", "likeCount", "retweetCount", "bookmarkCount", "impressionCount"]`
   - `limit: 20`

3. If `search "query"`:
   Use `mcp__xpoz-mcp__getTwitterPostsByKeywords` with the query.

4. If `trending`:
   Search for high-engagement AI/automation content:
   - Query: `"AI agents" OR "claude code" OR "cursor IDE" OR MCP OR "vibe coding"`
   - Fields: id, text, authorUsername, likeCount, retweetCount, bookmarkCount, impressionCount
   - Sort by engagement to find viral content

5. If `competitors`:
   Pull latest from key accounts: levelsio, swyx, yoheinakajima, hwchase17, n8n_io, arvidkahl, rowancheung

6. If `glowmancer`:
   Same as `/x-likes glowmancer` — @theglowmancer engagement breakdown.

7. Default (no args): Pull trending AI content + Glowmancer stats.

8. Write results to Google Sheet: `https://docs.google.com/spreadsheets/d/1OzQ8vtcVxlG1sTm_giHPtO9it4VD-fJ4vDkY5CrUBRw`

## Key Info

| Item | Value |
|------|-------|
| **Primary Source** | Xpoz MCP (`mcp__xpoz-mcp__*`) |
| **Fallback** | Cookie scraper (`x_feed_scraper.py`) |
| **Sheet** | `1OzQ8vtcVxlG1sTm_giHPtO9it4VD-fJ4vDkY5CrUBRw` |

## Rule

**Xpoz MCP first for ALL reading. Cookies only as fallback. X API only for posting.**

## Examples

```
/x-feed                  → trending AI content + Glowmancer stats
/x-feed @levelsio        → latest from levelsio
/x-feed search "MCP"     → search all X for MCP mentions
/x-feed trending         → high-engagement AI/automation tweets
/x-feed competitors      → check key AI/tech accounts
/x-feed glowmancer       → @theglowmancer breakdown
/x-feed status           → sheet stats
```
