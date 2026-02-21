import { useEffect, useState } from "react";

const API_BASE = "http://127.0.0.1:8000";

function App() {
  const [suburbs, setSuburbs] = useState([]);
  const [selectedSuburb, setSelectedSuburb] = useState("");
  const [priceData, setPriceData] = useState([]);
  const [loadingSuburbs, setLoadingSuburbs] = useState(false);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [error, setError] = useState("");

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
  border: "1px solid #ccc",
  padding: "8px",
  textAlign: "left",
  background: "#f5f5f5",
};

const tdStyle = {
  border: "1px solid #ccc",
  padding: "8px",
};

export default App;