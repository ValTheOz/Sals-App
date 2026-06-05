---
paths:
  - "**/*"
description: Check available skills before starting any task
---

# Skills-First Rule

Before starting any task, scan the available skills list for a matching skill. Skills contain domain expertise and workflows that save time and produce better results.

## Key Skills by Category

### Oz's Core Workflow
- `/boot` — Load full context at session start
- `/handoff` — Save everything for next session
- `/save` — Save to Memory MCP
- `/res` — Resume from previous session
- `/task` — Task manager (show, claim, done, block, add)
- `/oz-code` — Structured coding workflow (plan → execute → verify)

### Job Search & Outreach
- `/apply` — Generate tailored resume + cheat sheet for a job posting
- `/blast` — Scan & auto-apply to QA/AI jobs
- `/outreach` — SMB website QA + cold email pipeline
- `/openclaw` — Autonomous website sales machine
- `/freelance-proposal-engine` — Tailored freelance proposals
- `/lead-generation` — Find high-intent business leads
- `/yc-cold-outreach` — YC-style cold emails

### Content & Social
- `/glowmancer` — Quick post from Oz to X
- `/x-algorithm` — X viral strategy rules
- `/x-post-automation` — Identify trends + draft posts
- `/reddit` — Reddit pipeline command center
- `/upload-post` — Post to social media platforms
- `/copywriting` — Persuasive copy for any medium
- `/seo-content-engine` — SEO content pipeline

### Development
- `/systematic-debugging` — Structured bug hunting
- `/e2e-testing-patterns` — Reliable E2E test suites
- `/qaai` — Run QA suite
- `/pair-programming` — AI-assisted pair programming
- `/stripe-api` — Stripe integration
- `/vercel` — Deploy to Vercel
- `/docker-essentials` — Docker commands

### n8n & Automation
- `/n8n-build` — Build n8n workflows
- `/n8n-status` — Check workflow status
- `/n8n-audit` — Audit workflows
- `/pipeline` — Trigger project pipelines
- `/organize` — n8n folder organizer

### Research & Analysis
- `/perplexity` — AI-powered web search
- `/brainstorming` — Required before creative work
- `/deep-thinking` — Complex reasoning
- `/competitive-intel` — Brand/product comparison
- `/brand-snapshot` — Deep brand intelligence

### Documents & Media
- `/pdf` — PDF manipulation
- `/xlsx` — Spreadsheet operations
- `/docx` — Document creation
- `/pptx` — Presentations
- `/invoice-generator` — Professional invoices
- `/booksum` — Summarize books/articles

### Browser & Scraping
- `/browse` — AI browser automation
- `/browser-automation` — Playwright automation
- `/x-likes` — Sync X likes to Sheets
- `/x-feed` — Scrape X timeline

## MANDATORY: Auto-Trigger Rules

**Before starting ANY task, mentally match it against this keyword→skill table. If a match exists, invoke the skill BEFORE writing any code or doing manual work.**

### Keyword → Skill Auto-Triggers

| If the task involves... | Auto-invoke |
|------------------------|-------------|
| Writing, refactoring, or reviewing code (any language) | `/karpathy-guidelines` |
| Job application, resume, cover letter | `/apply` or `/blast` |
| Freelance proposal, bid, pitch | `/freelance-proposal-engine` |
| Post to X/Twitter | `/glowmancer` |
| Upload to social media | `/upload-post` |
| Bug, error, failing test | `/systematic-debugging` |
| Build n8n workflow | `/n8n-build` |
| Check n8n status/errors | `/n8n-status` or `/check-errors` |
| Deploy to Vercel | `/vercel` |
| Competitive analysis, compare brands | `/competitive-intel` |
| Content ideas, brainstorm | `/brainstorming` (REQUIRED before creative work) |
| Web research, find info | `/perplexity` |
| PDF create/edit/merge | `/pdf` |
| Spreadsheet operations | `/xlsx` |
| Taxes, finances, accounting | `/accountant` |
| Write persuasive copy | `/copywriting` |
| SEO content | `/seo-content-engine` |
| Docker commands | `/docker-essentials` |
| Stripe integration | `/stripe-api` |
| E2E tests | `/e2e-testing-patterns` |
| Reddit pipeline | `/reddit` |
| YouTube content | `/youtube-factory` |
| Telegram bot | `/telegram-bot` |
| Lead generation, find businesses | `/lead-generation` |
| Cold outreach emails | `/outreach` |
| Complex reasoning needed | `/deep-thinking` |
| Session ending | `/handoff` |
| Session starting | `/boot` |

### How to Check (3-second rule)

1. Read the user's request
2. Scan the trigger table above — does any keyword match?
3. If YES → invoke the skill FIRST, then continue
4. If NO but task seems specialized → `ls ~/.claude/skills/ | grep <keyword>` to check
5. If still NO → proceed normally

### NEVER Do This

- Don't write a web scraper from scratch when `/browse` exists
- Don't manually build a PDF when `/pdf` exists
- Don't write deployment scripts when `/vercel` or `/docker-essentials` exists
- Don't manually compose X posts when `/glowmancer` exists
- Don't write n8n JSON by hand when `/n8n-build` exists
- Don't research manually when `/perplexity` exists

## Rule

**Skills are pre-built expertise. Using them is FASTER and BETTER than doing it manually. If a skill matches the task, invoke it — don't ask Oz, just use it.**
