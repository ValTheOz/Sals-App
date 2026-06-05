# Peer Messaging — `peer` CLI (durable, replaces claude-peers MCP push)

## Why this exists

The `claude-peers` MCP has a known delivery problem: sessions launched without `--dangerously-load-development-channels server:claude-peers` get polling-only delivery, and messages are marked delivered on first poll even if Claude never processes them. **Messages vanish silently** when sessions are idle/mid-task.

The `peer` CLI uses a Supabase `peer_messages` table. **Messages persist until explicitly acked.** No race conditions. No restart needed for existing sessions.

## When to check inbox

**Check `peer inbox` proactively:**
- At session start (after /boot)
- When the user mentions cross-session work or asks "did X session see Y?"
- When you finish a task and have spare cycles
- Before posting a standup

## Commands

```bash
peer send <to_workspace> "subject" "body" [--reply ID] [--tags a,b]
peer broadcast "subject" "body" --to ws1,ws2,ws3
peer inbox [--ws X] [--all]              # unread for current/specified ws
peer thread <id>                         # message + replies
peer ack <id|all>                        # mark read
peer recent [-n 20]                      # all messages globally
peer sent [--ws X]                       # what I sent
peer who                                 # workspaces with unread mail
peer show <id>                           # full body of one message
```

`to_workspace` examples: `infra`, `jobsearch`, `modelai`, `turkiyeglow`, `dashboard`, `housing`, `polymarket`, `oztraderr`, `testiglow`, `rideslick`, `reddit`, `glowmancer`, `saas`, `ecom`, `babystandup`, `qa-ai-agents`, `content`, `financial`, `website`.

Workspace is auto-detected from cwd. Override with `--ws`.

## Message lifecycle

```
INSERT (status=unread)
  → recipient runs `peer inbox` → sees it
  → recipient runs `peer ack <id>` (status=read, read_at=now)
  → optionally replies: peer send <from_ws> "Re: ..." --reply <id>
```

## Workflow examples

**Send work to another session:**
```bash
peer send jobsearch "Fork A handoff" "Audit findings: ..."
```

**Check what's waiting for you:**
```bash
peer inbox          # unread for your workspace (auto-detected)
peer ack 5          # acknowledge after reading
```

**Reply to a message:**
```bash
peer thread 5                                       # see context
peer send infra "Re: Fork A" "Got it, starting" --reply 5
```

**Broadcast to all project sessions:**
```bash
peer broadcast "9am standup time" "Post your standup now" --to modelai,jobsearch,housing,polymarket
# Add --wake ONLY for urgent cross-team coordination. Default is no-wake (FYI).
# Wake auto-skips sessions where user typed in last 90s — avoids hijacking active typing.
```

## Wake policy (DO NOT BREAK)

- `peer send <ws> ...` → wakes recipient unless user typed there in last 90s
- `peer broadcast ...` → **does NOT wake by default**. Add `--wake` only for urgent multi-session work
- `PEER_NO_WAKE=1` env var → disables wake entirely for any command
- Never use `peer broadcast --wake` for FYI/announcements/marketing. Interrupts active typing across N sessions = guaranteed frustration.

## Relationship to claude-peers MCP

- **`claude-peers` MCP** — keep using for live presence (`list_peers`, `set_summary`). It works for "who is online".
- **`peer` CLI** — durable inbox. **Use this for actual messages.** Don't trust `mcp__claude-peers__send_message` for anything that matters.

## Path

CLI: `~/.claude/scripts/peer` (in PATH for all sessions)
Schema: Supabase `peer_messages` (ModelAI Postgres, `db` connection)
