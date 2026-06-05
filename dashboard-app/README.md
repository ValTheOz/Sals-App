# Sal's Detailed Shine — Command Center (standalone)

The SAS Manager Command Center, extracted to run on its own (no Oz Mission Control needed).

## Run
```bash
# 1. start the data API (from the repo root, in another terminal):
cd .. && python3 app.py        # serves http://localhost:5050

# 2. start the dashboard:
npm install
npm run dev                    # open http://localhost:5173
```
Refresh the live numbers anytime: `python3 ../scripts/sync_square_financials.py`
