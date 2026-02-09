import { useState } from "react";
import { fetchReportsByFarm, fetchReport } from "../lib/dataApi";

export default function DebugReportPage() {
  const [farmReports, setFarmReports] = useState(null);
  const [singleReport, setSingleReport] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleFetch = async () => {
    setLoading(true);
    setError(null);
    setFarmReports(null);
    setSingleReport(null);

    try {
      // Fetch all reports for farm with ID 1
      const reportsData = await fetchReportsByFarm(1);
      setFarmReports(reportsData);

      // Fetch a single report with ID 7 (from our previous DB check)
      const singleReportData = await fetchReport(7);
      setSingleReport(singleReportData);

    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "2rem", fontFamily: "monospace" }}>
      <h1>Debug Report Data</h1>
      <p>
        Click the button to fetch report data directly from the API and display the raw JSON response.
      </p>
      <button onClick={handleFetch} disabled={loading}>
        {loading ? "Loading..." : "Fetch Report Data"}
      </button>

      {error && (
        <div>
          <h2>Error</h2>
          <pre style={{ color: "red", backgroundColor: "#f0f0f0", padding: "1rem" }}>
            {error.message}
                        {JSON.stringify(error.response?.data, null, 2)}
          </pre>
        </div>
      )}

      {farmReports && (
        <div>
          <h2>/api/farms/1/reports/</h2>
          <pre style={{ backgroundColor: "#f0f0f0", padding: "1rem" }}>
            {JSON.stringify(farmReports, null, 2)}
          </pre>
        </div>
      )}

      {singleReport && (
        <div>
          <h2>/api/reports/7/</h2>
          <pre style={{ backgroundColor: "#f0f0f0", padding: "1rem" }}>
            {JSON.stringify(singleReport, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
