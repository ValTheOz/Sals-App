# Agent Browser — AI-Powered Browser Automation

Control a headless browser with AI-friendly deterministic refs.

## Tool Location
`~/agent-browser/` — Vercel Labs agent-browser (Playwright-based, daemon architecture)

## Quick Reference

```bash
# Navigate
agent-browser open <URL>
agent-browser back / forward / reload
agent-browser close

# AI Snapshot (get page structure + element refs)
agent-browser snapshot          # Full accessibility tree
agent-browser snapshot -i       # Interactive elements only
agent-browser snapshot -c       # Compact mode
agent-browser snapshot --json   # JSON output for parsing

# Interact (use @refs from snapshot)
agent-browser click @e2
agent-browser fill @e3 "text"
agent-browser hover @e1
agent-browser select @e3 "option"
agent-browser upload @e1 "file.txt"

# Semantic locators (alternative to refs)
agent-browser find text "Sign In" click
agent-browser find role button click --name "Submit"
agent-browser find label "Email" fill "test@test.com"

# Get info
agent-browser get text @e1
agent-browser get html @e1
agent-browser get url / get title

# Screenshot & PDF
agent-browser screenshot page.png
agent-browser screenshot page.png --full
agent-browser pdf document.pdf

# Wait
agent-browser wait @e1                    # element visible
agent-browser wait --text "Success"       # text appears
agent-browser wait --url "**/dashboard"   # URL pattern
agent-browser wait 5000                   # milliseconds

# Sessions (parallel isolation)
AGENT_BROWSER_SESSION=s1 agent-browser open site-a.com
AGENT_BROWSER_SESSION=s2 agent-browser open site-b.com
agent-browser session list

# Network
agent-browser network requests
agent-browser network route "*/api/*" --abort

# State
agent-browser state save auth.json
agent-browser state load auth.json
agent-browser cookies
agent-browser eval "document.title"
```

## Instructions for Claude

When the user provides a URL or asks to browse/scrape:

1. Run `agent-browser open <URL>` to navigate
2. Run `agent-browser snapshot -i` to get interactive elements with refs
3. Analyze the snapshot and identify target elements
4. Use `click @ref`, `fill @ref "text"`, etc. to interact
5. Use `agent-browser screenshot` to capture visual state if needed
6. Use `agent-browser get text @ref` to extract content

For multi-step tasks, chain commands sequentially. The daemon persists state between commands.

$ARGUMENTS — URL or task description to perform in the browser
