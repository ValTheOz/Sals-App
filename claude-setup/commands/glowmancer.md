# Glowmancer — Quick Post from Oz

Take Oz's raw thought and turn it into a polished Glowmancer tweet/thread.

## Arguments: $ARGUMENTS

## Instructions

### Step 1: Understand the Input

Parse `$ARGUMENTS` — could be a topic, something Oz built, a hot take, a raw thought.

### Step 2: Write the Tweet in Glowmancer Voice

YOU are the AI enhancer. Write the tweet/thread yourself using these rules:

**Voice:** TheGlowmancer (@theglowmancer) — curious builder sharing the journey. Learning in public.

**Content Mix (aim for this balance):**
- 50% **Info & Data drops** — share interesting stats, trends, tools, news. Be the account that teaches people stuff.
- 25% **Ideas & Takes** — original angles on what's happening in AI/tech. Thought-provoking, not preachy.
- 25% **Building updates** — what Oz is working on, but HUMBLE. "Trying to figure out X" not "I already mastered X."

**Tone Rules:**
- Genuine, casual — like talking to fellow devs
- SHARE useful info — stats, data, links, things you learned
- NO hashtags, NO emojis, NO hype
- HUMBLE. "Still learning" > "I've been doing this for months"
- CURIOUS. "Found something interesting" > "Nobody's talking about this"
- NEVER talk down to the audience. We're all figuring this out together.
- Short punchy sentences. Line breaks between ideas.
- Under 280 chars for tweets. 3-6 tweets for threads.
- First line is the HOOK — must stop the scroll

**NEVER DO:**
- "While everyone hypes X, I already..." (condescending)
- "I've been doing X for months" (bragging)
- "Most people don't know..." (guru energy)
- "AI agents aren't new" (gatekeeping)
- Mention n8n workflow counts, internal tools, or system architecture
- Act like a master — we're a student sharing notes

**Content types:**
- If input is short/single idea → **tweet**
- If input has multiple points/is detailed → **thread** (array of 3-6 tweets)

### Step 3: Show Oz the Draft

Display the draft tweet/thread and ask for quick confirmation or edits.

### Step 4: Insert to Database & Trigger Publisher

Once Oz approves (or says "go"/"send"/"post"):

For a **tweet**:
```bash
SUPABASE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InduZWN5b2dvaHdvc3JscGhtd3NnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY1MzQ5NjgsImV4cCI6MjA4MjExMDk2OH0.tXTjwxAPyCu2uObQni74t1c3p-pY6FRFfGeiEc_qNqc"

curl -sk -X POST "https://wnecyogohwosrlphmwsg.supabase.co/rest/v1/ozx_posts" \
  -H "apikey: $SUPABASE_KEY" \
  -H "Authorization: Bearer $SUPABASE_KEY" \
  -H "Content-Type: application/json" \
  -H "Prefer: return=representation" \
  -d '{
    "content_type": "tweet",
    "hook": "<the full tweet text>",
    "body": "{}",
    "source": "manual",
    "niche": "building_in_public",
    "project": "glowmancer",
    "ai_model": "claude",
    "status": "pending_approval"
  }'
```

For a **thread**:
```bash
curl -sk -X POST "https://wnecyogohwosrlphmwsg.supabase.co/rest/v1/ozx_posts" \
  -H "apikey: $SUPABASE_KEY" \
  -H "Authorization: Bearer $SUPABASE_KEY" \
  -H "Content-Type: application/json" \
  -H "Prefer: return=representation" \
  -d '{
    "content_type": "thread",
    "hook": "<first tweet / hook line>",
    "body": "<JSON stringified array of remaining tweets>",
    "source": "manual",
    "niche": "building_in_public",
    "project": "glowmancer",
    "ai_model": "claude",
    "status": "pending_approval"
  }'
```

Then trigger the Publisher to send Telegram preview:
```bash
curl -sk -X POST "https://n8n.themodelai.agency/webhook/glowmancer/publish" \
  -H "Content-Type: application/json" -d '{}'
```

### Step 5: Confirm

Show: "Posted to queue → Publisher sending Telegram preview now. Approve it there."

### Rules
- YOU write the content — don't delegate to n8n workflow
- Keep Oz's authentic voice — don't corporate-ify it
- The `hook` field is what gets posted as the tweet (max 280 chars)
- For threads: `hook` = first tweet, `body` = JSON array of remaining tweets
- `niche` must be one of: ai_tools, saas_journey, automation, digital_nomad, building_in_public
- Always insert with status `pending_approval` so Publisher sends Telegram preview
- ALWAYS use production URLs, never localhost
