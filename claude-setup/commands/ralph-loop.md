# Ralph Loop — AI Agent Loop Orchestrator

Run Ralph TUI to autonomously execute task lists through Claude Code.

## Usage
```
/ralph-loop [task description or PRD path]
```

## How It Works
Ralph TUI runs Claude Code in a loop, iterating through tasks until a completion condition is met. It tracks progress via "beads" (iteration logs) and can resume interrupted sessions.

## Quick Start

### Option 1: Run with a PRD file
```bash
$HOME/.bun/bin/bun $HOME/ralph-tui/dist/cli.js run --prd ./prd.json
```

### Option 2: Create a PRD first
```bash
$HOME/.bun/bin/bun $HOME/ralph-tui/dist/cli.js create-prd
```

### Option 3: Resume interrupted session
```bash
$HOME/.bun/bin/bun $HOME/ralph-tui/dist/cli.js resume
```

## Key Commands
| Command | What It Does |
|---------|-------------|
| `create-prd` | Interactive PRD creation (use `--chat` for AI mode) |
| `run --prd ./prd.json` | Execute tasks from a PRD |
| `run --iterations 5` | Limit to 5 iterations |
| `resume` | Resume interrupted session |
| `status` | Check current session status |
| `logs` | View iteration logs |
| `doctor` | Diagnose configuration |

## PRD Format (JSON)
```json
{
  "project": "My Project",
  "tasks": [
    {"id": "T-001", "title": "Build the thing", "description": "Details..."},
    {"id": "T-002", "title": "Test the thing", "description": "Details..."}
  ]
}
```

## Tips
- Use `--headless` for non-interactive (CI/script) mode
- Use `--model opus` to force Opus model
- Ralph TUI repo: `~/ralph-tui/`
- Skills: `ralph-tui skills list` to see available skills
