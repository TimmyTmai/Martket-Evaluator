import { useEffect, useState } from "react";

const API_BASE = "http://127.0.0.1:8000";

function calculateBuyingPotentialScore(records) {
  if (!records || records.length < 2) {
    return {
      totalScore: 0,
      breakdown: {
        growthScore: 0,
        affordabilityScore: 0,
        stabilityScore: 0,
      },
      metrics: {},
    };
  }

  const prices = records
    .map((r) => Number(r.median_price))
    .filter((v) => Number.isFinite(v));

  if (prices.length < 2) {
    return {
      totalScore: 0,
      breakdown: {
        growthScore: 0,
        affordabilityScore: 0,
        stabilityScore: 0,
      },
      metrics: {},
    };
  }

  const firstPrice = prices[0];
  const latestPrice = prices[prices.length - 1];

  // 1) Growth score (0–40)
  const growthPct = ((latestPrice - firstPrice) / firstPrice) * 100;
  // clamp growth scoring roughly between -10% and +20%
  let growthScore = ((growthPct + 10) / 30) * 40;
  growthScore = Math.max(0, Math.min(40, growthScore));

  // 2) Affordability score (0–35)
  // Lower median price => better score (first-home-buyer friendly assumption)
  // Simple bands for MVP
  let affordabilityScore = 0;
  if (latestPrice <= 700000) affordabilityScore = 35;
  else if (latestPrice <= 900000) affordabilityScore = 28;
  else if (latestPrice <= 1200000) affordabilityScore = 20;
  else if (latestPrice <= 1600000) affordabilityScore = 12;
  else affordabilityScore = 5;

  // 3) Stability score (0–25)
  // Lower quarter-to-quarter swings = more stable
  const pctChanges = [];
  for (let i = 1; i < prices.length; i++) {
    const prev = prices[i - 1];
    const curr = prices[i];
    if (prev > 0) {
      pctChanges.push(Math.abs(((curr - prev) / prev) * 100));
    }
  }

  const avgAbsChange =
    pctChanges.length > 0
      ? pctChanges.reduce((sum, v) => sum + v, 0) / pctChanges.length
      : 0;

  let stabilityScore = 25 - avgAbsChange * 2; // simple penalty
  stabilityScore = Math.max(0, Math.min(25, stabilityScore));

  const totalScore = Math.round(growthScore + affordabilityScore + stabilityScore);

  return {
    totalScore,
    breakdown: {
      growthScore: Math.round(growthScore),
      affordabilityScore: Math.round(affordabilityScore),
      stabilityScore: Math.round(stabilityScore),
    },
    metrics: {
      firstPrice,
      latestPrice,
      growthPct: Number(growthPct.toFixed(1)),
      avgAbsChange: Number(avgAbsChange.toFixed(1)),
    },
  };
}

