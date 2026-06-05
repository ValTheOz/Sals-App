# Base44 Agent X — Second Opinion AI

## What it is
Agent X is Oz's personal AI agent on Base44 platform. Use it for brainstorming, second opinions, architecture advice, and quick research.

## How to use
```bash
# Quick question
bash ~/.claude/skills/base44/scripts/chat.sh "your question here"

# Or use the /base44 skill
/base44 "your question"
```

## When to use
- When stuck on an architecture decision
- When you want a different perspective on implementation approach
- For UI/UX brainstorming
- For quick research questions
- When the user asks you to "ask Agent X" or "get a second opinion"

## Cost
- ~0.2 credits per message (very cheap)
- Don't send sensitive API keys or credentials
- Agent X already knows about Oz's stack (Tauri, R3F, n8n, Supabase, tmux agents)

## API Details
- Agent ID: `69b6058efea3b549db7380c2`
- Conversation ID: `69b6058eca3719553a560213` (or create new with --new)
- Base URL: `https://app.base44.com/api/agents/69b6058efea3b549db7380c2`
- API key: stored in skill script
