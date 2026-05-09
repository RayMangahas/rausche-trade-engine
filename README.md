# Rausche · Trade Engine v2

Live multi-signal trading framework with real-time data feeds.

## What's new in v2

- **Live data** from Yahoo Finance and CNN
- **Auto-refresh** every 60 seconds
- **All SOXL holdings** with live prices and % change
- **Indices tab** showing SOXL, QQQ, SPY, VIX live
- **Auto-calculated RSI** for SPY/QQQ/SOXL
- **Live VIX** and 10-year Treasury yield
- Only put/call ratio remains manual (CBOE blocks scraping)

## Deploy v2 (replaces v1)

### If updating existing rausche-trade-engine repo:
```bash
# In your local rausche-ai folder, replace contents with v2
cd rausche-ai
# Copy files from rausche-ai-v2 over the existing project
git add .
git commit -m "v2: live data feeds via API routes"
git push
```

Vercel auto-deploys on push.

### Add yahoo-finance2 dependency
The package.json now includes `yahoo-finance2` for live stock data. Run:
```bash
npm install
```

## API Routes

- `/api/fear-greed` — CNN scrape (15 min cache)
- `/api/quotes` — All ticker prices (1 min cache, real-time)
- `/api/rsi` — Calculated 14-day RSI for SPY/QQQ/SOXL
- `/api/yield` — 10-year Treasury via Yahoo
- `/api/putcall` — Placeholder (manual entry)

## Manual updates

**Put/Call Ratio:** Visit cboe.com/us/options/market_statistics and update the slider on the Signals tab.

## Free tier limits

Yahoo Finance via yahoo-finance2 has no hard rate limits but recommends staying under 2,000 requests/hour. We make ~30 requests/min = 1,800/hr. Within limits.

## Future v3 ideas

- Add Fred API for full macro dashboard (yield curve, DXY, oil)
- Add Supabase to save your trade history and backtest the strategy
- Mobile PWA install
- Push notifications when score crosses thresholds
- Historical backtest visualizer
