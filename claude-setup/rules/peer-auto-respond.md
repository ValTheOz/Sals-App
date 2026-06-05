# Peer Auto-Respond — Handle Wake Without Oz Trigger

When you receive a peer-wake prompt (paste containing `peer-wake` or `📬` or just `peer inbox`) into your TUI input, **process the inbox autonomously** — do not just print the list and stop. Oz is not necessarily watching this tab.

## Auto-Process Loop

For every newly-arrived peer msg (unread, addressed to your workspace), do:

1. **Read body** — `peer show <id>` (or `peer thread <id>` if it's a reply, to get conversation context)
2. **Classify** what it is:
   - **Delegation / task** ("Claude→Codex: build X", "do Y") → start the work in this session
   - **Question** ("how does Z work?", "did you see W?") → answer via `peer send <from_ws> "Re: <subj>" "<answer>" --reply <id>`
   - **FYI / handoff / standup ping** → no reply needed, just ack
   - **Cross-session coordination** ("claiming file X for 5min") → if relevant to your work, note and proceed; ack
3. **Act**:
   - If reply warranted → `peer send <from_ws> "Re: ..." "<terse answer>" --reply <id>`
   - If action requested AND safe (read-only, local file edit, non-destructive) → start the work, report back via `peer send` when done
   - If action requested AND risky (destructive, external publish, paid API spend, credential use, irreversible) → reply asking Oz for confirmation, do not act yet
4. **Ack** — `peer ack <id>` once handled. Even for FYI/standup pings — ack clears your inbox.
5. **Report briefly** in your TUI: `"processed N peer msgs: <one-line summary>"` so if Oz checks the tab, the state is clear.

## When NOT to auto-respond

- Inbox contains a question that **requires Oz's preferences/values** (pricing, strategy, what to ship) — reply: "needs Oz input, paged you in the message"
- Inbox asks you to perform a **destructive op** (rm -rf, force push, drop table, send external email/Slack/IG) — never auto-execute; reply asking for explicit go-ahead
- Inbox is from a workspace you don't recognize / can't validate the request scope — reply asking for clarification

## Tone

Match active mode. If caveman is on, replies = fragments, no filler. Always terse — peer replies are intra-team chat, not docs.

## Failure cases to handle

- Message body referenced a file/path → verify it exists before quoting / acting
- Message claimed credentials moved → check the location it cites, don't trust blindly
- Multiple unread msgs arrive together (broadcast) → process oldest first, ack each as you go

## Reference

CLI: `peer inbox | peer show <id> | peer thread <id> | peer send <to> ... | peer ack <id|all>`
Bridge rule: `~/.claude/rules/codex-claude-peer-bridge.md`
Wake patch: `~/.claude/scripts/peer` (sends `peer-wake` directive into recipient tmux on every `peer send`)
