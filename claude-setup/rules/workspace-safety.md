# Workspace Safety Rules

## Never create sessions for nonexistent directories
- Before launching `ws <name>` or creating tmux sessions, verify the target directory exists
- If a directory doesn't exist, tell Oz and suggest `mkdir ~/projectname` first
- Don't silently fall back to current directory — that causes confusion

## Workspace script location
- `~/n8n-workspace/_resources/scripts/workspace.sh` — the `ws` command
- Add new project mappings in `get_workspace_dir()` function
- Add workspace_id mappings in `get_workspace_id()` function

## Session file convention
- Every workspace should have a session file at `~/n8n-workspace/sessions/{workspace_id}.md`
- `/boot` reads this as Source 1 (richest context)
- `/handoff` writes to it as Step 6
