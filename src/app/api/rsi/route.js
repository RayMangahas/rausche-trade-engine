export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function calculateRSI(prices, period = 14) {
  if (prices.length < period + 1) return null;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff > 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period + 1; i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

async function fetchRSI(symbol, stooqSymbol) {
  try {
    const url = `https://stooq.com/q/d/l/?s=${stooqSymbol}&i=d`;
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (!res.ok) return { symbol, error: `HTTP ${res.status}` };

    const csv = await res.text();
    const lines = csv.trim().split("\n").slice(1); // skip header
    // Take last 30 rows for RSI calculation
    const recent = lines.slice(-30);
    const closes = recent
      .map(l => parseFloat(l.split(",")[4]))
      .filter(c => !isNaN(c));

    const rsi = calculateRSI(closes, 14);
    return { symbol, rsi: rsi ? Math.round(rsi * 10) / 10 : null };
  } catch (e) {
    return { symbol, error: e.message };
  }
}

export async function GET() {
  try {
    const symbols = [
      { yahoo: "SPY", stooq: "spy.us" },
      { yahoo: "QQQ", stooq: "qqq.us" },
      { yahoo: "SOXL", stooq: "soxl.us" },
    ];
    const results = await Promise.all(symbols.map(s => fetchRSI(s.yahoo, s.stooq)));
    return Response.json({
      rsi: results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
