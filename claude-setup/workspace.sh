#!/bin/zsh
#
# ws — Workspace Launcher (Streamlined Feb 2026)
# Creates tmux session, launches claude-code, auto-queries tasks
#
# Usage:
#   ws <name>         Create/attach session, run claude, load tasks
#   ws                List available sessions
#   ws -l             List running tmux sessions
#   ws -k <name>      Kill a tmux session
#   ws -r <name>      Restart session (kill + recreate)
#
# In Cursor/VS Code: opens folder in editor + launches claude directly (no tmux)
#

# Claude command
CLAUDE_CMD="env -u CLAUDECODE -u CLAUDE_CODE_ENTRYPOINT CLAUBBIT=1 GIT_TERMINAL_PROMPT=0 GIT_SSH_COMMAND='ssh -o BatchMode=yes' $HOME/.local/bin/claude --dangerously-skip-permissions --model opus"

# Detect if running inside Cursor/VS Code
# BUT: if tmux is running inside Cursor, use tmux mode (not Cursor mode)
IN_CURSOR=false
if [[ "$TERM_PROGRAM" == "vscode" ]] || [[ -n "$VSCODE_PID" ]]; then
    if [[ -z "$TMUX" ]]; then
        IN_CURSOR=true
    fi
fi

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
RED='\033[0;31m'
DIM='\033[2m'
BOLD='\033[1m'
NC='\033[0m'

# ── Session → Directory Mapping ──
get_workspace_dir() {
    local name=$1
    case "$name" in
        # === MONEY BUNDLE ===
        job-search|jobs|jobsearch)  echo "$HOME/n8n-workspace/_resources/freelance" ;;
        clawdbot)                echo "$HOME/n8n-workspace/projects/ClawdBot" ;;
        # === CONTENT BUNDLE ===
        modelai)                echo "$HOME/n8n-workspace/projects/ModelAI-Agency" ;;
        modelai_*)              echo "$HOME/n8n-workspace/projects/ModelAI-Agency" ;;
        youtube|tiktok|glowmancer|reddit|content|channels) echo "$HOME/content-channels" ;;
        openclaw)               echo "$HOME/reference-repos/openclaw" ;;
        # === APPS BUNDLE ===
        ride-slick|rideslick)   echo "$HOME/rideslick" ;;
        housing|booking)        echo "$HOME/housing" ;;
        testiglow)              echo "$HOME/testiglow" ;;
        turkiyeglow)            echo "$HOME/turkiyeglow" ;;
        # === EXTRA BUNDLE ===
        polymarket|polybots)    echo "$HOME/polymarket" ;;
        polymarket-*)           echo "$HOME/polymarket" ;;  # Sub-agents: weather, bonds, copytrade, data
        oztraderr|memes)         echo "$HOME/oztraderr" ;;
        stay-del-rey)           echo "$HOME/stay-del-rey" ;;
        motionbeats)            echo "$HOME/motionbeats" ;;
        # === NEW PROJECTS ===
        ecom|kdp|kdp-publisher) echo "$HOME/n8n-workspace/projects/KDP-Publisher" ;;
        saas|saas-lab)          echo "$HOME/n8n-workspace/projects/SaaS-Lab" ;;
        3d)                     echo "$HOME/3d" ;;
        babystandup)            echo "$HOME/n8n-workspace/projects/BabyPodcast" ;;
        # === STANDALONE ===
        dev)                    echo "$HOME/n8n-workspace" ;;
        infra)                  echo "$HOME/n8n-workspace" ;;
        2026)                   echo "$HOME/n8n-workspace" ;;
        intoai|consulting|oz-consulting) echo "$HOME/oz-consulting" ;;
        dost)                   echo "$HOME/dost-ai" ;;
        p1qa|quantacore|qaaiagents)   echo "$HOME/quantacore" ;;
        tasks)                  echo "$HOME/n8n-workspace" ;;
        portfolio|oz-portfolio) echo "$HOME/oz-portfolio" ;;
        dashboard|oz-dashboard) echo "$HOME/oz-dashboard/oz-desktop" ;;
        browser|browser-agent)  echo "$HOME/browser-agent" ;;
        dancescore)             echo "$HOME/dancescore" ;;
        triplo)                 echo "$HOME/triplo" ;;
        website|website-builder) echo "$HOME/website-builder" ;;
        ralph|ralph-tui)        echo "$HOME/ralph-tui" ;;
        oz-command)             echo "$HOME/oz-command" ;;
        strix)                  echo "$HOME/strix" ;;
        accountant)             echo "$HOME/financial" ;;
        phonedriver)            echo "$HOME/PhoneDriver" ;;
        # === AUTO-DISCOVER ===
        *)                      auto_discover_dir "$name" ;;
    esac
}

