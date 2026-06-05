# Dashboard Creation Rule

When asked to create a dashboard, standalone app, or add a project to Oz Mission Control:

1. Read `~/oz-dashboard/oz-desktop/DASHBOARD-TEMPLATE.md` first
2. Follow ALL 5 steps — component, App.tsx, PopoutView, standalone app, deploy
3. Every dashboard needs: emoji icon, unique accent color, port assignment, **folder category**
4. Next available port: check the registry in DASHBOARD-TEMPLATE.md

The template lives in the oz-desktop project. Work from that directory.

## Standalone App + Folder Placement Are DEFAULT

Every new dashboard ships as a standalone macOS app placed inside one of the three colorful Dock-stack folders. This is **mandatory**, not optional:

- `🚀 Projects` — customer/business dashboards (housing, modelai, content, p1qa, ecom, etc.)
- `🎯 Tools` — utilities (terminal, repos, ozai, voice, operator, pulsex)
- `💰 Trading` — markets (poly, hf, financial, charts)

Add **four** entries (not three) to `create-dashboard-apps.sh`:
```bash
DASHBOARDS[mykey]="PORT:my-dashboard:Display Name"
COLORS[mykey]="R:G:B"
CATEGORIES[mykey]="🚀 Projects"   # ← REQUIRED, pick one of the three folders
ICON_LABELS[mykey]="🎯"
```

The build script writes the app directly into the chosen folder and sweeps any same-name app from sibling folders before mkdir, so a recategorization never leaves stale duplicates. **Apps must NEVER live at the root of `/Applications/Oz Dashboards/`** — only inside one of the three folders. After build, verify with `ls "/Applications/Oz Dashboards/" | grep "^Oz "` (must return empty).

## Universal Header (Dashboard Chrome) — Automatic

Every dashboard rendered by `PopoutView.DashboardContent` is wrapped by `<DashboardChrome>` which renders a consistent emoji + name + "Command Center" header bar. This is the ONLY visible app name in the standalone app window because the macOS title bar is hidden.

To add a new dashboard, register it in `~/oz-dashboard/oz-desktop/src/components/shared/dashboardRegistry.ts`:
```ts
"mydashboard-view": { name: "My Dashboard", emoji: "🎯", color: "#f59e0b" }
```

Do NOT render an emoji + name header inside your component — the chrome adds it automatically. Use `hasOwnHeader: true` if you must (e.g. you have a custom gradient header) or `fullCustomUI: true` for popup-only apps without room for a header (Voice Router, Operator, Terminal Manager).

## Standalone App Appearance Defaults

Every fresh standalone app must have all of:
- **Info.plist** keys `NSRequiresAquaSystemAppearance=false` AND `NSAppearance=NSAppearanceNameDarkAqua` (forces dark mode at launch — fixes dark menu bar text)
- **Hidden window title** via `window.titleVisibility = .hidden` with standard styleMask (no `.fullSizeContentView` — breaks dragging)
- **Cmd+= / Cmd+- / Cmd+0** zoom support persisted per-app via UserDefaults under key `ozdash.<key>.zoom`
- **Custom emoji Dock icon** rendered via Python/AppKit on `(0.08, 0.08, 0.10)` near-black rounded background

All of these are baked into `create-dashboard-apps.sh` — just provide the four entries above and the script handles the rest.

## CRITICAL: Desktop App Deploy

**Standalone apps** (Vite HMR) and **browser mode** (localhost:1420) auto-update when you save files.

**The Tauri desktop app does NOT auto-update.** The app at `/Applications/Oz Mission Control.app` is a compiled binary. After ANY change to oz-desktop source files, you MUST run:

```bash
cd ~/oz-dashboard/oz-desktop && ./deploy.sh
```

If you skip this, your changes will NOT appear in the desktop app. This is the #1 mistake agents make — editing files and telling Oz it's deployed when it's not.
