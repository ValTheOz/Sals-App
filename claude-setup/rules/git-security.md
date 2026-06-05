---
paths:
  - "**/*"
description: Git clone security protocol — auto-check before cloning any repo
---

# Git Clone Security Protocol

**MANDATORY: Before cloning ANY GitHub repo, perform security check.**

## Pre-Clone Checklist

| Check | Command | Red Flag |
|-------|---------|----------|
| **Stars** | `gh api repos/OWNER/REPO \| jq .stargazers_count` | < 50 stars |
| **Age** | Check `created_at` | < 30 days old |
| **Activity** | Check `pushed_at` | Abandoned > 6 months |
| **Owner** | Check if org or individual | Random user |

## Risk Classification

| Risk | Criteria | Action |
|------|----------|--------|
| Safe | >1000 stars, known org, active | Clone freely |
| Caution | 100-1000 stars, individual dev | Clone + scan |
| High Risk | <100 stars, new repo, unknown dev | **Ask Oz first** |

## Trusted Sources (Auto-Approve)

vercel, anthropics, openai, google, microsoft, meta, adrianhajdin, unclecode, vladkens, CanerTheOz/*

## Post-Clone Scan

```bash
grep -r "postinstall\|preinstall" package.json 2>/dev/null
grep -rE "webhook\.site|ngrok|pipedream|requestbin" . 2>/dev/null | grep -v node_modules
grep -rE "eval\(|exec\(|atob\(|Buffer\.from.*base64" . 2>/dev/null | grep -v node_modules | grep -v .venv
```

NEVER clone without check: random repos, Discord/Telegram links, "too good to be true" tools, crypto bots from unknown sources.
