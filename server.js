import express from "express";
import dotenv from "dotenv";

dotenv.config();
const app = express();
app.use(express.json());
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.TWELVEDATA_API_KEY;

app.use(express.static("public"));

app.get("/api/signals", async (_req, res) => {
  if (!API_KEY) return res.status(500).json({ error: "TWELVEDATA_API_KEY is missing in .env" });

  const pairs = ["EUR/USD", "GBP/USD", "USD/JPY", "USD/CHF", "AUD/USD", "USD/CAD", "NZD/USD"];
  try {
    const results = await Promise.all(pairs.map(async (symbol) => {
      const url = new URL("https://api.twelvedata.com/time_series");
      url.searchParams.set("symbol", symbol);
      url.searchParams.set("interval", "1min");
      url.searchParams.set("outputsize", "100");
      url.searchParams.set("format", "JSON");
      url.searchParams.set("apikey", API_KEY);

      const response = await fetch(url);
      const data = await response.json();
      if (!response.ok || data.status === "error" || !data.values?.length) {
        return { symbol, signal: "WAIT", reason: data.message || "Market data unavailable", updated: null };
      }

      // Twelve Data returns newest candle first. Reverse to calculate chronologically.
      const candles = data.values.slice().reverse().map(v => ({
        time: v.datetime,
        close: Number(v.close)
      })).filter(v => Number.isFinite(v.close));

      const closes = candles.map(c => c.close);
      if (closes.length < 30) return { symbol, signal: "WAIT", reason: "Not enough candles", updated: data.values[0]?.datetime };

      const ema = (values, period) => {
        const k = 2 / (period + 1);
        let value = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
        for (let i = period; i < values.length; i++) value = values[i] * k + value * (1 - k);
        return value;
      };
      const rsi = (values, period = 14) => {
        let gains = 0, losses = 0;
        for (let i = values.length - period; i < values.length; i++) {
          const diff = values[i] - values[i - 1];
          if (diff > 0) gains += diff; else losses -= diff;
        }
        if (losses === 0) return 100;
        const rs = (gains / period) / (losses / period);
        return 100 - (100 / (1 + rs));
      };
      const ema9 = ema(closes, 9);
      const ema21 = ema(closes, 21);
      const currentRsi = rsi(closes);
      const macdLine = ema(closes, 12) - ema(closes, 26);
      const prior = closes.slice(0, -1);
      const prevMacd = ema(prior, 12) - ema(prior, 26);
      let signal = "WAIT";
      let reason = "Indicators are mixed";
      if (ema9 > ema21 && currentRsi >= 50 && currentRsi <= 70 && macdLine > prevMacd) {
        signal = "BUY"; reason = "EMA 9 above EMA 21; RSI bullish; MACD rising";
      } else if (ema9 < ema21 && currentRsi < 50 && currentRsi >= 30 && macdLine < prevMacd) {
        signal = "SELL"; reason = "EMA 9 below EMA 21; RSI bearish; MACD falling";
      }
      return {
        symbol, signal, reason, price: closes.at(-1), rsi: Number(currentRsi.toFixed(1)),
        ema9, ema21, updated: candles.at(-1).time
      };
    }));
    res.json({ interval: "1min", generatedAt: new Date().toISOString(), results });
  } catch (error) {
    res.status(502).json({ error: "Could not fetch Twelve Data", detail: error.message });
  }
});

app.listen(PORT, () => console.log(`Signal bot running at http://localhost:${PORT}`));
