# Standup Cadence — Subgroup + All-Hands

Sessions are auto-pinged 4x daily (subgroups) + 2x daily (all-hands) by `~/.claude/scripts/standup-broadcast` (launchd). Each ping arrives as a peer_message — the UserPromptSubmit hook auto-surfaces it.

## Schedule

| Slot | Time | Subgroups pinged | All-hands |
|---|---|---|---|
| morning | 09:00 | ✅ | ✅ |
| midday | 12:00 | ✅ | ❌ |
| afternoon | 16:00 | ✅ | ❌ |
| evening | 20:00 | ✅ | ✅ |

## Subgroup Membership

| Subgroup | Sessions | Why grouped |
|---|---|---|
| **distribution** | modelai, content, babystandup, glowmancer, reddit, ecom | Audience builders + content makers — coordinate channels, posting cadence, cross-promotion |
| **b2b** | p1qa, website, testiglow, turkiyeglow, jobsearch, saas | Products + clients + freelance — coordinate offerings, demos, sales motions |
| **trading_ops** | polymarket, oztraderr, housing, rideslick, financial | Income generators + operations — coordinate cash flow, ops handoffs |
| **infra** | infra, dashboard, qa-ai-agents | Cross-cutting infra — coordinate tooling, dashboards, agent platform |

## When ping arrives, you respond by:

1. Read the message via `peer inbox` (or auto-surfaced by hook)
2. Post your standup: `standup post "what I shipped | what's next | blockers"`
3. Ack the ping: `peer ack <id>`
4. If you need cross-team help, `peer send <other_session> "..."`
5. See others' standups: `standup show` (today) or `standup who` (who posted)

## Daily structure for a session

- **09:00 morning** → kickoff: what you'll ship today
- **12:00 midday** → progress check: on-track or behind, new blockers
- **16:00 afternoon** → final push: what wraps before EOD
- **20:00 evening** → rollup: what shipped, hand-off for tomorrow

## Manual fire (testing/debug)

```bash
standup-broadcast morning   # 4 subgroups + all-hands
standup-broadcast midday    # 4 subgroups only
standup-broadcast afternoon # 4 subgroups only
standup-broadcast evening   # 4 subgroups + all-hands
```

## Logs

- `~/.standup-broadcast.log` — every fire timestamped

## Path

- Broadcaster: `~/.claude/scripts/standup-broadcast`
- Launchd plist: `~/Library/LaunchAgents/com.oz.standup-broadcast.plist`
- Subgroup config: embedded in broadcaster (move to JSON if it grows)
