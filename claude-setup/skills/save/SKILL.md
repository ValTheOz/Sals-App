---
name: "save"
description: "Save session context to Memory MCP before leaving"
---

# Save Session Context

Save a smart summary of the current session to Memory MCP.

## Instructions for Claude:

Identify the current tmux session and create a summary that captures **everything important** — not limited, but **concise and useful**.

---

### 📋 Required Sections:

1. **📁 Project** — Which project this belongs to
2. **🔧 What we were working on** — The main focus of this session
3. **✅ What was accomplished** — As many bullet points as needed
4. **📍 Current status** — Where things stand right now
5. **⚠️ Challenges/Blockers** — Any issues, struggles, or things that didn't work
6. **➡️ Next steps** — What needs to happen next (immediate)
7. **📋 Planned/Upcoming** — Bigger picture items to work on
8. **💡 Notes & Advice** — Anything useful to remember (tips, gotchas, decisions made)

---

### 📝 Guidelines:

- **Be thorough** — If it was a long session, the summary can be longer
- **Keep useful data** — Include specific IDs, paths, configs, commands that might be needed
- **No fluff** — Skip the back-and-forth discussion, just the outcomes
- **Think future-you** — What would help understand context instantly?

---

### 💾 Save Format:

Update `tmux_session_[name]` entity with observations:

```
=== SESSION: [name] ===
Project: [project]
Last active: [YYYY-MM-DD HH:MM]

🔧 WORKING ON:
[Main focus of the session]

✅ ACCOMPLISHED:
- [Item 1]
- [Item 2]
- [As many as needed...]

📍 CURRENT STATUS:
[Where things stand now]

⚠️ CHALLENGES:
- [Issue 1]
- [Issue 2]
(or "None" if smooth sailing)

➡️ NEXT STEPS:
- [Immediate action 1]
- [Immediate action 2]

📋 PLANNED/UPCOMING:
- [Future task 1]
- [Future task 2]

💡 NOTES:
- [Important config: xyz]
- [Decision made: abc]
- [Tip: don't forget to...]
- [Useful command: ...]
```

---

### 🔑 Key Data to Preserve:

If any of these came up in the session, include them:
- Workflow IDs
- Webhook URLs
- File paths
- API keys location (not the keys!)
- Commands that worked
- Error messages that were solved
- Config values

---

**Now analyze this conversation and save a complete summary!**
