# Universal Course Downloader

Download all videos, transcripts, and screenshots from ANY course platform.

## Usage
```
/course <url>
```

## Supported Platforms
Teachable, Skilljar, Thinkific, Kajabi, Udemy, Coursera, or any site with embedded video.

## Script
`~/n8n-workspace/_resources/scripts/course_downloader.py`

## Instructions for Claude:

When the user provides a course URL via `/course <URL>`:

### Step 1: Get Auth Cookie
Most courses need auth. Ask the user for their session cookie:

1. Log into the course in Chrome
2. Navigate to any lecture/lesson page
3. Open DevTools (Cmd+Shift+I) → Network tab
4. Filter by "Doc", refresh page
5. Click the first HTML request → Headers → find `cookie:` in Request Headers
6. Copy the full cookie value and paste it here

Alternatively: Right-click request → Copy → Copy as cURL → paste here (Claude will extract the cookie).

**If user pastes a cURL command:** Extract just the cookie value from `-b '...'` or `-H 'cookie: ...'` and save it to `/tmp/course_cookies.txt`.

### Step 2: Run the Downloader
```bash
python3 ~/n8n-workspace/_resources/scripts/course_downloader.py "<URL>" \
  --cookie "<COOKIE_STRING>" \
  --output ~/Downloads/Courses/<course-name>
```

The script will:
1. **Auto-detect platform** (Teachable, Skilljar, etc.)
2. **Discover all lectures** (scrapes course page for lesson links)
3. **Download all videos** (tries: Bunny CDN → Wistia → Vimeo → YouTube → yt-dlp fallback)
4. **Transcribe with Whisper** (timestamps + .srt)
5. **Extract screenshots** (every 30s)
6. **Create combined transcript**

### Step 3: Handle Discovery Failures
If auto-discovery fails (no lectures found):

1. Open the course in a browser
2. Navigate through sections and note all lesson URLs
3. Create a JSON file:
```json
[
  {"id": "1", "title": "Introduction", "url": "https://..."},
  {"id": "2", "title": "Getting Started", "url": "https://..."}
]
```
4. Re-run with `--lectures lectures.json`

### Step 4: Verify Results
```bash
ls -la ~/Downloads/Courses/<name>/Videos/
ls -la ~/Downloads/Courses/<name>/Transcripts/
ls -la ~/Downloads/Courses/<name>/Screenshots/
```

## CLI Options
```
--cookie/-c         Cookie string for auth
--cookie-file/-cf   File containing cookie string
--output/-o         Output directory (default: ~/Downloads/Courses/<name>)
--skip-transcribe   Skip Whisper transcription
--skip-screenshots  Skip frame extraction
--only-download     Only download videos, skip post-processing
--lectures          JSON file with pre-discovered lecture list
--frame-interval    Screenshot interval in seconds (default: 30)
```

## Output Structure
```
~/Downloads/Courses/{course_name}/
├── _lectures.json   # Discovered course structure
├── Videos/          # MP4 files per lecture
├── Transcripts/     # .txt + .srt per lecture + _FULL_COURSE_TRANSCRIPT.txt
└── Screenshots/     # Folder per lecture with frame_NNNN.jpg files
```

## Dependencies
- `ffmpeg` (brew install)
- `openai-whisper` (pip3 install openai-whisper)
- `yt-dlp` (brew install) — fallback for Vimeo/YouTube/unknown embeds
- `curl` (built-in)

## Known Platforms
| Platform | Video Host | Download Method |
|----------|-----------|----------------|
| **Teachable** | Bunny CDN (mediadelivery.net) | Direct MP4 URL |
| **Teachable** | Wistia | JSON API for MP4 |
| **Skilljar** | Varies (auto-detected) | Page scrape + extract |
| **Thinkific** | Varies | yt-dlp usually works |
| **Generic** | Any embed | yt-dlp fallback |

## Tips
- Session cookies expire after ~24h — get fresh ones if downloads fail
- Run with `--only-download` first to test auth, then full pipeline
- The script skips already-downloaded files — safe to re-run after interruptions
- For huge courses, run in background: `nohup python3 ... &`

ARGUMENTS: $ARGUMENTS
