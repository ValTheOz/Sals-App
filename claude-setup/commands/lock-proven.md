# /lock-proven — Save AliveAI gallery item as canonical (persona, theme) template

Lock a hand-picked AliveAI gen as the proven_payloads row for that cell. Future `gen_from_team`
runs read this verbatim and swap only clothing/pose. The matrix fills cell-by-cell as Oz approves.

## Arguments

`/lock-proven <aliveai_prompt_id_or_gallery_url> <persona> <theme> [notes]`

Examples:
- `/lock-proven b4d7d4b9-9d3c-41fe-b7be-c9f6fb5d7094 mia home_unwind`
- `/lock-proven https://aliveai.app/gallery/item/abc123... arya gym_day "great hands, clean hair"`
- `/lock-proven <id> arya gym_day --replace` ← overwrite existing cell

Theme keys (must match `theme_templates.theme_key`): `gym_day`, `bikini_pool`, `beach_day`, `casual_outing`, `going_out`, `car_selfie`, `home_unwind`, `wellness`, `lingerie`, `shower_wet`, `cafe_outing`, `studio_latex`, `nurse_white`, `nurse_pink`, `nurse_blue`, `nurse_outside`, `lifestyle_home`.

## Instructions for Claude

### Step 1: Parse args
- If first arg is a `https://aliveai.app/gallery/item/<id>` URL, extract the UUID
- Validate persona ∈ {arya, mia}, theme ∈ known theme_templates keys
- If args missing: list current proven_payloads coverage matrix (per persona, which themes locked vs empty) so Oz can decide

### Step 2: Run the locker
```bash
cd /Users/caneroz/projects/modelai-agency
python3 scripts/posting/lock_proven.py <prompt_id> <persona> <theme> --notes "<notes>" [--replace]
```

Script:
- Fetches `originalPrompt` from AliveAI (appearance, scene, background, faceModel, negativeDetails, aspectRatio)
- Checks if (persona, theme) row already exists → blocks unless `--replace` passed
- INSERT into `proven_payloads` with `enabled=true, used_count=0`
- On `--replace`, soft-disables old row (`enabled=false`, notes appended) — keeps history

### Step 3: Report result
- Show row_id, scene head, appearance head, source URL
- Show current per-persona locked theme count → highlight remaining gaps

### Step 4: Suggest next gap (proactive)
After successful lock, show 1-line: "Next biggest gap for {persona}: {theme} — handpick a great one when you can."

## Coverage tracking

To see the full matrix anytime, query:
```sql
SELECT persona_id, theme_key, used_count, source_prompt_id, to_char(approved_at,'MM-DD') as locked
FROM proven_payloads WHERE enabled=true ORDER BY persona_id, theme_key;
```

## When NOT to lock

- The image isn't actually good (hand bug, hair drift, wrong persona) — Oz should re-pick first
- The theme is one-off (Halloween costume, holiday) — those don't need a template
- You're not sure which `theme_key` it belongs to — ask Oz

## Cross-ref
- [[critical_pose_library_hair_lock]] — locked payloads STILL get pose swapped at gen time
- [[critical_qc_queue_default]] — locked payloads still go through qc_queue on each new gen
- [[project_persona_team_matrix]] — strategy doc for why we're doing this
