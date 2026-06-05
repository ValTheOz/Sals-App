# MANDATORY: Save Credentials & Accounts to Memory

## The Rule

When you **create, sign up for, or receive** any of the following, you MUST immediately save it to your project's memory directory BEFORE continuing with other work:

- Email accounts (address + password)
- Social media accounts (handle + password + email used)
- API keys or tokens
- Service accounts or logins
- AdsPower browser profile IDs
- Any credential that a future session would need

## How

Write a memory file immediately:

```
memory/project_{service}_accounts.md
```

With frontmatter:
```markdown
---
name: {Service} Account
description: Login credentials for {what/who}
type: project
---
```

Then update `memory/MEMORY.md` index with a one-liner.

## Why

Hooks CANNOT save conversation content. Only YOU can. If you create an account and the session ends without saving, the credentials are GONE FOREVER — buried in a 50MB transcript that nobody will search.

This has already happened: Mia Hartt's Gmail was created (themiahartt@gmail.com / MiaHartt2026!!) and the next session had NO IDEA what the password was.

## Also Save

- Decisions made during the session that change project direction
- New workflow IDs created on n8n
- New webhook URLs configured
- Configuration changes to external services
