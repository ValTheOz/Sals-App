# SAS Manager Command Center — Dashboard

`sas.tsx` is the dashboard config (tabs: Overview, Financials, Staff, QuickBooks…).
It renders inside **Oz Mission Control** (the `oz-desktop` React/Vite app) and reads
live data from the Flask API at `http://localhost:5050/api/dashboard`.

## Run the data (required for any view)
```bash
cd ..            # repo root (the Flask app)
pip install -r requirements.txt
SAS_DATABASE_URL=... python3 app.py     # serves :5050  (see CREDENTIALS)
```
Revenue + labor come live from Square; refresh anytime:
```bash
python3 scripts/sync_square_financials.py
```

## Run the visual dashboard (Oz Mission Control)
The Command Center lives in Oz's `oz-desktop` app. To use this config there:
1. Get a copy of `oz-desktop` from Oz.
2. Drop `sas.tsx` into `src/components/project-dashboard/configs/`.
3. `npm install && npm run dev` → open the SAS project dashboard.

(The Flask app also serves a simpler built-in dashboard at `/` if you just need numbers fast.)
