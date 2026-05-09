export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Stooq uses ^TNX for 10-year treasury yield
    const url = `https://stooq.com/q/l/?s=^tnx&f=sd2t2ohlcv&h&e=csv`;
    const res = await fetch(url, { next: { revalidate: 300 } });
    if (!res.ok) return Response.json({ error: `HTTP ${res.status}` }, { status: 500 });

    const csv = await res.text();
    const lines = csv.trim().split("\n");
    if (lines.length < 2) return Response.json({ error: "No data" }, { status: 500 });

    const values = lines[1].split(",");
    const close = parseFloat(values[6]);

    if (isNaN(close)) return Response.json({ error: "Invalid data" }, { status: 500 });

    return Response.json({
      yield: close,
      change: 0,
      previousClose: close,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
