import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const sumLast = (days, n) => days.slice(-n).reduce((sum, d) => sum + d.count, 0);

function Breakdown({ title, items }) {
  const total = items.reduce((sum, i) => sum + i.count, 0);
  return (
    <div className="card breakdown">
      <h3>{title}</h3>
      {items.length === 0 && <p className="muted">No scans yet</p>}
      {items.map((item) => (
        <div key={item.name} className="bar-row">
          <div className="bar-label">
            <span>{item.name}</span>
            <span className="muted">
              {item.count} ({Math.round((item.count / total) * 100)}%)
            </span>
          </div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(item.count / total) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsView({ analytics }) {
  const days = analytics.last30Days;
  const chartData = days.map((d) => ({ ...d, label: d.date.slice(5) }));

  return (
    <div>
      <div className="stat-row">
        <div className="card stat">
          <span className="muted">Total scans</span>
          <strong>{analytics.totalScans}</strong>
        </div>
        <div className="card stat">
          <span className="muted">Last 7 days</span>
          <strong>{sumLast(days, 7)}</strong>
        </div>
        <div className="card stat">
          <span className="muted">Today</span>
          <strong>{days.length ? days[days.length - 1].count : 0}</strong>
        </div>
      </div>

      <div className="card chart-card">
        <h3>Scans in the last 30 days</h3>
        {analytics.totalScans === 0 && (
          <p className="muted" style={{ marginBottom: 8 }}>
            No scans yet. Open the short link to see data here.
          </p>
        )}
        <div className="chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="var(--muted)" tick={{ fontSize: 12 }} interval="preserveStartEnd" minTickGap={24} />
              <YAxis stroke="var(--muted)" tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  color: "var(--text)",
                }}
                labelFormatter={(label, items) => (items && items[0] ? items[0].payload.date : label)}
                formatter={(value) => [value, "Scans"]}
              />
              <Line type="monotone" dataKey="count" stroke="var(--accent)" strokeWidth={3} dot={false} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="breakdown-grid">
        <Breakdown title="Devices" items={analytics.devices} />
        <Breakdown title="Browsers" items={analytics.browsers} />
        <Breakdown title="Operating systems" items={analytics.os} />
      </div>

      <div className="card">
        <h3>Recent scans</h3>
        {analytics.recent.length === 0 ? (
          <p className="muted">No scans yet</p>
        ) : (
          <div className="table-wrap">
            <table className="recent-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Device</th>
                  <th>OS</th>
                  <th>Browser</th>
                </tr>
              </thead>
              <tbody>
                {analytics.recent.map((s, i) => (
                  <tr key={i}>
                    <td>{new Date(s.at).toLocaleString()}</td>
                    <td>{s.device}</td>
                    <td>{s.os}</td>
                    <td>{s.browser}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}