# Auto-discover project directory for unknown names
auto_discover_dir() {
    local name=$1
    local name_lower=$(echo "$name" | tr '[:upper:]' '[:lower:]')

    # 1. Exact match in ~/
    if [ -d "$HOME/$name" ]; then
        echo "$HOME/$name"
        return
    fi

    # 2. Case-insensitive match in ~/
    for d in "$HOME"/*/; do
        local basename=$(basename "$d")
        local bl=$(echo "$basename" | tr '[:upper:]' '[:lower:]')
        if [ "$bl" = "$name_lower" ]; then
            echo "${d%/}"
            return
        fi
    done

    # 3. Match in ~/n8n-workspace/projects/ (case-insensitive)
    for d in "$HOME"/n8n-workspace/projects/*/; do
        local basename=$(basename "$d")
        local bl=$(echo "$basename" | tr '[:upper:]' '[:lower:]')
        if [ "$bl" = "$name_lower" ]; then
            echo "${d%/}"
            return
        fi
    done

    # 4. Prefix match in ~/ (use nullglob to avoid literal glob on no match)
    setopt local_options nullglob 2>/dev/null
    for d in "$HOME"/${name}*(/N); do
        if [ -d "$d" ]; then
            echo "${d%/}"
            return
        fi
    done

    # 5. Fallback: no match found
    echo ""
}

# ── Session → workspace_id (for task_state) ──
get_workspace_id() {
    local name=$1
    case "$name" in
        job-search|jobs)       echo "jobs" ;;
        clawdbot)              echo "clawdbot" ;;
        testiglow)             echo "testiglow" ;;
        ride-slick|rideslick)  echo "rideslick" ;;
        housing|booking)       echo "housing" ;;
        glowmancer|youtube|tiktok|reddit|content|channels) echo "content" ;;
        modelai)               echo "modelai" ;;
        modelai_*)             echo "$1" ;;
        polymarket)            echo "polymarket" ;;
        polybots)              echo "polybots" ;;
        polymarket-*)          echo "polymarket" ;;
        turkiyeglow)           echo "turkiyeglow" ;;
        p1qa|quantacore|qaaiagents)  echo "p1qa" ;;
        infra)                 echo "infra" ;;
        2026)                  echo "infra" ;;
        intoai|consulting|oz-consulting) echo "intoai" ;;
        portfolio|oz-portfolio) echo "portfolio" ;;
        dashboard|oz-dashboard) echo "dashboard" ;;
        browser|browser-agent) echo "browser" ;;
        dancescore)            echo "dancescore" ;;
        triplo)                echo "triplo" ;;
        website|website-builder) echo "website" ;;
        clawdbot)              echo "clawdbot" ;;
        dev)                   echo "dev" ;;
        dost)                  echo "dost" ;;
        strix)                 echo "strix" ;;
        oztraderr|memes)        echo "oztraderr" ;;
        openclaw)              echo "openclaw" ;;
        ecom|kdp|kdp-publisher) echo "ecom" ;;
        saas|saas-lab)          echo "saas" ;;
        3d)                    echo "3d" ;;
        babystandup)           echo "babystandup" ;;
        accountant)            echo "financial" ;;
        housing|booking)       echo "housing" ;;
        phonedriver)           echo "phonedriver" ;;
        *)                     echo "$1" ;;
    esac
}

# ── Help ──
show_help() {
    local running=$(tmux list-sessions -F "#{session_name}" 2>/dev/null)

    echo -e "${BOLD}${CYAN}ws — Workspace Launcher${NC}"
    echo ""

    echo -e "  ${BOLD}WORKSPACES${NC}"
    local standalones=("testiglow:Testimonial SaaS" "rideslick:Car wash" "qaaiagents:AI QA service" "clawdbot:Bot framework" "glowmancer:X persona" "reddit:Reddit bot" "polymarket:Trading bot" "modelai:AI personas" "modelai_isla:Isla persona" "modelai_arya:Arya persona" "jobsearch:Job hunting" "turkiyeglow:Medical tourism" "infra:n8n + Hetzner" "clawdbot:Telegram bot" "tasks:Cross-project" "portfolio:Resume site" "oztraderr:Trading bot" "memes:Meme coin tracker")
    local col=0
    for item in "${standalones[@]}"; do
        local name="${item%%:*}"
        local desc="${item#*:}"
        if echo "$running" | grep -qx "$name" 2>/dev/null; then
            printf "    ${GREEN}%-13s${NC}${DIM}%-16s${NC}" "$name" "$desc"
        else
            printf "    ${DIM}%-13s%-16s${NC}" "$name" "$desc"
        fi
        col=$((col + 1))
        [ $((col % 3)) -eq 0 ] && echo ""
    done
    [ $((col % 3)) -ne 0 ] && echo ""
    echo ""

    echo -e "  ${DIM}Usage:${NC}  ws <name>  ${DIM}|${NC}  ws -k <name>  ${DIM}|${NC}  ws -r <name>"
    echo -e "  ${DIM}Any name works:${NC} ws <anything> ${DIM}auto-discovers ~/name or ~/n8n-workspace/projects/Name${NC}"
    echo -e "  ${DIM}Combined:${NC} wspace glow ${DIM}|${NC} ship ${DIM}|${NC} dev ${DIM}|${NC} combo-infra"
}

