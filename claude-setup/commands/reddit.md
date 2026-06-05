# /reddit — Reddit Pipeline Command Center

Control the Reddit scanning pipeline. **Uses Xpoz MCP as default for search/scraping.**

## Architecture

- **ALL Reddit search/scraping:** Xpoz MCP (`mcp__xpoz-mcp__getReddit*` tools) — free, 100K results/mo
- **DB pipeline (scan/leads/sync):** Supabase + Python scripts (for campaign tracking)
- **Reddit JSON API:** Legacy fallback only

## Arguments

- `/reddit` or `/reddit status` — Pipeline stats
- `/reddit scan` — Full scan (all active topics)
- `/reddit scan <topic>` — Scan specific topic (partial match: "hair", "n8n", "website")
- `/reddit leads` — Top 15 approved leads with links
- `/reddit leads <campaign>` — Leads filtered by campaign (openclaw, testiglow, modelai, ozautomation)
- `/reddit topics` — List all active monitored topics
- `/reddit sync` — Push approved+analyzed to Google Sheets
- `/reddit rescore` — Re-score all unscored posts
- `/reddit search <keywords>` — Quick Reddit search via **Xpoz MCP** (not saved to DB)
- `/reddit user <username>` — Lookup Reddit user via Xpoz
- `/reddit sub <subreddit>` — Get subreddit info + recent posts via Xpoz
- `/reddit comments <keywords>` — Search Reddit comments via Xpoz

## Instructions

### /reddit status (default)
Query Supabase for pipeline stats:
```sql
SELECT status, COUNT(*) as count FROM reddit_discovered_posts GROUP BY status ORDER BY count DESC;
```
Also show approved by campaign:
```sql
SELECT c.name, COUNT(*) as approved
FROM reddit_discovered_posts p JOIN reddit_campaigns c ON p.campaign_id = c.id
WHERE p.status = 'approved' GROUP BY c.name ORDER BY approved DESC;
```
And last scan time:
```sql
SELECT created_at, posts_found, posts_new FROM reddit_scan_log ORDER BY created_at DESC LIMIT 1;
```
Format as a clean table.

### /reddit scan [topic]
Run the scanner script:
```bash
# Full scan
python3 ~/n8n-workspace/projects/Reddit/scripts/reddit_scanner.py

# Single topic — first find topic ID
# Query: SELECT id, name FROM reddit_monitored_topics WHERE is_active = true AND name ILIKE '%TOPIC%';
python3 ~/n8n-workspace/projects/Reddit/scripts/reddit_scanner.py --topic <TOPIC_ID>
```
Show the output summary when done.

### /reddit leads [campaign]
Query top leads from Supabase:
```sql
-- All campaigns
SELECT relevance_score, subreddit, LEFT(title, 65) as title, url, opportunity_type,
  c.name as campaign
FROM reddit_discovered_posts p
JOIN reddit_campaigns c ON p.campaign_id = c.id
WHERE p.status = 'approved'
ORDER BY p.relevance_score DESC
LIMIT 15;

-- Filtered by campaign
-- Add: AND c.name ILIKE '%CAMPAIGN%'
```
Display as a formatted table with clickable links. Group by campaign.

### /reddit topics
```sql
SELECT t.name, c.name as campaign, t.keywords, t.subreddits
FROM reddit_monitored_topics t
JOIN reddit_campaigns c ON t.campaign_id = c.id
WHERE t.is_active = true
ORDER BY c.name, t.name;
```
Show as clean table with keyword count and top subreddits.

### /reddit sync
```bash
python3 ~/n8n-workspace/projects/Reddit/scripts/reddit_sheets_sync.py
```
Show output + sheet link: https://docs.google.com/spreadsheets/d/1RYFJe-1D7gYX9SnB97Bz0tuwSTbs1kV5F1AJy6Z86Zg

### /reddit rescore
```bash
python3 ~/n8n-workspace/projects/Reddit/scripts/reddit_scorer.py
```

### /reddit search <keywords> (XPOZ MCP — DEFAULT)
Use `mcp__xpoz-mcp__getRedditPostsByKeywords` with:
- `query: "<keywords>"`
- `limit: 20`
- Show: subreddit, title, score, url, author
- DON'T save to DB — just display results.

### /reddit user <username>
Use `mcp__xpoz-mcp__getRedditUser` with:
- `username: "<username>"`
- Show: karma, account age, recent activity

### /reddit sub <subreddit>
Use `mcp__xpoz-mcp__getRedditSubredditWithPostsByName` with:
- `name: "<subreddit>"`
- Show: subscribers, description, recent posts

### /reddit comments <keywords>
Use `mcp__xpoz-mcp__getRedditCommentsByKeywords` with:
- `query: "<keywords>"`
- `limit: 20`
- Show: subreddit, author, comment text, score

## Xpoz MCP Reddit Tools

| Tool | Use For |
|------|---------|
| `getRedditPostsByKeywords` | Search posts by keywords (DEFAULT for `/reddit search`) |
| `getRedditCommentsByKeywords` | Search comments by keywords |
| `getRedditSubredditWithPostsByName` | Get subreddit info + posts |
| `getRedditSubredditsByKeywords` | Find subreddits by topic |
| `getRedditUser` | User profile lookup |
| `getRedditUsersByKeywords` | Find users by keywords |
| `getRedditPostWithCommentsById` | Get specific post + comments |

## Display Format
- Use tables for leads and stats
- Include Reddit links (full URLs)
- Show emoji for opportunity types: recommendation_request, question, comparison, pain_point, discussion, showcase
- Keep it scannable — Oz wants to glance and decide which to engage
