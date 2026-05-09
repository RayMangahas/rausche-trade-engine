// Scrapes CNN Fear & Greed Index
export async function GET() {
  try {
    const response = await fetch(
      "https://production.dataviz.cnn.io/index/fearandgreed/graphdata",
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Accept: "application/json",
          Referer: "https://www.cnn.com/markets/fear-and-greed",
        },
        next: { revalidate: 900 }, // cache 15 min
      }
    );

    if (!response.ok) {
      return Response.json({ value: null, error: "Failed to fetch" }, { status: 200 });
    }

    const data = await response.json();
    const score = Math.round(data.fear_and_greed?.score || 0);
    const rating = data.fear_and_greed?.rating || "neutral";
    const previousClose = Math.round(data.fear_and_greed?.previous_close || 0);

    return Response.json({
      value: score,
      rating,
      previousClose,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json(
      { value: null, error: error.message },
      { status: 200 }
    );
  }
}
