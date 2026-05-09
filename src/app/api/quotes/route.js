export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TICKERS = [
  { yahoo: "SOXL", stooq: "soxl.us", name: "Direxion Daily Semiconductor Bull 3X" },
  { yahoo: "QQQ", stooq: "qqq.us", name: "Invesco QQQ Trust" },
  { yahoo: "SPY", stooq: "spy.us", name: "SPDR S&P 500 ETF" },
  { yahoo: "VIX", stooq: "^vix", name: "CBOE Volatility Index" },
  { yahoo: "NVDA", stooq: "nvda.us", name: "Nvidia" },
  { yahoo: "AVGO", stooq: "avgo.us", name: "Broadcom" },
  { yahoo: "AMD", stooq: "amd.us", name: "AMD" },
  { yahoo: "TSM", stooq: "tsm.us", name: "Taiwan Semiconductor" },
  { yahoo: "QCOM", stooq: "qcom.us", name: "Qualcomm" },
  { yahoo: "INTC", stooq: "intc.us", name: "Intel" },
  { yahoo: "AMAT", stooq: "amat.us", name: "Applied Materials" },
  { yahoo: "LRCX", stooq: "lrcx.us", name: "Lam Research" },
  { yahoo: "ADI", stooq: "adi.us", name: "Analog Devices" },
  { yahoo: "MU", stooq: "mu.us", name: "Micron" },
  { yahoo: "KLAC", stooq: "klac.us", name: "KLA Corp" },
  { yahoo: "TXN", stooq: "txn.us", name: "Texas Instruments" },
  { yahoo: "MRVL", stooq: "mrvl.us", name: "Marvell" },
  { yahoo: "MCHP", stooq: "mchp.us", name: "Microchip" },
  { yahoo: "ARM", stooq: "arm.us", name: "ARM Holdings" },
  { yahoo: "ASML", stooq: "asml.us", name: "ASML" },
  { yahoo: "ON", stooq: "on.us", name: "ON Semi" },
  { yahoo: "NXPI", stooq: "nxpi.us", name: "NXP Semi" },
  { yahoo: "MPWR", stooq: "mpwr.us", name: "Monolithic Power" },
  { yahoo: "NVTS", stooq: "nvts.us", name: "Navitas" },
];

export async function GET() {
  try {
    // Build batch URL with all symbols
    const symbols = TICKERS.map(t => t.stooq).join("+");
    // f=sd2t2ohlcvp2 = symbol, date, time, open, high, low, close, volume, %change
    const url = `https://stooq.com/q/l/?s=${symbols}&f=sd2t2ohlcvp2&h&e=csv`;

    const res = await fetch(url, { next: { revalidate: 60 } });
    if (!res.ok) {
      return Response.json(
        { error: `HTTP ${res.status}`, quotes: [] },
        { status: 200 }
      );
    }

    const csv = await res.text();
    const lines = csv.trim().split("\n");
    if (lines.length < 2) {
      return Response.json(
        { error: "No data returned", quotes: [], debug: csv.slice(0, 200) },
        { status: 200 }
      );
    }

    // Parse header
    const headers = lines[0].toLowerCase().split(",").map(h => h.trim());
    const symbolIdx = headers.indexOf("symbol");
    const dateIdx = headers.indexOf("date");
    const openIdx = headers.indexOf("open");
    const highIdx = headers.indexOf("high");
    const lowIdx = headers.indexOf("low");
    const closeIdx = headers.indexOf("close");
    const volumeIdx = headers.indexOf("volume");

    // Parse each row
    const rowsBySymbol = {};
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",");
      const sym = cols[symbolIdx]?.toUpperCase().replace(".US", "").replace("^", "");
      if (sym) {
        rowsBySymbol[sym] = {
          symbol: sym,
          date: cols[dateIdx],
          open: parseFloat(cols[openIdx]),
          high: parseFloat(cols[highIdx]),
          low: parseFloat(cols[lowIdx]),
          close: parseFloat(cols[closeIdx]),
          volume: parseInt(cols[volumeIdx]) || 0,
        };
      }
    }

    // Map back to our ticker format
    const quotes = TICKERS.map(ticker => {
      const yahoo = ticker.yahoo;
      const row = rowsBySymbol[yahoo];
      if (!row || isNaN(row.close)) {
        return {
          symbol: yahoo,
          name: ticker.name,
          error: "No data",
        };
      }

      // Day change = close vs open (intraday)
      const change = row.close - row.open;
      const changePercent = row.open > 0 ? (change / row.open) * 100 : 0;

      return {
        symbol: yahoo,
        name: ticker.name,
        price: row.close,
        change,
        changePercent,
        previousClose: row.open,
        dayHigh: row.high,
        dayLow: row.low,
        yearHigh: null,
        yearLow: null,
        volume: row.volume,
        date: row.date,
      };
    });

    return Response.json({
      quotes,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json({ error: error.message, quotes: [] }, { status: 200 });
  }
}