# ── Wait for Claude readiness ──
wait_for_claude_ready() {
    local session=$1
    local max_wait=30
    local waited=0
    while [ $waited -lt $max_wait ]; do
        if tmux capture-pane -t "$session" -p 2>/dev/null | grep -qE '❯|bypass permissions'; then
            return 0
        fi
        sleep 1
        waited=$((waited + 1))
    done
    return 1
}

# ── Startup command — reads session file + queries tasks ──
send_startup_command() {
    local session=$1
    local name=$2

    local ws_id=$(get_workspace_id "$name")

    if [ -n "$ws_id" ]; then
        # Send /boot command — literal text, then C-m (Enter) separately
        # The -l flag prevents tmux from interpreting /boot as a key sequence
        tmux send-keys -t "$session" -l "/boot"
        sleep 0.5
        tmux send-keys -t "$session" C-m
    fi
}

# ── Launch workspace (Cursor mode — no tmux) ──
launch_workspace_cursor() {
    local name=$1
    local dir=$(get_workspace_dir "$name")

    # Validate directory exists
    if [ -z "$dir" ] || [ ! -d "$dir" ]; then
        echo -e "${RED}Directory does not exist: ${dir:-'(no match)'}${NC}"
        echo -e "${YELLOW}Create it first, or add mapping in workspace.sh${NC}"
        return 1
    fi

    echo -e "${GREEN}🖥️  Cursor mode: $name${NC}"
    echo -e "${CYAN}Directory: $dir${NC}"

    # cd to project directory
    cd "$dir" || { echo -e "${RED}Cannot cd to $dir${NC}"; return 1; }

    # Open folder in Cursor's file explorer
    if command -v cursor &>/dev/null; then
        cursor "$dir" 2>/dev/null &
    elif command -v code &>/dev/null; then
        code "$dir" 2>/dev/null &
    fi

    echo -e "${GREEN}📂 Opened: $dir${NC}"
    echo -e "${CYAN}Launching Claude Code...${NC}"
    echo ""

    # Launch claude (no exec — keep shell alive so terminal doesn't exit)
    # --dangerously-load-development-channels enables claude-peers push delivery
    # (without it, sessions are polling-only and messages get lost; see peer-messaging.md rule)
    unset CLAUDECODE CLAUDE_CODE_ENTRYPOINT
    $HOME/.local/bin/claude --dangerously-skip-permissions --dangerously-load-development-channels server:claude-peers --model opus

    # When claude exits, return to shell prompt
    echo ""
    echo -e "${CYAN}Claude exited. You're in: $dir${NC}"
    echo -e "${DIM}Run 'ws $name' to relaunch, or just use this shell.${NC}"
}

# ── Normalize session name (aliases → canonical) ──
normalize_session_name() {
    local name=$1
    case "$name" in
        ride-slick)            echo "rideslick" ;;
        job-search|jobs|jobsearch) echo "jobsearch" ;;
        oz-portfolio)          echo "portfolio" ;;
        oz-dashboard)          echo "dashboard" ;;
        browser-agent)         echo "browser" ;;
        website-builder)       echo "website" ;;
        ralph-tui)             echo "ralph" ;;
        *)                     echo "$name" ;;
    esac
}

