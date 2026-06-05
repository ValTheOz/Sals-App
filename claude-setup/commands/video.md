---
description: "Suki Rei video pipeline — generate TTS, create HeyGen Avatar IV video, send to Telegram"
---

# /video — Suki Rei Video Pipeline

Run the local Python video pipeline for a content piece.

## Usage

```
/video monk_002          — full pipeline (TTS → upload → HeyGen Avatar IV → Telegram)
/video monk_003 --tts    — TTS only (generate audio, no video)
/video monk_002 --heygen https://audio-url  — HeyGen only with existing audio
```

## Instructions

1. Parse the argument to get `content_id` (e.g. `monk_002`)
2. Run the pipeline from `scripts/pipeline/video_pipeline.py`
3. The pipeline:
   - Loads content from Supabase `content_pipeline` table
   - Generates TTS via ElevenLabs (voice_id from DB config)
   - Uploads audio to Supabase Storage (or uses existing URL)
   - Creates HeyGen video with **Avatar IV model** (expressive, super_resolution)
   - Polls until complete (~3-5 min)
   - Downloads video locally to `/tmp/suki_pipeline/`
   - Sends to Telegram with approval buttons

## Run Command

```bash
cd ~/n8n-workspace/projects/ModelAI-Agency/scripts
python3 -c "
from pipeline.video_pipeline import SukiReiPipeline
pipe = SukiReiPipeline()
pipe.run('CONTENT_ID')
"
```

Replace `CONTENT_ID` with the argument. If `--tts` flag, use `pipe.tts_only()`. If `--heygen` flag, use `pipe.heygen_only()`.

## Notes
- Audio bucket: `audio/monk/` on Supabase Storage
- HeyGen talking_photo_id: `bf7ac53e60244f61bb99865bd447ffac` (red kimono)
- Videos save to `/tmp/suki_pipeline/{content_id}_video.mp4`
- All config (API keys, voice_id, etc.) loaded from Supabase `config` table
