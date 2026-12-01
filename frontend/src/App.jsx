
import React, { useEffect, useMemo, useState } from "react";
import {
  Snowflake, LayoutDashboard, ChartNoAxesCombined,
  SlidersHorizontal, Bell, FileText, Settings,
  Thermometer, Droplets, Fan, Leaf, Menu, Clock3,
  Server, Zap, ArrowDownRight, ArrowUpRight,
  CheckCircle2, Globe2, Activity, Target, TrendingUp
} from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, XAxis,
  YAxis, CartesianGrid, Tooltip, Legend,
  BarChart, Bar, ReferenceLine
} from "recharts";

import "./App.css";

const API_BASE = import.meta.env.VITE_API_BASE || "/api";

export default function App() {
  const [health, setHealth] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState("Dashboard");
  const [menuOpen, setMenuOpen] = useState(true);
  const [error, setError] = useState("");

  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");

  async function loadDashboard() {
    try {
      setError("");

      const [healthRes, historyRes] = await Promise.all([
        fetch(`${API_BASE}/health`),
        fetch(`${API_BASE}/history?limit=50`)
      ]);

      if (!healthRes.ok || !historyRes.ok) {
        throw new Error("Backend request failed");
      }

      const healthData = await healthRes.json();
      const historyData = await historyRes.json();

      setHealth(healthData);
      setHistory(historyData.history || []);
    } catch (err) {
      setError("Unable to connect to the backend API.");
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }

  async function loadAnalytics() {
    try {
      setAnalyticsLoading(true);
      setAnalyticsError("");

      const response = await fetch(`${API_BASE}/analytics`);

      if (!response.ok) {
        throw new Error("Analytics API request failed");
      }

      const data = await response.json();
      setAnalytics(data);
    } catch (err) {
      setAnalyticsError("Unable to load model analytics. Please check the backend.");
    } finally {
      setAnalyticsLoading(false);
    }
  }


  function downloadReportsCSV() {
    if (!history.length) {
      alert("No prediction records available to export.");
      return;
    }

    const headers = [
      "Record ID",
      "Predicted Temperature",
      "Actual Temperature",
      "Absolute Error",
      "Forecast Minutes",
      "Created At"
    ];

    const rows = history.map(item => [
      item.id,
      item.predicted_temperature,
      item.actual_temperature ?? "",
      item.absolute_error ?? "",
      item.forecast_minutes,
      item.created_at ?? ""
    ]);

    const csvContent = [headers, ...rows]
      .map(row =>
        row.map(value =>
          `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "CoolSense_Prediction_Report.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  useEffect(() => {
    loadDashboard();

    const timer = setInterval(loadDashboard, 30000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (active === "Analytics" && !analytics) {
      loadAnalytics();
    }
  }, [active, analytics]);

  const latest = history[0];

  const chartData = useMemo(() => {
    return [...history].reverse().map((item, index) => ({
      time: item.created_at
        ? new Date(item.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
          })
        : `#${index + 1}`,
      predicted: Number(item.predicted_temperature),
      actual: item.actual_temperature == null
        ? null : Number(item.actual_temperature)
    }));
  }, [history]);

  const navItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Analytics", icon: ChartNoAxesCombined },
    { name: "Control", icon: SlidersHorizontal },
    { name: "Alerts", icon: Bell },
    { name: "Reports", icon: FileText },
    { name: "Settings", icon: Settings }
  ];

  const errorDistribution = [
    { range: "0–0.5°C", count: 0 },
    { range: "0.5–1°C", count: 0 },
    { range: "1–1.5°C", count: 0 },
    { range: "1.5–2°C", count: 0 },
    { range: "2–3°C", count: 0 },
    { range: ">3°C", count: 0 }
  ];

  return (
    <div className="dashboard-shell">
      <aside className={`sidebar ${menuOpen ? "" : "collapsed"}`}>
        <div className="brand">
          <Snowflake className="brand-icon" />
          {menuOpen && <>
            <h2>Cool<span>Sense</span></h2>
            <p>Data Center Cooling</p>
          </>}
        </div>

        <nav className="navigation">
          <div className="nav-caption">WORKSPACE</div>

          {navItems.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${active === name ? "selected" : ""}`}
              onClick={() => setActive(name)}
            >
              <Icon size={21} />
              {menuOpen && <span>{name}</span>}

              {name === "Alerts" && menuOpen && history.length > 0 &&
                <small className="alert-count">!</small>}
            </button>
          ))}
        </nav>

        {menuOpen && (
          <div className="city-poster">
            <img
              className="city-poster-image"
              src="/images/sustainable-city.jpg"
              alt="Sustainable city"
            />
            <div className="city-poster-copy">
              <Leaf size={28} />
              <h3>Greener Tomorrow</h3>
              <p>with Smart Cooling</p>
            </div>
          </div>
        )}
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Menu size={27} />
          </button>

          <div className="top-title">
            <h1>
              {active === "Analytics"
                ? "Model Analytics"
                : "Data Center Cooling Dashboard"}
            </h1>
            <p>Smarter Cooling. Greener Future.</p>
          </div>

          <div className="top-status">
            <span className={`live-dot ${health ? "" : "offline-dot"}`}></span>
            {health ? "Live" : "Offline"}
            <span className="clock">
              <Clock3 size={16} /> {new Date().toLocaleTimeString()}
            </span>
          </div>
        </header>

        {error && active === "Dashboard" &&
          <div className="error-banner">
            {error}
            <button onClick={loadDashboard}>Retry</button>
          </div>
        }

        {active === "Dashboard" && (
          <>
            <section className="metric-grid">
              <div className="metric-card">
                <Thermometer className="metric-icon red" size={43} />
                <div>
                  <strong>
                    {latest
                      ? `${Number(latest.predicted_temperature).toFixed(1)}°C`
                      : "--"}
                  </strong>
                  <span>Latest Predicted Temp</span>
                  <small>30-minute forecast</small>
                </div>
              </div>

              <div className="metric-card">
                <Droplets className="metric-icon blue" size={43} />
                <div>
                  <strong>--</strong>
                  <span>Humidity</span>
                  <small>Sensor not connected</small>
                </div>
              </div>

              <div className="metric-card">
                <Fan className="metric-icon cyan" size={43} />
                <div>
                  <strong>--</strong>
                  <span>Cooling Efficiency</span>
                  <small>Data not available</small>
                </div>
              </div>

              <div className="metric-card">
                <Leaf className="metric-icon green" size={43} />
                <div>
                  <strong>--</strong>
                  <span>Energy Savings</span>
                  <small>Data not available</small>
                </div>
              </div>
            </section>

            <section className="hero-poster">
              <div className="hero-copy">
                <span className="eyebrow">
                  <Snowflake size={15}/> INTELLIGENT COOLING SYSTEM
                </span>
                <h2>
                  Intelligent Cooling<br/>
                  for a <em>Sustainable</em><br/>
                  Data Center
                </h2>
                <p>
                  Real-time monitoring. Smart optimization.<br/>
                  Maximum efficiency.
                </p>
                <button onClick={() => setActive("Analytics")}>
                  Explore Insights <span>→</span>
                </button>
              </div>

              <div className="server-art">
                <img
                  className="server-room-image"
                  src="/images/server-room.jpg"
                  alt="Modern data center server room"
                />
              </div>

              <div className="poster-leaves">✦　🍃</div>
            </section>

            <section className="lower-grid">
              <div className="panel temperature-panel">
                <div className="panel-heading">
                  <h3>Temperature Trend</h3>
                  <span className="legend-label">
                    <i className="legend-blue"></i> Predicted Temp
                  </span>
                </div>

                {chartData.length ? (
                  <div className="chart-wrap">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1d3855"/>
                        <XAxis dataKey="time" stroke="#9cb2cc" tick={{fontSize:11}}/>
                        <YAxis domain={["auto", "auto"]} stroke="#9cb2cc" unit="°C" tick={{fontSize:11}}/>
                        <Tooltip contentStyle={{background:"#071a30", border:"1px solid #1e5578", borderRadius:10}}/>
                        <Legend/>
                        <Line type="monotone" dataKey="predicted" name="Predicted Inlet" stroke="#08c9f4" strokeWidth={3} dot={{r:4}} connectNulls/>
                        <Line type="monotone" dataKey="actual" name="Actual Inlet" stroke="#25df83" strokeWidth={2} dot={{r:3}} connectNulls/>
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="empty-chart">
                    Prediction history will appear here when records are available.
                  </div>
                )}
              </div>

              <div className="panel performance-panel">
                <h3>Cooling Performance</h3>
                <div className="performance-content">
                  <div className="gauge">
                    <div className="gauge-inner">
                      <span>--</span>
                      <small>Efficiency</small>
                    </div>
                  </div>

                  <div className="system-checks">
                    <span>ANN Model <CheckCircle2/></span>
                    <span>FastAPI {health ? <CheckCircle2/> : "—"}</span>
                    <span>Database {health?.database_enabled ? <CheckCircle2/> : "—"}</span>
                  </div>
                </div>
                <p className="panel-note">
                  Efficiency readings require additional cooling-system sensors.
                </p>
              </div>

              <div className="panel impact-panel">
                <h3>Project Impact</h3>
                <div className="impact-content">
                  <div className="impact-list">
                    <p><Leaf/> <span>Energy Usage</span><b>Not measured</b></p>
                    <p><ArrowDownRight/> <span>Carbon Footprint</span><b>Not measured</b></p>
                    <p><Globe2/> <span>A Greener Planet</span></p>
                  </div>

                  <div className="earth-art">
                    <img
                      src="/images/cooling-impact.webp"
                      alt="Hands holding planet Earth for sustainability"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="panel history-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">DATABASE RECORDS</span>
                  <h3>Recent Prediction History</h3>
                </div>
                <button
                  className="text-button"
                  onClick={() => setActive("Reports")}
                >
                  View history →
                </button>
              </div>

              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Record ID</th>
                      <th>Predicted Temp.</th>
                      <th>Actual Temp.</th>
                      <th>Absolute Error</th>
                      <th>Forecast</th>
                      <th>Created At</th>
                    </tr>
                  </thead>

                  <tbody>
                    {history.length ? history.slice(0,6).map(item => (
                      <tr key={item.id}>
                        <td>#{item.id}</td>
                        <td className="highlight">
                          {Number(item.predicted_temperature).toFixed(3)}°C
                        </td>
                        <td>
                          {item.actual_temperature == null
                            ? "—"
                            : `${Number(item.actual_temperature).toFixed(3)}°C`}
                        </td>
                        <td>
                          {item.absolute_error == null
                            ? "—"
                            : `${Number(item.absolute_error).toFixed(3)}°C`}
                        </td>
                        <td>{item.forecast_minutes} min</td>
                        <td>
                          {item.created_at
                            ? new Date(item.created_at).toLocaleString()
                            : "—"}
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan="6" className="empty-cell">
                          {loading
                            ? "Loading records..."
                            : "No prediction records found."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {active === "Analytics" && (
          <section className="analytics-page">
            <div className="analytics-heading">
              <div>
                <span className="eyebrow">ANN MODEL EVALUATION</span>
                <h2>Model Performance Analytics</h2>
                <p>30-minute inlet temperature forecasting · Marconi A2</p>
              </div>

              <button
                className="text-button"
                onClick={loadAnalytics}
                disabled={analyticsLoading}
              >
                {analyticsLoading ? "Refreshing..." : "↻ Refresh Metrics"}
              </button>
            </div>

            {analyticsLoading && !analytics && (
              <div className="panel analytics-message">
                Loading model evaluation metrics...
              </div>
            )}

            {analyticsError && (
              <div className="error-banner">
                {analyticsError}
                <button onClick={loadAnalytics}>Retry</button>
              </div>
            )}

            {analytics && (
              <>
                <div className="analytics-cards">
                  <div className="panel analytics-card">
                    <Activity/>
                    <span>Mean Absolute Error</span>
                    <strong>{analytics.mae.toFixed(4)} °C</strong>
                    <small>Lower is better</small>
                  </div>

                  <div className="panel analytics-card">
                    <Target/>
                    <span>Root Mean Squared Error</span>
                    <strong>{analytics.rmse.toFixed(4)} °C</strong>
                    <small>Lower is better</small>
                  </div>

                  <div className="panel analytics-card">
                    <TrendingUp/>
                    <span>R² Score</span>
                    <strong>{analytics.r2.toFixed(4)}</strong>
                    <small>Coefficient of determination</small>
                  </div>

                  <div className="panel analytics-card">
                    <Thermometer/>
                    <span>Prediction Bias</span>
                    <strong>{analytics.bias.toFixed(4)} °C</strong>
                    <small>Negative = underprediction</small>
                  </div>
                </div>

                <div className="analytics-details-grid">
                  <div className="panel analytics-detail">
                    <h3>Evaluation Details</h3>
                    <div className="analytics-stat-row">
                      <span>Dataset</span>
                      <b>Marconi A2</b>
                    </div>
                    <div className="analytics-stat-row">
                      <span>Selected Node</span>
                      <b>r065c01s01</b>
                    </div>
                    <div className="analytics-stat-row">
                      <span>Forecast Horizon</span>
                      <b>{analytics.forecast_minutes} minutes</b>
                    </div>
                    <div className="analytics-stat-row">
                      <span>Input Features</span>
                      <b>96</b>
                    </div>
                    <div className="analytics-stat-row">
                      <span>Test Samples</span>
                      <b>{analytics.test_samples.toLocaleString()}</b>
                    </div>
                    <div className="analytics-stat-row">
                      <span>Temperature Unit</span>
                      <b>{analytics.unit}</b>
                    </div>
                  </div>

                  <div className="panel analytics-detail">
                    <h3>Model Interpretation</h3>
                    <p>
                      The ANN predicts inlet temperature 30 minutes ahead
                      using 96 historical input features.
                    </p>
                    <p>
                      The current mean absolute error is{" "}
                      <b>{analytics.mae.toFixed(4)} °C</b>.
                      The negative bias indicates that predictions are
                      lower than actual values on average.
                    </p>
                    <p>
                      R² score: <b>{analytics.r2.toFixed(4)}</b>.
                      These metrics evaluate temperature forecasting;
                      they do not establish cooling-failure detection accuracy.
                    </p>
                  </div>
                </div>

                <div className="panel analytics-detail">
                  <h3>Recent Prediction History</h3>
                  <p>
                    Live prediction records from the connected database.
                  </p>
                  {chartData.length ? (
                    <div className="analytics-chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1d3855"/>
                          <XAxis dataKey="time" stroke="#9cb2cc"/>
                          <YAxis stroke="#9cb2cc" unit="°C"/>
                          <Tooltip contentStyle={{background:"#071a30", border:"1px solid #1e5578", borderRadius:10}}/>
                          <Legend/>
                          <Line
                            type="monotone"
                            dataKey="predicted"
                            name="Predicted"
                            stroke="#08c9f4"
                            strokeWidth={3}
                            connectNulls
                          />
                          <Line
                            type="monotone"
                            dataKey="actual"
                            name="Actual"
                            stroke="#25df83"
                            strokeWidth={2}
                            connectNulls
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="empty-chart">
                      No live prediction history available yet.
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        )}

        {active === "Reports" && (
          <section className="analytics-page">
            <div className="analytics-heading">
              <div>
                <span className="eyebrow">PREDICTION RECORDS</span>
                <h2>Cooling Prediction Reports</h2>
                <p>Database prediction history · Latest 50 records</p>
              </div>

              <button
                className="text-button"
                onClick={downloadReportsCSV}
                disabled={!history.length}
              >
                ↓ Download CSV
              </button>
            </div>

            <div className="analytics-cards">
              <div className="panel analytics-card">
                <FileText />
                <span>Total Records</span>
                <strong>{history.length}</strong>
                <small>Loaded from database</small>
              </div>

              <div className="panel analytics-card">
                <Thermometer />
                <span>Average Predicted Temp.</span>
                <strong>
                  {history.length
                    ? (history.reduce((sum, item) =>
                        sum + Number(item.predicted_temperature), 0
                      ) / history.length).toFixed(2) + " °C"
                    : "--"}
                </strong>
                <small>Available prediction records</small>
              </div>

              <div className="panel analytics-card">
                <Activity />
                <span>Records with Actual Values</span>
                <strong>
                  {history.filter(item =>
                    item.actual_temperature != null
                  ).length}
                </strong>
                <small>Actual temperature recorded</small>
              </div>

              <div className="panel analytics-card">
                <Target />
                <span>Average Absolute Error</span>
                <strong>
                  {history.some(item => item.absolute_error != null)
                    ? (
                        history.filter(item =>
                          item.absolute_error != null
                        ).reduce((sum, item) =>
                          sum + Number(item.absolute_error), 0
                        ) / history.filter(item =>
                          item.absolute_error != null
                        ).length
                      ).toFixed(3) + " °C"
                    : "--"}
                </strong>
                <small>Only records with actual values</small>
              </div>
            </div>

            <div className="panel analytics-detail">
              <h3>Prediction History</h3>
              <p>Individual prediction records stored in Neon PostgreSQL.</p>

              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Record ID</th>
                      <th>Predicted Temp.</th>
                      <th>Actual Temp.</th>
                      <th>Absolute Error</th>
                      <th>Forecast</th>
                      <th>Created At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.length ? history.map(item => (
                      <tr key={item.id}>
                        <td>#{item.id}</td>
                        <td className="highlight">
                          {Number(item.predicted_temperature).toFixed(3)} °C
                        </td>
                        <td>
                          {item.actual_temperature == null
                            ? "—"
                            : Number(item.actual_temperature).toFixed(3) + " °C"}
                        </td>
                        <td>
                          {item.absolute_error == null
                            ? "—"
                            : Number(item.absolute_error).toFixed(3) + " °C"}
                        </td>
                        <td>{item.forecast_minutes} min</td>
                        <td>
                          {item.created_at
                            ? new Date(item.created_at).toLocaleString()
                            : "—"}
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan="6" className="empty-cell">
                          {loading ? "Loading records..." : "No records available."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {active === "Alerts" && (
          <section className="analytics-page">
            <div className="analytics-heading">
              <div>
                <span className="eyebrow">TEMPERATURE MONITORING</span>
                <h2>Cooling System Alerts</h2>
                <p>Temperature warnings based on ANN predictions</p>
              </div>
            </div>

            <div className="analytics-cards">
              <div className="panel analytics-card">
                <Thermometer />
                <span>Warning Threshold</span>
                <strong>35 °C</strong>
                <small>Demo threshold</small>
              </div>

              <div className="panel analytics-card">
                <Activity />
                <span>Total Records Checked</span>
                <strong>{history.length}</strong>
                <small>Database prediction history</small>
              </div>

              <div className="panel analytics-card">
                <Target />
                <span>Temperature Warnings</span>
                <strong>
                  {history.filter(item =>
                    Number(item.predicted_temperature) >= 35
                  ).length}
                </strong>
                <small>Predictions at or above 35 °C</small>
              </div>

              <div className="panel analytics-card">
                <FileText />
                <span>Current Status</span>
                <strong>
                  {history.some(item =>
                    Number(item.predicted_temperature) >= 35
                  ) ? "Warning" : "Normal"}
                </strong>
                <small>Based on available records</small>
              </div>
            </div>

            <div className="panel analytics-detail">
              <h3>Alert History</h3>
              <p>Temperature status for saved prediction records.</p>

              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Record ID</th>
                      <th>Predicted Temp.</th>
                      <th>Forecast</th>
                      <th>Status</th>
                      <th>Created At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.length ? history.map(item => {
                      const warning =
                        Number(item.predicted_temperature) >= 35;

                      return (
                        <tr key={item.id}>
                          <td>#{item.id}</td>
                          <td className="highlight">
                            {Number(item.predicted_temperature).toFixed(3)} °C
                          </td>
                          <td>{item.forecast_minutes} min</td>
                          <td>
                            <span className={warning ? "status-danger" : "status-normal"}>
                              {warning ? "High Temperature" : "Normal"}
                            </span>
                          </td>
                          <td>
                            {item.created_at
                              ? new Date(item.created_at).toLocaleString()
                              : "—"}
                          </td>
                        </tr>
                      );
                    }) : (
                      <tr>
                        <td colSpan="5" className="empty-cell">
                          No prediction records available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {active === "Control" && (
          <section className="analytics-page">
            <div className="analytics-heading">
              <div>
                <span className="eyebrow">SYSTEM CONFIGURATION</span>
                <h2>Cooling System Control</h2>
                <p>Prediction and monitoring settings</p>
              </div>
              <span className="status-normal">Monitoring Active</span>
            </div>

            <div className="analytics-cards">
              <div className="panel analytics-card">
                <Activity />
                <span>Monitoring Status</span>
                <strong>Active</strong>
                <small>Dashboard API monitoring</small>
              </div>

              <div className="panel analytics-card">
                <Thermometer />
                <span>Warning Threshold</span>
                <strong>35 °C</strong>
                <small>Demo configuration</small>
              </div>

              <div className="panel analytics-card">
                <Target />
                <span>Forecast Duration</span>
                <strong>30 min</strong>
                <small>ANN prediction horizon</small>
              </div>

              <div className="panel analytics-card">
                <FileText />
                <span>Prediction Records</span>
                <strong>{history.length}</strong>
                <small>Records in database history</small>
              </div>
            </div>

            <div className="panel analytics-detail">
              <h3>Prediction Controls</h3>
              <p>Refresh the dashboard data and check backend connectivity.</p>

              <button
                className="text-button"
                onClick={loadDashboard}
                disabled={loading}
              >
                {loading ? "Refreshing..." : "↻ Refresh Monitoring Data"}
              </button>

              <div style={{ marginTop: "20px" }}>
                <p><strong>Backend:</strong> {health?.status || "Checking..."}</p>
                <p><strong>ANN Model:</strong> {health?.model_loaded ? "Loaded" : "Not available"}</p>
                <p><strong>Database:</strong> {health?.database_enabled ? "Connected" : "Not connected"}</p>
              </div>
            </div>

            <div className="panel analytics-detail">
              <h3>Hardware Control</h3>
              <p>
                Physical cooling equipment is not connected to this project.
                This page currently provides software monitoring only.
              </p>
            </div>
          </section>
        )}

        {active === "Settings" && (
          <section className="analytics-page">
            <div className="analytics-heading">
              <div>
                <span className="eyebrow">PROJECT CONFIGURATION</span>
                <h2>System Settings</h2>
                <p>Project, ANN model and database information</p>
              </div>
            </div>

            <div className="analytics-cards">
              <div className="panel analytics-card">
                <Activity />
                <span>Backend Status</span>
                <strong>{health?.status === "healthy" ? "Healthy" : "Unavailable"}</strong>
                <small>API health check</small>
              </div>

              <div className="panel analytics-card">
                <Target />
                <span>ANN Model</span>
                <strong>{health?.model_loaded ? "Loaded" : "Unavailable"}</strong>
                <small>Neural network model</small>
              </div>

              <div className="panel analytics-card">
                <FileText />
                <span>Database</span>
                <strong>{health?.database_enabled ? "Connected" : "Unavailable"}</strong>
                <small>Neon PostgreSQL</small>
              </div>

              <div className="panel analytics-card">
                <Thermometer />
                <span>Forecast Horizon</span>
                <strong>30 min</strong>
                <small>Temperature prediction</small>
              </div>
            </div>

            <div className="panel analytics-detail">
              <h3>Project Information</h3>
              <p><strong>Project Name:</strong> Data Center Cooling Failure Prediction Using ANN</p>
              <p><strong>Dashboard:</strong> CoolSense AI</p>
              <p><strong>Selected Sensor Node:</strong> r065c01s01</p>
              <p><strong>Data Sampling Interval:</strong> 5 minutes</p>
              <p><strong>Historical Lookback:</strong> 12 time steps</p>
              <p><strong>Input Features:</strong> 96</p>
            </div>

            <div className="panel analytics-detail">
              <h3>ANN Model Configuration</h3>
              <p><strong>Model Type:</strong> Artificial Neural Network (ANN)</p>
              <p><strong>Hidden Layers:</strong> 128, 64, 32 neurons</p>
              <p><strong>Activation:</strong> ReLU</p>
              <p><strong>Output:</strong> Predicted inlet air temperature (°C)</p>
              <p><strong>Prediction Horizon:</strong> 30 minutes</p>
            </div>

            <div className="panel analytics-detail">
              <h3>Monitoring Configuration</h3>
              <p><strong>Demo Warning Threshold:</strong> 35 °C</p>
              <p><strong>Database:</strong> Neon PostgreSQL</p>
              <p><strong>Prediction History:</strong> {history.length} records loaded</p>
              <p><strong>Security:</strong> Database credentials are not displayed here.</p>
            </div>
          </section>
        )}

        {active !== "Dashboard" &&
         active !== "Analytics" &&
         active !== "Reports" &&
         active !== "Alerts" &&
         active !== "Control" &&
         active !== "Settings" && (
          <section className="panel analytics-message">
            <h2>{active}</h2>
            <p>This section is not implemented yet.</p>
            <button
              className="text-button"
              onClick={() => setActive("Dashboard")}
            >
              ← Back to Dashboard
            </button>
          </section>
        )}

        <footer>
          <Snowflake size={17}/>
          <b>CoolSense AI</b> · Data Center Cooling Prediction ·
          ANN-based 30-minute forecasting
        </footer>
      </main>
    </div>
  );
}