# ── Launch workspace (tmux mode — regular terminal) ──
launch_workspace() {
    local name=$(normalize_session_name "$1")
    local dir=$(get_workspace_dir "$1")

    # Cursor mode — skip tmux entirely
    if $IN_CURSOR; then
        launch_workspace_cursor "$name"
        return
    fi

    # Detect if we're already inside tmux (use switch-client instead of attach)
    local IN_TMUX=false
    [ -n "$TMUX" ] && IN_TMUX=true

    # Use = prefix for EXACT session name matching
    if tmux has-session -t "$name" 2>/dev/null; then
        echo -e "${YELLOW}Session '$name' exists. Switching...${NC}"

        if tmux capture-pane -t "$name" -p 2>/dev/null | grep -qE '❯|bypass permissions|Claude Code'; then
            echo -e "${CYAN}Claude already running. Switching (no /boot).${NC}"
            # Don't send /boot — Claude is already active in this session.
            # Sending /boot every time we switch causes spam loops.
        else
            echo -e "${CYAN}Claude not running. Starting...${NC}"
            tmux set-environment -t "$name" -u CLAUDECODE 2>/dev/null
            tmux set-environment -t "$name" -u CLAUDE_CODE_ENTRYPOINT 2>/dev/null
            tmux send-keys -t "$name" "unset CLAUDECODE CLAUDE_CODE_ENTRYPOINT && $CLAUDE_CMD" Enter
            # Delayed /boot — run via nohup so it survives script exit
            nohup zsh -c "
                sleep 10
                for i in 1 2 3; do
                    if tmux capture-pane -t $name -p 2>/dev/null | grep -qE '❯|bypass permissions'; then
                        tmux send-keys -t $name -l '/boot'
                        sleep 0.5
                        tmux send-keys -t $name C-m
                        break
                    fi
                    sleep 5
                done
            " >/dev/null 2>&1 &
            disown
        fi

        if $IN_TMUX; then
            tmux switch-client -t "$name"
        else
            tmux attach -t "$name"
        fi
        return
    fi

    # Validate directory exists
    if [ -z "$dir" ] || [ ! -d "$dir" ]; then
        echo -e "${RED}Directory does not exist: ${dir:-'(no match)'}${NC}"
        echo -e "${YELLOW}Create it first, or add mapping in workspace.sh${NC}"
        echo -e "${DIM}Tip: mkdir ~/projectname && ws projectname${NC}"
        return 1
    fi

    echo -e "${GREEN}Creating workspace: $name${NC}"
    echo -e "${CYAN}Directory: $dir${NC}"

    # Create tmux session
    tmux set-environment -g -u CLAUDECODE 2>/dev/null
    tmux set-environment -g -u CLAUDE_CODE_ENTRYPOINT 2>/dev/null
    tmux new-session -d -s "$name" -c "$dir"
    tmux set-environment -t "$name" -u CLAUDECODE 2>/dev/null
    tmux set-environment -t "$name" -u CLAUDE_CODE_ENTRYPOINT 2>/dev/null

    # Pre-launch hooks for specific workspaces
    if [ "$name" = "memes" ] || [ "$name" = "oztraderr" ]; then
        # Auto-start hedgefund streams & supervisors
        tmux send-keys -t "$name" "cd $dir && ./scripts/hedgefund_launch.sh" Enter
        sleep 2
    fi


    # Start Claude in the new session
    if [ "$name" = "tasks" ]; then
        local startup_cmd="/task all"
    else
        local ws_id=$(get_workspace_id "$name")
        local startup_cmd="/boot"
    fi

    tmux send-keys -t "$name" "unset CLAUDECODE CLAUDE_CODE_ENTRYPOINT && $CLAUDE_CMD" Enter

    # Delayed startup command — nohup so it survives script exit
    nohup zsh -c "
        sleep 10
        for i in 1 2 3; do
            if tmux capture-pane -t $name -p 2>/dev/null | grep -qE '❯|bypass permissions'; then
                tmux send-keys -t $name -l '$startup_cmd'
                sleep 0.5
                tmux send-keys -t $name C-m
                break
            fi
            sleep 5
        done
    " >/dev/null 2>&1 &
    disown

    if $IN_TMUX; then
        tmux switch-client -t "$name"
    else
        tmux attach -t "$name"
    fi
}

# List running sessions with workspace_ids
list_sessions() {
    echo -e "${CYAN}Running tmux sessions:${NC}"
    tmux list-sessions 2>/dev/null || echo "  No sessions running"
}

kill_session() {
    local name=$1
    if tmux has-session -t "$name" 2>/dev/null; then
        tmux kill-session -t "$name"
        echo -e "${GREEN}Killed session: $name${NC}"
    else
        echo -e "${RED}Session not found: $name${NC}"
    fi
}

restart_session() {
    local name=$1
    echo -e "${YELLOW}Restarting: $name${NC}"
    kill_session "$name" 2>/dev/null
    sleep 0.5
    launch_workspace "$name"
}

