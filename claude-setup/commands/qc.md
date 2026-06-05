# /qc — Interactive QC for ModelAI gens (replaces API-based image_qc)

Process pending `qc_queue` rows for the ModelAI project. Per 2026-05-21 architecture:
Claude Code session is the always-on QC executor — no ANTHROPIC_API_KEY needed.

## Arguments

- `/qc` → list all pending rows (no decisions made)
- `/qc next` → review the OLDEST pending row, prompt for approve/reject
- `/qc all` → walk through every pending row one by one (interactive loop)
- `/qc approve <queue_id> [notes]` → mark approved
- `/qc reject <queue_id> <reason>` → mark rejected
- `/qc history [N]` → show last N decisions

## Instructions for Claude

### Step 1: Verify project
Check cwd is `/Users/caneroz/projects/modelai-agency`. If not, abort with hint.

### Step 2: Default (no args) → list pending
```sql
SELECT id::text, image_id, persona_id, source_script, scene,
       to_char(created_at, 'MM-DD HH24:MI') AS at, image_path
FROM qc_queue WHERE status='pending' ORDER BY created_at LIMIT 20;
```
Show table: id | persona | image_id | scene_head | age | filename.

### Step 3: `/qc next` or `/qc all` → review loop
For each pending row:
1. `Read` the image_path (multimodal — you can see it)
2. Show: persona, scene text, source_script, image_id
3. Visual QC checklist:
   - **Hair color**: matches persona spec? (Arya=silver-grey, Mia=platinum blonde) — drift = reject
   - **Hands**: 5 fingers each, no fusion/deform — hard fail if obvious bug
   - **Face**: symmetric, no melt, no mutation
   - **Pose anatomy**: physically plausible, no extra limbs
   - **Clothing**: complete, no tie-as-necktie, no impossible geometry
   - **Composition**: subject framed correctly, no random camera/phone objects
4. Decide: approve / reject. State reason briefly.
5. Apply via DB:
   ```bash
   db "UPDATE qc_queue SET status='approved', decided_by='claude-code', decided_at=NOW(), decision_notes='<short reason>' WHERE id='<queue_id>'"
   ```
   For rejected:
   ```bash
   db "UPDATE qc_queue SET status='rejected', decided_by='claude-code', decided_at=NOW(), decision_notes='<reject reason>' WHERE id='<queue_id>'"
   db "UPDATE generated_images SET approved=false, qc_passed=false, qc_verdict='qc_queue.rejected: <reason>' WHERE image_id='<image_id>'"
   ```
   For approved, also flip generated_images:
   ```bash
   db "UPDATE generated_images SET approved=true, qc_passed=true, qc_verdict='qc_queue.approved by claude-code' WHERE image_id='<image_id>'"
   ```
6. Continue to next pending row (if /qc all) or stop (if /qc next).

### Step 4: `/qc approve <id> [notes]` or `/qc reject <id> <reason>`
Directly apply the decision without interactive review. Useful when you already saw the image in conversation.

### Step 5: `/qc history [N]`
```sql
SELECT id::text, image_id, persona_id, status, decided_by, decision_notes,
       to_char(decided_at, 'MM-DD HH24:MI') AS at
FROM qc_queue WHERE status IN ('approved','rejected')
ORDER BY decided_at DESC LIMIT {N:-10};
```

## Decision rubric (be honest, not lenient)

- Hard reject (always): obvious extra/missing fingers, hand melt, face mutation, wrong persona hair color, literal "camera" object, literal "necktie" clothing, watermarks, visible text on body.
- Soft reject (block unless Oz explicitly overrides): nipple visible through sheer fabric and target is IG, kneeling pose (per existing rule), cartoon over-stocky body, plain-white empty background on i2v source.
- Approve: minor cosmetic drift (slight skin warmth, tiny stray hair) — these are normal AI variance, not bugs.

## When NOT to use /qc

- Image not yet generated → use `/gen` first
- You want to bypass QC and post anyway → `MODELAI_QC_MODE=api` env (legacy) or just UPDATE qc_queue manually
- Posting handpicked AliveAI gallery items → no qc_queue row exists; prepublish_check auto-approves with "implicit handpick"

## Architecture context

- `qc_queue` table created 2026-05-21 (id, image_id, persona_id, image_path, scene, prompt_context, source_script, source_ctx, status, decision_notes, decided_by, decided_at, created_at)
- `gen_planned.py` post-gen → enqueues via `image_qc.enqueue_qc()` instead of API call
- `prepublish_check.py` pre-post → reads qc_queue.status (MODELAI_QC_MODE=queue default)
- `image_qc.py` has both `run_qc()` (legacy API) and `enqueue_qc()` (new queue). Default mode = queue.

Memory ref: [[critical_qc_queue_default]] in `.claude/memory/` for full rationale.
