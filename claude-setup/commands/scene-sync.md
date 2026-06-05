# /scene-sync — Scrape & Analyze All Influencer Scenes

Trigger the full scene scraping + analysis pipeline manually.

## What it does
1. Launches AdsPower scraper browser (profile: k1b3o6p3)
2. Scrapes latest posts from ALL 20 influencer accounts
3. Downloads images locally (CDN URLs expire)
4. Analyzes each image with Claude Haiku (Sonnet fallback for refusals)
5. Saves appearance/scene/background/face_expression to `scene_templates` DB
6. Sends Telegram notification with results

## Requirements
- AdsPower app must be running on Mac
- Anthropic API key in `~/.anthropic/api_key`

## How to run

```bash
# Full sync (all accounts)
cd ~/n8n-workspace/projects/ModelAI-Agency/scripts/adspower
ANTHROPIC_API_KEY=$(cat ~/.anthropic/api_key) python3 sync_all_scenes.py

# Analyze-only (no scraping, just process local images)
ANTHROPIC_API_KEY=$(cat ~/.anthropic/api_key) python3 analyze_scenes.py

# Dry run (preview targets)
python3 sync_all_scenes.py --dry-run
```

## Schedule
Already runs automatically twice daily (10AM + 10PM) via launchd:
`com.oz.ig-influencer-scraper`

## Adding new accounts
Edit `config.py` → `SCRAPE_TARGETS` dict → add username under the right category (nurse/fitness_bikini/lifestyle).

## DB table
`scene_templates` — fields: persona_id, source_username, source_post_id, source_url, appearance, scene, background, face_expression, image_url, likes_count, used, scraped_at

## Quick check
```sql
-- Total scenes
SELECT COUNT(*) FROM scene_templates;
-- Analyzed vs total
SELECT COUNT(*) FILTER (WHERE appearance IS NOT NULL) as analyzed, COUNT(*) as total FROM scene_templates;
-- Per account
SELECT source_username, COUNT(*) FROM scene_templates GROUP BY source_username ORDER BY count DESC;
```
