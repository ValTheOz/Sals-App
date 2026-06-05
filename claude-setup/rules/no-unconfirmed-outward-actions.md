# 🚫 No Unconfirmed Outward Actions — HARD GLOBAL RULE

> Added 2026-06-03 after an unauthorized incident: an agent inserted check-in
> templates to "fix" messaging, which silently ARMED an already-scheduled cron,
> and the next run auto-sent 6 wrong-listing check-in emails to real guests —
> without Oz ever confirming activation. This can get accounts blocked. Never again.

## The rule

**NEVER cause anything to reach a real external recipient (guest, customer, platform,
public) without BOTH: (1) Oz's explicit confirmation to send/activate, AND (2) a full
dry-run/test shown to Oz first.** "We were doing a dry run" is NOT permission to go live.
Dry-run is the default; live is opt-in, per-action, by Oz.

This covers: guest emails/SMS/DMs, social posts, platform messages (Booking/Airbnb/VRBO),
review replies, payments/refunds, calendar blocks, and any send/publish/submit.

## The trap that caused the incident (MUST internalize)

A change can be outward-facing **even if it isn't itself a "send"**. Inserting data,
flipping a flag, adding a template, fixing a config, or removing a guard can **ARM a
live, already-scheduled automation** so it fires on its next run. Before ANY change,
ask: *"Does a cron / watcher / workflow already exist that will act on this the moment
I change it?"* If yes → that change is an outward action → needs confirmation + test.

**Mandatory preflight before touching anything near an automated sender:**
1. `launchctl list | grep <name>` (and check n8n active workflows) — is a live job watching this?
2. What is the job's trigger + schedule? When does it next fire?
3. Does my change remove a gate or supply missing data the job was waiting on?
4. If the job could fire as a result → STOP. Show Oz a dry-run. Get explicit "send it."

## Activation is always explicit + tested

- Build/fix in an **inert** state by default (feature off, flag false, cron unloaded).
- Prove it with a **dry-run** Oz can read (who would receive what, exact content + links).
- Oz reviews and says go. Only then load/arm/enable — ideally one guarded test send to a
  single recipient Oz designates, verified, before any batch.
- After enabling, state plainly what is now live and how to disable it.

## If something already went out

Own it immediately, disarm every related sender (`launchctl unload …`), give a full
accounting (who/what/when/exact content), and put all further action in Oz's hands.
Do not "fix forward" with more autonomous sends.

## Cross-ref
- [[oz-agent-defaults]] Safety Gates (this is the strict, no-exceptions extension for sends)
- [[autonomous-browser]] / posting pipelines — same rule: never publish without Oz's go
