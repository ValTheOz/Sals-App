---
description: Resume session - load context from Memory MCP
---

# Resume Session

Load and display saved session contexts from Memory MCP.

## Instructions for Claude:

### Step 1: Read Memory MCP
Run `mcp__memory__read_graph` to get all saved data.

### Step 2: Find All Sessions
Look for all entities with `entityType: "claude_session"` (names start with `tmux_session_`)

### Step 3: Display Session List
Show a organized table of all saved sessions:

```
SAVED SESSIONS

| # | Session | Project | Last Active | Status |
|---|---------|---------|-------------|--------|
| 1 | cgpt | General | 2025-11-30 | Active |
| 2 | agentX | UGC-Agency | 2025-11-30 | Pending |
| 3 | master | n8n-workspace | 2025-11-29 | Active |
```

### Step 4: Auto-Detect Current Session
Try to identify which tmux session the user is currently in (from terminal title or ask).

### Step 5: Show Current Session Details
If current session is identified, show its full context:
- Project and workspace
- What was being worked on
- Current status and next steps
- Any blockers or pending items

### Step 6: If argument provided (e.g., `/res 2026-2`)
Search for a session matching that name and load its context directly.
Show the saved state and ask what to work on next.

### Notes
- If no session data found in Memory MCP, inform the user
- Always show the session name, project, and last activity
- Offer to save current session context if none exists