# ── Fleet mode — multi-pane with separate Claude agents ──
launch_fleet() {
    local base_name=$1
    local dir=$(get_workspace_dir "$base_name")
    local fleet_name="${base_name}-fleet"

    if [ -z "$dir" ] || [ ! -d "$dir" ]; then
        echo -e "${RED}Directory does not exist: ${dir:-'(no match)'}${NC}"
        return 1
    fi

    # Define agents: "session_suffix|boot_prompt"
    local agents=()
    case "$base_name" in
        polymarket)
            agents=(
                "weather|/res polymarket-weather"
                "bonds|/res polymarket-bonds"
                "copytrade|/res polymarket-copytrade"
                "data|/res polymarket-data"
            )
            ;;
        *)
            echo -e "${RED}No fleet config for: $base_name${NC}"
            echo -e "${DIM}Add a fleet config in workspace.sh launch_fleet()${NC}"
            return 1
            ;;
    esac

    local agent_count=${#agents[@]}
    echo -e "${GREEN}Launching $base_name fleet ($agent_count agents)${NC}"
    echo -e "${CYAN}Directory: $dir${NC}"

    # Kill existing fleet session
    tmux kill-session -t "$fleet_name" 2>/dev/null

    # Create fleet session with first agent
    local first_suffix="${agents[1]%%|*}"
    local first_session="${base_name}-${first_suffix}"
    tmux new-session -d -s "$fleet_name" -c "$dir"

    # Split into panes (2x2 grid for 4 agents)
    if [ $agent_count -ge 2 ]; then
        tmux split-window -t "$fleet_name" -h -c "$dir"     # right pane
    fi
    if [ $agent_count -ge 3 ]; then
        tmux split-window -t "${fleet_name}.0" -v -c "$dir"  # bottom-left
    fi
    if [ $agent_count -ge 4 ]; then
        tmux split-window -t "${fleet_name}.1" -v -c "$dir"  # bottom-right
    fi

    # Launch Claude in each pane with delayed /boot
    local pane_idx=0
    for agent_def in "${agents[@]}"; do
        local suffix="${agent_def%%|*}"
        local boot_cmd="${agent_def#*|}"
        local agent_name="${base_name}-${suffix}"

        # Label the pane
        tmux select-pane -t "${fleet_name}.${pane_idx}" -T "$agent_name"

        # Clear env and start Claude
        tmux send-keys -t "${fleet_name}.${pane_idx}" "unset CLAUDECODE CLAUDE_CODE_ENTRYPOINT && $CLAUDE_CMD" Enter

        # Delayed boot command via nohup
        nohup zsh -c "
            sleep $((12 + pane_idx * 5))
            for i in 1 2 3 4 5; do
                if tmux capture-pane -t '${fleet_name}.${pane_idx}' -p 2>/dev/null | grep -qE '❯|bypass permissions'; then
                    tmux send-keys -t '${fleet_name}.${pane_idx}' -l '${boot_cmd}'
                    sleep 0.5
                    tmux send-keys -t '${fleet_name}.${pane_idx}' C-m
                    break
                fi
                sleep 5
            done
        " >/dev/null 2>&1 &
        disown

        echo -e "  ${GREEN}Pane $pane_idx: $agent_name${NC}"
        pane_idx=$((pane_idx + 1))
    done

    # Enable pane borders with titles
    tmux set-option -t "$fleet_name" pane-border-status top 2>/dev/null
    tmux set-option -t "$fleet_name" pane-border-format " #{pane_title} " 2>/dev/null

    echo ""
    echo -e "${GREEN}Fleet ready! $agent_count agents launching...${NC}"
    echo -e "${DIM}Ctrl-b + arrow keys to switch panes${NC}"
    echo ""

    # Attach
    local IN_TMUX=false
    [ -n "$TMUX" ] && IN_TMUX=true

    if $IN_TMUX; then
        tmux switch-client -t "$fleet_name"
    else
        tmux attach -t "$fleet_name"
    fi
}

# ── Main ──
case "${1:-}" in
    ""|"list")    show_help ;;
    "-l"|"--list")
        if $IN_CURSOR; then
            echo -e "${CYAN}Available workspaces (Cursor mode — no tmux):${NC}"
            show_help
        else
            list_sessions
        fi
        ;;
    "-k"|"--kill")
        [ -z "$2" ] && { echo -e "${RED}Usage: ws -k <name>${NC}"; exit 1; }
        kill_session "$2"
        ;;
    "-r"|"--restart")
        [ -z "$2" ] && { echo -e "${RED}Usage: ws -r <name>${NC}"; exit 1; }
        restart_session "$2"
        ;;
    "-f"|"--fleet")
        [ -z "$2" ] && { echo -e "${RED}Usage: ws -f <name>${NC}"; exit 1; }
        launch_fleet "$2"
        ;;
    "-h"|"--help") show_help ;;
    *)            launch_workspace "$1" ;;
esac
