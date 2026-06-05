# Autonomous Browser Actions

Agents MUST handle browser tasks autonomously. Do NOT ask Oz to manually sign up for services, verify emails, or grab API keys.

## AdsPower-Only Exception

For persona/social workflows including IG, X, AliveAI, TikTok, Fanvue, scraping, posting, scheduling, and engagement, autonomous browser work must use AdsPower local API/CDP/Playwright against the correct AdsPower profile. Do not request macOS screen/audio access, window-picker bypass, Codex Computer Use, or desktop-control unless Oz explicitly asks for desktop-level control. If a screen/audio or window-picker permission prompt appears, deny it by default and continue through AdsPower/CDP.

## Automation Email

| Item | Value |
|------|-------|
| **Email** | `via-prime@outlook.com` |
| **Credentials** | `~/.claude/credentials/automation-email.json` |
| **TOTP (2FA)** | `python3 -c "import pyotp; print(pyotp.TOTP('bh6wcabrwvzuyrie').now())"` |
| **Access** | Playwright web scraping only (IMAP blocked by Microsoft) |

## Rules

1. **Agents DO browser actions autonomously** — signups, email verification, API key retrieval, form filling
2. **Use `mcp__playwright__*` tools** — navigate, fill forms, click buttons, read pages via snapshot
3. **Use `via-prime@outlook.com`** for any service signup that needs an email
4. **Read verification emails** by navigating to `https://outlook.live.com/mail/0/` via Playwright
5. **Generate TOTP codes** with pyotp when Microsoft asks for 2FA

## Outlook Login Flow (Playwright)

Microsoft forces passkey/WebAuthn by default. Override it:

```
1. browser_run_code → page.addInitScript() to override navigator.credentials (blocks passkey popup)
2. browser_run_code → page.context().clearCookies() for fresh session
3. browser_navigate → https://login.live.com/
4. browser_fill_form → email field with "via-prime@outlook.com", click Next
5. browser_fill_form → password field (from credentials file), click Next
6. "Stay signed in?" → click Yes
7. browser_navigate → https://outlook.live.com/mail/0/ to read inbox
```

## When to Ask Oz (Exceptions)

- **Bot-protected sites** (Indeed, Booking.com, Cloudflare challenges)
- **Payment/billing** requiring real credit card
- **Sites that ban automation** and could block Oz's IP
- **Anything involving Oz's personal accounts** (not the automation email)

Everything else — just do it.
