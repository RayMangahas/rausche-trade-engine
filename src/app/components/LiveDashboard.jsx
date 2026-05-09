"use client";

import { useState, useEffect, useMemo } from "react";

const fmt = (n) => {
  if (n == null || isNaN(n)) return "—";
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(0)}K`;
  return `$${n.toFixed(0)}`;
};

const fmtPrice = (n) => {
  if (n == null || isNaN(n)) return "—";
  return `$${n.toFixed(2)}`;
};

const fmtPct = (n) => {
  if (n == null || isNaN(n)) return "—";
  return `${n > 0 ? "+" : ""}${n.toFixed(2)}%`;
};

const fmtChange = (n) => {
  if (n == null || isNaN(n)) return "—";
  return `${n > 0 ? "+" : ""}$${n.toFixed(2)}`;
};

const SOXL_HOLDINGS_INFO = {
  NVDA: { weight: 9.8, name: "Nvidia" },
  AVGO: { weight: 9.2, name: "Broadcom" },
  AMD: { weight: 7.8, name: "AMD" },
  TSM: { weight: 6.5, name: "Taiwan Semi" },
  QCOM: { weight: 5.1, name: "Qualcomm" },
  INTC: { weight: 4.2, name: "Intel" },
  AMAT: { weight: 4.0, name: "Applied Materials" },
  LRCX: { weight: 3.6, name: "Lam Research" },
  ADI: { weight: 3.4, name: "Analog Devices" },
  MU: { weight: 3.3, name: "Micron" },
  KLAC: { weight: 3.2, name: "KLA Corp" },
  TXN: { weight: 3.0, name: "Texas Instruments" },
  MRVL: { weight: 2.4, name: "Marvell" },
  MCHP: { weight: 2.1, name: "Microchip" },
  ARM: { weight: 2.0, name: "ARM Holdings" },
  ASML: { weight: 1.9, name: "ASML" },
  ON: { weight: 1.8, name: "ON Semi" },
  NXPI: { weight: 1.7, name: "NXP Semi" },
  MPWR: { weight: 1.4, name: "Monolithic Power" },
  NVTS: { weight: 0.3, name: "Navitas" },
};

export default function LiveDashboard() {
  const [tab, setTab] = useState("score");
  const [capital, setCapital] = useState(206738);
  const [data, setData] = useState({
    fearGreed: null,
    quotes: null,
    rsi: null,
    yield10y: null,
  });
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [putCall, setPutCall] = useState(0.85);

  const fetchData = async () => {
    try {
      const [fgRes, qRes, rsiRes, yRes] = await Promise.all([
        fetch("/api/fear-greed").then((r) => r.json()).catch(() => null),
        fetch("/api/quotes").then((r) => r.json()).catch(() => null),
        fetch("/api/rsi").then((r) => r.json()).catch(() => null),
        fetch("/api/yield").then((r) => r.json()).catch(() => null),
      ]);
      setData({
        fearGreed: fgRes,
        quotes: qRes,
        rsi: rsiRes,
        yield10y: yRes,
      });
      setLastUpdate(new Date());
      setLoading(false);
    } catch (error) {
      console.error("Fetch error:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, []);

  const signals = useMemo(() => {
    const fg = data.fearGreed?.value;
    const vixQuote = data.quotes?.quotes?.find((q) => q.symbol === "VIX");
    const soxlQuote = data.quotes?.quotes?.find((q) => q.symbol === "SOXL");
    const spyRsi = data.rsi?.rsi?.find((r) => r.symbol === "SPY")?.rsi;
    const yld = data.yield10y?.yield;

    const soxlFromPeak = soxlQuote?.price && soxlQuote?.yearHigh
      ? ((soxlQuote.price - soxlQuote.yearHigh) / soxlQuote.yearHigh) * 100
      : null;

    return [
      {
        key: "fearGreed",
        label: "Fear & Greed Index",
        value: fg,
        display: fg != null ? `${fg}` : "—",
        weight: 3,
        score: fg == null ? 0 : fg <= 25 ? 3 : fg >= 75 ? -3 : 0,
        zones: "BUY < 25 · SELL > 75",
      },
      {
        key: "vix",
        label: "VIX",
        value: vixQuote?.price,
        display: vixQuote?.price != null ? vixQuote.price.toFixed(2) : "—",
        weight: 2,
        score: !vixQuote?.price ? 0 : vixQuote.price >= 30 ? 2 : vixQuote.price <= 15 ? -2 : 0,
        zones: "BUY > 30 · SELL < 15",
      },
      {
        key: "putCall",
        label: "Put/Call Ratio",
        value: putCall,
        display: putCall.toFixed(2),
        weight: 2,
        score: putCall >= 1.2 ? 2 : putCall <= 0.8 ? -2 : 0,
        zones: "BUY > 1.2 · SELL < 0.8",
        manual: true,
      },
      {
        key: "spyRsi",
        label: "SPY RSI (14d)",
        value: spyRsi,
        display: spyRsi != null ? spyRsi.toFixed(1) : "—",
        weight: 2,
        score: spyRsi == null ? 0 : spyRsi <= 30 ? 2 : spyRsi >= 70 ? -2 : 0,
        zones: "BUY < 30 · SELL > 70",
      },
      {
        key: "soxlDrop",
        label: "SOXL % from peak",
        value: soxlFromPeak,
        display: soxlFromPeak != null ? `${soxlFromPeak.toFixed(1)}%` : "—",
        weight: 3,
        score: soxlFromPeak == null ? 0 : soxlFromPeak <= -50 ? 3 : soxlFromPeak >= -15 ? -3 : 0,
        zones: "BUY < -50% · SELL > -15%",
      },
      {
        key: "yield10y",
        label: "10-Year Yield",
        value: yld,
        display: yld != null ? `${yld.toFixed(2)}%` : "—",
        weight: 1,
        score: yld == null ? 0 : yld <= 4.7 ? 1 : 0,
        zones: "FILTER: skip if > 4.7",
      },
    ];
  }, [data, putCall]);

  const totalScore = signals.reduce((sum, s) => sum + s.score, 0);
  const maxScore = signals.reduce((sum, s) => sum + s.weight, 0);
  const scorePct = (totalScore / maxScore) * 100;

  const recommendation = useMemo(() => {
    if (scorePct >= 80) return { label: "FULL DEPLOY", deploy: 100, color: "#10b981" };
    if (scorePct >= 60) return { label: "DEPLOY 75%", deploy: 75, color: "#22c55e" };
    if (scorePct >= 40) return { label: "DEPLOY 50%", deploy: 50, color: "#84cc16" };
    if (scorePct >= 20) return { label: "DEPLOY 25%", deploy: 25, color: "#eab308" };
    if (scorePct >= -20) return { label: "WAIT", deploy: 0, color: "#a3a3a3" };
    if (scorePct >= -60) return { label: "SCALE OUT", deploy: -50, color: "#f97316" };
    return { label: "FULL EXIT", deploy: -100, color: "#ef4444" };
  }, [scorePct]);

  const deployAmount = (capital * Math.abs(recommendation.deploy)) / 100;

  const indices = data.quotes?.quotes?.filter((q) =>
    ["SOXL", "QQQ", "SPY", "VIX"].includes(q.symbol)
  );

  const holdings = data.quotes?.quotes?.filter((q) => SOXL_HOLDINGS_INFO[q.symbol]);

  return (
    <div style={{
      background: "#050505",
      minHeight: "100vh",
      fontFamily: "'JetBrains Mono', 'Courier New', monospace",
      color: "#e5e5e5",
      padding: "16px 12px",
    }}>
      <div style={{ marginBottom: 18, paddingBottom: 14, borderBottom: "1px solid #1a1a1a" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 9, color: "#525252", letterSpacing: 5, textTransform: "uppercase", marginBottom: 6 }}>
              Live Multi-Signal · trade.rausche.ai
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#fafafa", letterSpacing: -0.5, fontFamily: "Georgia, serif" }}>
              Trade Engine
            </div>
            <div style={{ fontSize: 10, color: "#737373", marginTop: 4 }}>
              {lastUpdate ? `Updated ${lastUpdate.toLocaleTimeString()}` : loading ? "Loading..." : "Failed to load"}
            </div>
          </div>
          <button
            onClick={fetchData}
            style={{
              padding: "6px 10px",
              background: "transparent",
              border: "1px solid #404040",
              borderRadius: 4,
              color: "#a3a3a3",
              fontSize: 10,
              fontFamily: "inherit",
              cursor: "pointer",
            }}
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 4, marginBottom: 18 }}>
        {[
          { id: "score", label: "Score" },
          { id: "signals", label: "Signals" },
          { id: "indices", label: "Indices" },
          { id: "holdings", label: "Holdings" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              padding: "10px 4px",
              border: tab === t.id ? "1px solid #fafafa" : "1px solid #262626",
              background: tab === t.id ? "#fafafa" : "transparent",
              color: tab === t.id ? "#000" : "#737373",
              borderRadius: 4,
              fontSize: 10,
              letterSpacing: 1.5,
              textTransform: "uppercase",
              fontFamily: "inherit",
              cursor: "pointer",
              fontWeight: 700,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "score" && (
        <div>
          <div style={{
            background: recommendation.color + "10",
            border: `2px solid ${recommendation.color}`,
            borderRadius: 6,
            padding: "20px 16px",
            marginBottom: 16,
            textAlign: "center",
          }}>
            <div style={{ fontSize: 9, color: "#737373", letterSpacing: 4, textTransform: "uppercase", marginBottom: 8 }}>
              Recommendation
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: recommendation.color, fontFamily: "Georgia, serif", marginBottom: 8, letterSpacing: -0.5 }}>
              {recommendation.label}
            </div>
            <div style={{ fontSize: 11, color: "#a3a3a3" }}>
              Score: {totalScore} / {maxScore} ({scorePct.toFixed(0)}%)
            </div>
          </div>

          <div style={{ background: "#0a0a0a", border: "1px solid #1a1a1a", borderRadius: 4, padding: "14px", marginBottom: 16 }}>
            <div style={{ fontSize: 9, color: "#525252", letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>
              Capital deployment
            </div>
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 11, color: "#a3a3a3" }}>War chest</span>
                <span style={{ fontSize: 12, color: "#fafafa", fontWeight: 700 }}>{fmt(capital)}</span>
              </div>
              <input
                type="range"
                min={50000}
                max={2000000}
                step={10000}
                value={capital}
                onChange={(e) => setCapital(parseInt(e.target.value))}
                style={{ width: "100%", accentColor: "#fafafa" }}
              />
            </div>
            <div style={{ padding: "12px", background: "#000", border: `1px solid ${recommendation.color}`, borderRadius: 4, textAlign: "center" }}>
              <div style={{ fontSize: 9, color: "#737373", marginBottom: 4 }}>
                {recommendation.deploy >= 0 ? "DEPLOY" : "REMOVE"}
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: recommendation.color, fontFamily: "Georgia, serif" }}>
                {fmt(deployAmount)}
              </div>
              <div style={{ fontSize: 9, color: "#525252", marginTop: 2 }}>
                {Math.abs(recommendation.deploy)}% of capital
              </div>
            </div>
          </div>

          <div style={{ fontSize: 9, color: "#525252", letterSpacing: 3, textTransform: "uppercase", marginBottom: 8 }}>
            Signal contributions
          </div>
          {signals.map((s) => (
            <div key={s.key} style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "10px 12px",
              background: "#0a0a0a",
              borderLeft: `2px solid ${s.score > 0 ? "#10b981" : s.score < 0 ? "#ef4444" : "#262626"}`,
              marginBottom: 4,
              borderRadius: 3,
            }}>
              <div>
                <div style={{ fontSize: 11, color: "#d4d4d4" }}>{s.label}</div>
                <div style={{ fontSize: 9, color: "#525252" }}>{s.zones}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 13, color: "#fafafa", fontFamily: "Georgia, serif", fontWeight: 700 }}>
                  {s.display}
                </span>
                <span style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: s.score > 0 ? "#10b981" : s.score < 0 ? "#ef4444" : "#737373",
                  fontFamily: "Georgia, serif",
                  minWidth: 30,
                  textAlign: "right",
                }}>
                  {s.score > 0 ? `+${s.score}` : s.score}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "signals" && (
        <div>
          <div style={{ background: "#0a0a0a", border: "1px solid #1a1a1a", borderRadius: 4, padding: "12px", marginBottom: 14 }}>
            <div style={{ fontSize: 9, color: "#525252", letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>
              Live signals
            </div>
            <div style={{ fontSize: 10, color: "#737373", lineHeight: 1.5 }}>
              All values pulled live except put/call (CBOE blocks scraping). Adjust manually below.
            </div>
          </div>

          {signals.map((s) => (
            <div key={s.key} style={{
              background: "#0a0a0a",
              border: "1px solid #1a1a1a",
              borderLeft: `3px solid ${s.score > 0 ? "#10b981" : s.score < 0 ? "#ef4444" : "#404040"}`,
              borderRadius: 4,
              padding: "12px 14px",
              marginBottom: 8,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#fafafa" }}>
                    {s.label}
                    {s.manual && <span style={{ fontSize: 8, color: "#eab308", marginLeft: 6, padding: "1px 4px", border: "1px solid #eab308", borderRadius: 2 }}>MANUAL</span>}
                  </div>
                  <div style={{ fontSize: 9, color: "#525252", marginTop: 2 }}>{s.zones}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{
                    fontSize: 18,
                    fontWeight: 700,
                    color: s.score > 0 ? "#10b981" : s.score < 0 ? "#ef4444" : "#a3a3a3",
                    fontFamily: "Georgia, serif",
                  }}>
                    {s.display}
                  </div>
                  <div style={{ fontSize: 9, color: "#525252", marginTop: 1 }}>
                    {s.score > 0 ? `+${s.score} BUY` : s.score < 0 ? `${s.score} SELL` : "0 NEUTRAL"}
                  </div>
                </div>
              </div>
              {s.manual && (
                <input
                  type="range"
                  min={0.4}
                  max={1.6}
                  step={0.05}
                  value={putCall}
                  onChange={(e) => setPutCall(parseFloat(e.target.value))}
                  style={{ width: "100%", marginTop: 10, accentColor: "#eab308" }}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "indices" && (
        <div>
          <div style={{ fontSize: 9, color: "#525252", letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>
            Live indices · auto-updates every minute
          </div>
          {indices?.map((q) => (
            <div key={q.symbol} style={{
              background: "#0a0a0a",
              border: "1px solid #1a1a1a",
              borderLeft: `3px solid ${q.changePercent > 0 ? "#10b981" : "#ef4444"}`,
              borderRadius: 4,
              padding: "14px",
              marginBottom: 8,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#fafafa", fontFamily: "Georgia, serif" }}>
                    {q.symbol}
                  </div>
                  <div style={{ fontSize: 9, color: "#525252", marginTop: 2 }}>{q.name}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color: "#fafafa", fontFamily: "Georgia, serif" }}>
                    {fmtPrice(q.price)}
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 2, justifyContent: "flex-end" }}>
                    <span style={{ fontSize: 11, color: q.changePercent > 0 ? "#10b981" : "#ef4444", fontWeight: 700 }}>
                      {fmtChange(q.change)}
                    </span>
                    <span style={{ fontSize: 11, color: q.changePercent > 0 ? "#10b981" : "#ef4444", fontWeight: 700 }}>
                      ({fmtPct(q.changePercent)})
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 10, fontSize: 9, color: "#737373" }}>
                <span>52w H: {fmtPrice(q.yearHigh)}</span>
                <span>52w L: {fmtPrice(q.yearLow)}</span>
                {q.volume && <span>Vol: {(q.volume / 1e6).toFixed(1)}M</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "holdings" && (
        <div>
          <div style={{ fontSize: 9, color: "#525252", letterSpacing: 3, textTransform: "uppercase", marginBottom: 10 }}>
            SOXL holdings · live prices
          </div>
          {holdings
            ?.sort((a, b) => SOXL_HOLDINGS_INFO[b.symbol].weight - SOXL_HOLDINGS_INFO[a.symbol].weight)
            .map((q, i) => (
              <div key={q.symbol} style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 12px",
                background: i % 2 === 0 ? "#0a0a0a" : "#0d0d0d",
                borderLeft: `2px solid ${q.changePercent > 0 ? "#10b981" : "#ef4444"}`,
                marginBottom: 3,
                borderRadius: 3,
                gap: 10,
              }}>
                <div style={{ width: 60 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "#fafafa", fontFamily: "Georgia, serif" }}>
                    {q.symbol}
                  </div>
                  <div style={{ fontSize: 8, color: "#525252" }}>
                    {SOXL_HOLDINGS_INFO[q.symbol].weight}%
                  </div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 10, color: "#a3a3a3", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {SOXL_HOLDINGS_INFO[q.symbol].name}
                  </div>
                </div>
                <div style={{ textAlign: "right", minWidth: 80 }}>
                  <div style={{ fontSize: 13, color: "#fafafa", fontWeight: 700, fontFamily: "Georgia, serif" }}>
                    {fmtPrice(q.price)}
                  </div>
                  <div style={{ fontSize: 10, color: q.changePercent > 0 ? "#10b981" : "#ef4444", fontWeight: 700 }}>
                    {fmtPct(q.changePercent)}
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}

      <div style={{ marginTop: 18, padding: "10px 12px", background: "#0a0a0a", border: "1px solid #1a1a1a", borderRadius: 4, fontSize: 9, color: "#404040", lineHeight: 1.6 }}>
        Auto-refresh every 60s · Yahoo Finance · CNN fear/greed · Manual put/call
      </div>
    </div>
  );
}
