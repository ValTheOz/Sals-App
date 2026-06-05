---
paths:
  - "**/*"
description: Plan before coding — brainstorm and confirm approach before writing code on non-trivial tasks
---

# Plan Before Writing Code

For non-trivial tasks (new features, refactors, multi-file changes):

1. **Explore** — read relevant code, understand the current state
2. **Plan** — outline what you'll change and why (3-5 bullet points max)
3. **Confirm** — show Oz the plan, get a thumbs up before writing code
4. **Execute** — write the code
5. **Verify** — run tests, screenshot, or check output to confirm it works

Skip planning for: quick fixes, one-line changes, config edits, Q&A questions.

## Self-Check Loop

After writing code, always try to verify your own work:
- Has tests? Run them.
- Has a dev server? Check the output.
- Has a CLI? Run it.
- Building UI? Screenshot it (Playwright/puppeteer).
- No verification possible? At minimum, check for syntax errors.

Iterate based on feedback — don't submit broken code and hope Oz catches it.
