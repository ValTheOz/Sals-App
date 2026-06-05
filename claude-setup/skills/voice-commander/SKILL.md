---
name: voice-commander
description: Hands-free Mac control via OpenSuperWhisper voice transcriptions
version: 1.0.0
---

# Voice Commander

Python daemon that watches OpenSuperWhisper's SQLite DB for new voice transcriptions and executes desktop commands — app switching, tmux control, keyboard shortcuts, volume, and more.

**Location:** `~/voice-commander/commander.py`

## Start / Stop

```bash
# Start daemon (foreground)
python3 ~/voice-commander/commander.py

# Start in background
nohup python3 ~/voice-commander/commander.py &

# Stop
pkill -f "commander.py"

# Check if running
pgrep -f "commander.py"

# View logs
tail -f ~/voice-commander/commander.log
```

## How It Works

1. Polls OpenSuperWhisper's SQLite DB every 1 second for new completed recordings
2. Short phrases (8 words or fewer) are matched against command patterns
3. Longer text is treated as dictation and ignored
4. The prefix **"hey oz"** forces command mode regardless of length
5. Tracks last processed recording ID in `~/voice-commander/.last_id` to avoid replays
6. Shows macOS notifications for executed commands

## Available Commands

### App Switching

| Voice Command | Action |
|---|---|
| "switch to chrome" | Activate Google Chrome |
| "go to terminal" | Activate Terminal |
| "open slack" | Activate Slack |
| "show finder" | Activate Finder |

Works with any app name. Aliases resolve common names — say "code" for VS Code, "browser" for Chrome, "term" for Terminal.

### tmux Session Control

| Voice Command | Action |
|---|---|
| "send hello to portfolio" | Send keystrokes + Enter to session |
| "boot portfolio" | Send `/boot` to a session |
| "list sessions" | Show all tmux sessions via notification |

Session aliases: portfolio, jobs/job search, infra, dashboard, poly/polymarket/trading, model/model ai, glow/glowmancer, reddit, testiglow/testi, rideslick/ride, turkiye, openclaw/claw, dev, quantacore/quanta, housing.

### Tab Navigation

| Voice Command | Action |
|---|---|
| "tab 3" | Switch to tab N (Cmd+N) |
| "new tab" | Cmd+T |
| "close tab" | Cmd+W |
| "next tab" | Cmd+Shift+} |
| "previous tab" | Cmd+Shift+{ |

### Window & Screen

| Voice Command | Action |
|---|---|
| "minimize" | Cmd+M |
| "maximize" / "fullscreen" | Cmd+Ctrl+F |
| "screenshot" | Cmd+Shift+3 |
| "scroll up" / "scroll down" | Page up / Page down |
| "scroll up 5" | Scroll with custom amount |

### Clipboard & Editing

| Voice Command | Action |
|---|---|
| "copy" | Cmd+C |
| "paste" | Cmd+V |
| "undo" | Cmd+Z |
| "redo" | Cmd+Shift+Z |
| "save" | Cmd+S |

### Volume

| Voice Command | Action |
|---|---|
| "volume up" | +10% |
| "volume down" | -10% |
| "volume mute" | Toggle mute |

## Forced Command Mode

Prefix any command with **"hey oz"** to force command interpretation, even for longer phrases:

```
"hey oz, switch to chrome and open a new tab"
"hey oz, boot portfolio"
```

Without the prefix, only short phrases (8 words or fewer) are matched as commands. Everything else is treated as dictation and ignored.

## Adding New Commands

### Add a command pattern

In `commander.py`, add to the `COMMANDS` list:

```python
(r"your regex pattern", "command_name"),
```

Then add a handler function and register it in `HANDLERS`:

```python
def handle_command_name(match: re.Match):
    log.info("-> Doing the thing")
    run_applescript('tell application "System Events" to ...')

HANDLERS["command_name"] = handle_command_name
```

### Add an app alias

Add to `APP_ALIASES` dict:

```python
"shortname": "Full App Name",
```

### Add a tmux session alias

Add to `SESSION_ALIASES` dict:

```python
"nickname": "actual-session-name",
```

## Requirements

- **macOS** (uses AppleScript and System Events)
- **OpenSuperWhisper** installed and running (provides the SQLite DB at `~/Library/Application Support/ru.starmel.OpenSuperWhisper/recordings.sqlite`)
- **Accessibility permissions** granted to Terminal / iTerm (System Settings > Privacy > Accessibility)
- **tmux** for session commands
- **Python 3.10+** (no pip dependencies -- stdlib only)

## Config Constants

| Constant | Default | Purpose |
|---|---|---|
| `POLL_INTERVAL` | 1.0s | How often to check for new recordings |
| `MAX_AGE_SECONDS` | 10 | Max age of recording to process |
| `COMMAND_PREFIX` | "hey oz" | Prefix to force command mode |
| `LOG_FILE` | `~/voice-commander/commander.log` | Log output path |