function App() {
  const [suburbs, setSuburbs] = useState([]);
  const [selectedSuburb, setSelectedSuburb] = useState("");
  const [priceData, setPriceData] = useState([]);
  const [loadingSuburbs, setLoadingSuburbs] = useState(false);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [error, setError] = useState("");
  const buyingScore = calculateBuyingPotentialScore(priceData);

  // Load suburb list on page load
  useEffect(() => {
    const fetchSuburbs = async () => {
      try {
        setLoadingSuburbs(true);
        setError("");

        const res = await fetch(`${API_BASE}/suburbs`);
        if (!res.ok) {
          throw new Error(`Failed to load suburbs (${res.status})`);
        }

        const data = await res.json();
        setSuburbs(data.suburbs || []);

        // Auto-select first suburb (optional)
        if (data.suburbs && data.suburbs.length > 0) {
          setSelectedSuburb(data.suburbs[0]);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingSuburbs(false);
      }
    };

    fetchSuburbs();
  }, []);

  // Load prices when suburb changes
  useEffect(() => {
    if (!selectedSuburb) return;

    const fetchPrices = async () => {
      try {
        setLoadingPrices(true);
        setError("");

        const res = await fetch(`${API_BASE}/prices/${encodeURIComponent(selectedSuburb)}`);
        if (!res.ok) {
          throw new Error(`Failed to load prices for ${selectedSuburb} (${res.status})`);
        }

        const data = await res.json();
        setPriceData(data.records || []);
      } catch (err) {
        setError(err.message);
        setPriceData([]);
      } finally {
        setLoadingPrices(false);
      }
    };

    fetchPrices();
  }, [selectedSuburb]);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", padding: "24px", fontFamily: "Arial, sans-serif" }}>
      <h1>Market Evaluator</h1>
      <p>Victoria suburb median house price explorer (MVP)</p>

      {error && (
        <div style={{ background: "#ffe5e5", color: "#900", padding: "10px", borderRadius: "8px", marginBottom: "16px" }}>
          {error}
        </div>
      )}

      <div style={{ marginBottom: "16px" }}>
        <label htmlFor="suburb-select" style={{ marginRight: "8px", fontWeight: "bold" }}>
          Select suburb:
        </label>
        <select
          id="suburb-select"
          value={selectedSuburb}
          onChange={(e) => setSelectedSuburb(e.target.value)}
          disabled={loadingSuburbs || suburbs.length === 0}
          style={{ padding: "8px", minWidth: "250px" }}
        >
          {suburbs.map((suburb) => (
            <option key={suburb} value={suburb}>
              {suburb}
            </option>
          ))}
        </select>
      </div>

      <div style={{ marginBottom: "16px" }}>
        <strong>Total suburbs loaded:</strong> {suburbs.length}
      </div>
      <div
        style={{
          border: "1px solid #444",
          borderRadius: "8px",
          padding: "16px",
          marginBottom: "24px",
          background: "#1f1f1f",
        }}
      >
        <h2 style={{ marginTop: 0 }}>Buying Potential Score</h2>

        <div style={{ fontSize: "28px", fontWeight: "bold", marginBottom: "12px" }}>
          {buyingScore.totalScore} / 100
        </div>

        <p style={{ margin: "0 0 12px 0" }}>
          A simple MVP score for first-home-buyer style comparison (not financial advice).
        </p>

        <ul style={{ margin: 0, paddingLeft: "20px" }}>
          <li>Growth score: {buyingScore.breakdown.growthScore} / 40</li>
          <li>Affordability score: {buyingScore.breakdown.affordabilityScore} / 35</li>
          <li>Stability score: {buyingScore.breakdown.stabilityScore} / 25</li>
        </ul>

        {buyingScore.metrics?.latestPrice && (
          <div style={{ marginTop: "12px", fontSize: "14px", opacity: 0.9 }}>
            <div>Latest median price: ${buyingScore.metrics.latestPrice.toLocaleString()}</div>
            <div>5-quarter growth: {buyingScore.metrics.growthPct}%</div>
            <div>Average quarter-to-quarter move: {buyingScore.metrics.avgAbsChange}%</div>
          </div>
        )}
      </div>

      <h2>Price Trend Data (raw)</h2>
      {loadingPrices ? (
        <p>Loading price data...</p>
      ) : priceData.length === 0 ? (
        <p>No price data found.</p>
      ) : (
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th style={thStyle}>Quarter</th>
              <th style={thStyle}>Quarter Start</th>
              <th style={thStyle}>Median Price</th>
            </tr>
          </thead>
          <tbody>
            {priceData.map((row, index) => (
              <tr key={`${row.quarter}-${index}`}>
                <td style={tdStyle}>{row.quarter}</td>
                <td style={tdStyle}>{row.quarter_start}</td>
                <td style={tdStyle}>${row.median_price?.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const thStyle = {
  border: "1px solid #444",
  padding: "8px",
  textAlign: "left",
  background: "#2b2b2b",
  color: "#f5f5f5",
};

const tdStyle = {
  border: "1px solid #ccc",
  padding: "8px",
};

export default App;