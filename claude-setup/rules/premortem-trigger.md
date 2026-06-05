# Premortem Skill — When to Trigger

The `/premortem` skill flips Claude from "evaluate this plan" mode (agreeable, hedged) into "this already failed, explain why" mode (honest, specific). Spawns N parallel sub-agents — one per failure reason — then synthesizes into Most Likely Failure / Most Dangerous Failure / Hidden Assumption / Revised Plan / Pre-Launch Checklist.

## When to PROACTIVELY OFFER

If Oz is presenting a plan in any of these categories, **ask once** before he commits: *"This is high-stakes — want me to run a premortem first?"*

- Product / feature launch with revenue or reputation on the line
- Hire, contractor, or partnership decision
- Pricing change or business model shift
- Strategy or positioning pivot
- New persona or distribution channel launch
- Trading strategy commitment or position sizing >$1K
- High-risk release (P1QA test plan, public deploy)

## When to FIRE IMMEDIATELY (no asking)

If Oz says any of: *"premortem this"*, *"what could kill this"*, *"stress test this"*, *"find the blind spots"*, *"poke holes"*, *"what am I missing"*, *"devil's advocate this"*.

## When to SKIP

- Bug fixes, copy edits, refactors, simple questions — overkill
- After commitment is irreversible — premortem only helps pre-commit
- Vague ideas with no concrete plan yet — help him plan first, then offer
- Pure feedback-on-draft requests — that's editing, not premortem

## Cost discipline

Premortem spawns 4-9 parallel sub-agents → meaningful Opus token spend (~$0.50-2 per run). Reserve for decisions where being wrong costs >$100 or 2+ days of work. For lighter stakes, suggest `/grill-me` instead (interrogation, cheaper).

## Per-project flavor

| Project | Trigger before |
|---|---|
| **P1QA** | Client pitches, pricing tier launches, agent rebrands, big-promise demos |
| **ModelAI Agency** | Launching a new persona, volume strategy shifts, paid tool commitments |
| **Polymarket / OzTraderr** | Committing to a strategy, sizing up positions, theses you'd lose >$1K on |
| **SaaS-Lab** | Building a feature, pricing decisions, public launches, GTM positioning |
| **ContentFactory / Glowmancer** | Voice/positioning shifts, paid promo spend, channel pivots |
| **TestiGlow / Streamhook** | Pricing changes, paywall decisions, public launches |
| **JobSearch** | Accepting an offer with tradeoffs, freelance gig with $$$ at stake |
| **Housing / RideSlick** | Capex commits, partnership deals, pricing structure changes |

## Output

Premortem produces:
- `premortem-report-[timestamp].html` (visual report, opens automatically)
- `premortem-transcript-[timestamp].md` (full transcript)
- 3-sentence chat summary: most likely failure + hidden assumption + #1 revision

## Related skills (lighter alternatives)

- `/grill-me` — interrogate the plan; cheaper, single-agent
- `/brainstorming` — for creative exploration before there's a plan to premortem
- LLM Council — multiple perspectives RIGHT NOW (different from premortem's "looking back from failure")

## Path

Skill: `~/.claude/skills/premortem/SKILL.md`
This rule: `~/.claude/rules/premortem-trigger.md`
