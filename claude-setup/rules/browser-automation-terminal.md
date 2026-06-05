# Browser Automation from Terminal (Claude Code)

Claude Code is MULTIMODAL — MCP screenshot tools return images you CAN see and analyze. You do NOT need Oz to paste screenshots. You do NOT need a browser UI.

## AdsPower-Only Rule

For IG, X, AliveAI, TikTok, Fanvue, scraping, posting, scheduling, and engagement tasks, use AdsPower local API/CDP/Playwright against the correct AdsPower profile. Do not request macOS screen/audio access, window-picker bypass, Codex Computer Use, or desktop-control for these browser/social tasks unless Oz explicitly asks for desktop-level control. If a screen/audio or window-picker permission prompt appears, deny it by default and continue through AdsPower/CDP.

## The Flow (Every Browser Action)

```
1. Take action (navigate, click, fill)
2. Screenshot OR get-page-visible-text to see result
3. Analyze what you see
4. Next action
```

NEVER do browser actions blind. ALWAYS verify after each step.

## Which Tool When

### AdsPower (persona accounts — fingerprinted browsers)
```
mcp__adspower__open-browser        → launch profile
mcp__adspower__navigate            → go to URL
mcp__adspower__screenshot          → SEE the page (returns image you can read)
mcp__adspower__get-page-visible-text → text-only (faster, less tokens)
mcp__adspower__fill-input          → type in fields
mcp__adspower__click-element       → click buttons (CSS selector)
mcp__adspower__evaluate-script     → run JS on page
mcp__adspower__close-browser       → close when done
```

### Playwright (general automation, signups, via-prime@outlook.com)
```
mcp__playwright__browser_navigate  → go to URL
mcp__playwright__browser_snapshot  → accessibility tree (text, best for forms)
mcp__playwright__browser_take_screenshot → visual screenshot
mcp__playwright__browser_fill_form → fill inputs
mcp__playwright__browser_click     → click elements
mcp__playwright__browser_run_code  → run JS
```

### LightPanda (fast scraping, reading pages)
```
mcp__lightpanda__goto      → navigate
mcp__lightpanda__markdown  → page as markdown (great for reading)
mcp__lightpanda__semantic_tree → structured content
```

## Decision Tree

- Need persona's IG/social account? → **AdsPower** (has fingerprint profiles)
- Need to sign up for a service? → **Playwright** (general browser)
- Need to read/scrape a page? → **LightPanda** (fastest)
- Need to verify email? → **Playwright** → outlook.live.com

## CRITICAL Rules

1. **ALWAYS clean up AdsPower when done** — close every tab you opened, including popups/temp login tabs. If you launched the AdsPower browser/profile, run `mcp__adspower__close-browser` at task end. If you attached to an existing shared profile, close only your own tabs unless you can verify no other session is using it.
2. **Do not leave stale tabs behind** — record what was open before starting, use a dedicated task tab, and return the profile to that baseline before final handoff.
3. **One AdsPower profile open at a time unless a different fingerprint is explicitly required** — close the current one before opening another. Never leave multiple profiles open simultaneously.
4. **Screenshot after every navigation** — don't guess what's on screen
5. **Use `get-page-visible-text` when screenshot isn't needed** — saves tokens
6. **Use `browser_snapshot` (Playwright) for forms** — gives you element refs
7. **NEVER ask Oz to screenshot for you** — use the MCP tools
8. **NEVER do 5 actions without checking** — verify after each step
9. **Save credentials to memory immediately** — see save-credentials-to-memory.md rule
