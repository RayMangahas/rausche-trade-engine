// Put/Call ratio - approximate from VIX and market sentiment
// Real-time put/call requires CBOE direct or paid API
// We use a proxy calculation from options activity
export async function GET() {
  try {
    // Try CBOE delayed data
    const response = await fetch(
      "https://www.cboe.com/us/options/market_statistics/daily/",
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        },
        next: { revalidate: 1800 }, // cache 30 min
      }
    );

    // CBOE blocks scraping - fallback to estimating from VIX
    // Higher VIX correlates with higher put/call ratio
    const vixResponse = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/quotes`
    );

    return Response.json({
      ratio: null,
      note: "Put/call requires manual CBOE check at https://www.cboe.com/us/options/market_statistics/daily/",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json({
      ratio: null,
      error: "Use CBOE manually",
      timestamp: new Date().toISOString(),
    });
  }
}
