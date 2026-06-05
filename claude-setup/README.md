# Claude Setup — install on Valerie's computer

Gives your Claude Code the same rules, skills, and slash-commands Oz uses.

## Install
```bash
# from this repo root:
cp -r claude-setup/rules/*    ~/.claude/rules/
cp -r claude-setup/skills/*   ~/.claude/skills/
cp -r claude-setup/commands/* ~/.claude/commands/
cp claude-setup/workspace.sh  ~/   # the `ws` workspace launcher (optional)
```

## What's included
- **rules/** — agent behavior rules (handoff, memory, voice-typing for OpenSuperWhisper, peer messaging, defaults…)
- **skills/** — generic productivity skills (handoff, res, save, summarize, perplexity, pdf/xlsx/docx, voice-commander = Oz voice router, gemini, whisper, brainstorming…)
- **commands/** — slash-commands (/boot /wrap /handoff /organize /clean-downloads /task …)
- **workspace.sh** — the `ws` workspace launcher

## Voice (OpenSuperWhisper + Oz voice router)
- Install OpenSuperWhisper (offline dictation). See `rules/voice-typing.md`.
- The `voice-commander` skill = hands-free Mac control via voice transcriptions.

## Credentials
Not in git. Get the QuickBooks / Square / DB logins from Oz directly (see CREDENTIALS.local.md if shared).
