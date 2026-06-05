# OzTraderr Dashboard

Launch the OzTraderr v2 Polymarket Command Center.

## Instructions

1. Check if dashboard is already running:
   ```bash
   curl -s http://localhost:8888/ 2>/dev/null && curl -s http://localhost:3000 -o /dev/null 2>/dev/null
   ```

2. If both respond, just report status:
   - Show "Dashboard already running" with links
   - Show quick API health: `curl -s http://localhost:8888/api/stats`
   - Show live prices: `curl -s http://localhost:8888/api/market/prices`

3. If NOT running, start it:
   ```bash
   bash ~/n8n-workspace/projects/PolymarketBot/dashboard/start.sh
   ```
   Wait 8 seconds for both servers to come up.

4. Verify both are healthy:
   - Backend: `curl -s http://localhost:8888/`
   - Frontend: `curl -s http://localhost:3000 -o /dev/null -w "%{http_code}"`

5. Open in browser:
   ```bash
   open http://localhost:3000
   ```

6. Display status summary:

```
OzTraderr v2 — Polymarket Command Center
═════════════════════════════════════════
Frontend:  http://localhost:3000
API:       http://localhost:8888
API Docs:  http://localhost:8888/docs

Strategies: 10 (4 LIVE, 1 PROFITABLE)
Bot Status: [from /api/live/status]
Prices:     BTC $XX,XXX | ETH $X,XXX | SOL $XXX
```

## How it syncs

The dashboard reads directly from local files:
- `data/*.json` — backtest results (auto-reflected)
- `polybot/**/*.py` — source code browser
- `data/historical/` — candle data for charts
- Supabase — live trades, bot state, whale data
- Binance — real-time crypto prices
- Hetzner — bot health status

No git push needed. Any local file change is visible on next page load / API poll.

## Quick commands after launch

- Stop: `lsof -ti:8888 | xargs kill; lsof -ti:3000 | xargs kill`
- Restart backend only: `lsof -ti:8888 | xargs kill; python3 -m uvicorn main:app --host 0.0.0.0 --port 8888 --app-dir ~/n8n-workspace/projects/PolymarketBot/dashboard/backend &`
- API logs: `tail -f /tmp/oztraderr-api.log`
- Frontend logs: `tail -f /tmp/oztraderr-frontend.log`
