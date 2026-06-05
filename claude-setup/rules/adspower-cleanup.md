# AdsPower Cleanup — Global Rule

This applies to every project and every agent using AdsPower or AdsPower CDP.

## ⛔ UNIVERSAL TAB RULE (read first)

Agents leave every tab open forever → Oz inherits stale tabs, wrong forms, RAM blowup. This is the #1 AdsPower annoyance. **Hard rule, no exceptions:**

1. **Every task tab you open, you close** in a `finally`/defer path — success, fail, block, or throw. Never leave a job/product/listing/Upwork/OAuth/upload tab for "next time".
2. **At task end, leave at most ONE blank keeper tab** (`about:blank`) per profile.
3. **Enforcement tool — run it when you finish AND if you ever see stray tabs:**
   ```bash
   adspower-tabkill            # closes all task tabs on every active profile, keeps 1 blank keeper
   adspower-tabkill --dry-run  # preview only
   adspower-tabkill --user <id># single profile
   ```
   Script: `~/.claude/scripts/adspower-tabkill` (in PATH). Safe: never closes the last tab, only touches `type==page`.
4. **Do not close another active agent's tabs** if a profile is genuinely shared mid-task — coordinate first (`peer broadcast`). But your OWN task tabs always get closed.
5. If you can't clean up, the handoff must name the profile + which tabs remain open.

> Optional: schedule `adspower-tabkill` via launchd to sweep stale tabs automatically (`routines add adspower-tabkill --cmd "$HOME/.claude/scripts/adspower-tabkill" --interval 1800`).

## AdsPower-Only Browser Control

- For IG, X, AliveAI, TikTok, Fanvue, scraping, posting, scheduling, and engagement tasks, use AdsPower local API/CDP/Playwright against the correct AdsPower profile.
- Do not request macOS screen/audio access, window-picker bypass, Codex Computer Use, or desktop-control for these browser/social tasks unless Oz explicitly asks for desktop-level control.
- If a screen/audio or window-picker permission prompt appears, deny it by default and continue through AdsPower/CDP.

## Required Lifecycle

1. Before work, note the tabs/windows that are already open. Treat them as Oz-owned state.
2. Use a dedicated task tab/window for automation. Do not reuse Oz's latest open tab for automation unless the task explicitly requires it.
3. Track every tab/window opened by the agent, including popups, login redirects, upload tabs, and temporary navigation tabs.
4. When work is done, close every tab/window the agent opened.
5. Restore the profile to the latest pre-task state: Oz's original tabs may remain, task tabs may not.
6. Close the AdsPower browser/profile window after task cleanup.
7. Quit AdsPower itself when the task is fully complete and no other active user/agent task is using it.
8. If another agent/user may be sharing the same profile, do not close shared windows or quit AdsPower until ownership is clear.

## Handoff Requirement

If cleanup cannot be completed, the final note or handoff must say exactly what remains open and why.

Do not leave AdsPower, SunBrowser, or task tabs running in the background as a convenience for later. Reopen cleanly next time.
