# FX Trading Signal Bot (Twelve Data)

## Features
- Web dashboard with BUY / SELL / WAIT only
- 1-minute candles for seven major FX pairs:
  EUR/USD, GBP/USD, USD/JPY, USD/CHF, AUD/USD, USD/CAD, NZD/USD
- Rule-based signal: EMA 9/21, RSI(14), and MACD momentum
- Refreshes every 60 seconds
- Does not place trades

## Run locally
1. Install Node.js 18+.
2. Extract this folder and open a terminal inside it.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Add your Twelve Data API key to `.env`:
   `TWELVEDATA_API_KEY=your_real_key`
6. Run `npm start`.
7. Open `http://localhost:3000`.

Keep `.env` private. Never paste your API key into the public frontend or share it in screenshots.

## Important
This is a starter MVP, not a profitable or validated trading system. The indicator rules are illustrative and can produce false signals. Confirm the Twelve Data subscription supports the requested symbols, 1-minute interval, and request volume. Backtest and paper-trade before considering live use.
