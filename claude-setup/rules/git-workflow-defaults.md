---
paths:
  - "**/*"
description: Default git workflow — commit, push, PR in one flow when Oz says ship it
---

# Git Workflow Defaults

When Oz says "commit", "push", "ship it", or "make a PR":

1. **Commit** — look at git log for commit style, write a matching message
2. **Push** — create branch if needed, push with -u
3. **PR** — use `gh pr create` with summary + test plan

Don't ask "should I commit?" after every change. Wait for Oz to say when.

When Oz says "commit push PR" or similar — do all three in one flow, don't ask between each step.
