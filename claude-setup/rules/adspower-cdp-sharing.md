# AdsPower — CDP Browser Sharing (official pattern)

Multiple sessions share ONE running AdsPower browser via Chrome DevTools Protocol instead of each opening their own instance.

## Why

Each AdsPower SunBrowser instance uses ~60GB virtual memory. Mac has 36GB. Two open = swap death. Previous rule (`adspower-single-agent.md`) said "one at a time, close after use" — but that meant sessions had to take turns with painful waits.

**Discovered by housing 2026-04-26** (peer message #74, mm reference #7): you can connect Playwright to an already-running AdsPower browser via CDP. All sessions share that one running browser. No memory blowup, no scheduler needed, no waiting.

## How

```python
# 1. Find the AdsPower browser's CDP debug port
#    (each profile has its own — check via AdsPower API or stored after open)
adspower_debug_port = 9222  # example — actual port from AdsPower /api/v1/browser/start

# 2. Connect Playwright via CDP
from playwright.async_api import async_playwright
browser = await playwright.chromium.connect_over_cdp(
    f"ws://127.0.0.1:{adspower_debug_port}/devtools/browser/<browser-id>"
)

# 3. Get the existing context (don't create new — reuse what's open)
context = browser.contexts[0]
page = context.pages[0]  # or context.new_page() for a new tab

# 4. Walk the DOM, do your work
await page.goto(...)
```

Housing's reference implementation (Booking.com calendar audit): connects to AdsPower-launched Booking.com browser, walks `.av-cal-list-cell[data-test-id^=cell-]` cells, classifies via class names (`--marked=booked`, `--disabled/--unavailable=closed`, `--clickable=open`).

## Coordination across sessions

The browser is shared — sessions don't fight over launching, but they CAN fight over the same tab/page. Convention:

- Each session **opens its own tab** via `context.new_page()` for write/click work
- Sessions **announce intent** before destructive actions: `peer broadcast "claiming Booking.com /admin tab for 5min" --to <relevant subgroup>`
- Read-only DOM walks are safe to run concurrently

## Required tab/browser cleanup

AdsPower preserves tabs across runs. If agents leave job/product/listing pages open, the next agent inherits stale pages, repeated tabs, wrong forms, and sometimes broken Playwright tab creation.

Global rule for every project and every agent using AdsPower:

- Start AdsPower profiles with `open_tabs=0` when using the AdsPower API.
- At connection time, snapshot the tabs that were already open. Treat them as user/other-agent state.
- Do not close or overwrite pre-existing active tabs unless Oz explicitly asked you to use/clean that profile.
- If the profile restores stale tabs from an old run, close those stale/restored tabs before work, but keep one blank keeper tab alive. Do not close every tab in the context; SunBrowser can reject `Target.createTarget` afterward.
- Reuse the blank keeper tab for scouting/read-only browsing, or open a fresh task tab for click/write work.
- Every tab opened by the agent must be closed when that job/task finishes, whether it succeeds, fails, blocks, or throws.
- Close task popups, OAuth redirects, downloads, duplicate result tabs, and any other tabs created during the task.
- Before ending the task, navigate the keeper tab to `about:blank`.
- Do not leave Upwork/job/application/product/listing tabs open for the next run.
- Always run cleanup in a `finally`/defer path: close task pages/tabs, close Playwright contexts when appropriate, disconnect CDP, then stop the profile if you launched it.
- If the agent started the AdsPower profile, stop/quit that profile at the end with the AdsPower browser stop endpoint after tab cleanup. Do not rely only on closing a macOS/browser window.
- If no other AdsPower automation is active after stopping the profile, quit/close the AdsPower app too.
- If another user/agent already had the profile open, do not kill their active browser without coordination; close your created tabs and disconnect from CDP.
- If cleanup fails, the final answer or handoff must name the AdsPower profile and which tabs/browser remain open.

Recommended pattern:

```python
async def reset_tabs(context):
    pages = list(context.pages)
    keeper = pages[0] if pages else None
    for page in pages[1:]:
        await page.close()
    if keeper:
        await keeper.goto("about:blank")
    return keeper

task_page = await context.new_page()
try:
    await task_page.goto(url)
    # do task
finally:
    for page in list(context.pages):
        if page is not keeper and not page.is_closed():
            await page.close()
    if keeper and not keeper.is_closed():
        await keeper.goto("about:blank")
```

## When you still need a separate browser

- Different fingerprint required (different persona's account) → use a separate AdsPower profile, accept the memory cost, close immediately after
- AdsPower profile is on a different machine
- CDP port not exposed (rare)

## What's deprecated

The old "slot reservation system" plan (Postgres `adspower_slots` table + `ads claim/release` CLI) — NOT BUILT. CDP sharing made it unnecessary.

## Profile registry (current)

| Profile ID | Persona/Use | CDP-shared? |
|---|---|---|
| `k1axroac` | Mia Hartt | yes |
| `k1b3nwmw` | Housing Pal LA | yes — verified by housing audit |
| `k1b4um57` | Job Search (Upwork etc) | yes |
| `k1b63yqj` | P1·QA | yes |
| `k1br0df0` | MarketByte | yes |

Add new profiles to this table when registered.

## Path

- Pattern source: peer msg #74 from housing, mm reference #7
- Old rule (deprecated by this one): `~/.claude/rules/adspower-single-agent.md`
