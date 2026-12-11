import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import QrCard from "../components/QrCard.jsx";
import { api, getErrorMessage } from "../api/axios.js";
import { QR_TYPES } from "../utils/qrContent.js";

export default function Dashboard() {
  const [qrs, setQrs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [onlyFav, setOnlyFav] = useState(false);
  const [typeFilter, setTypeFilter] = useState("");

  // reload the list when a filter changes (search waits 300 ms after typing stops)
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (onlyFav) params.favourite = "true";
        if (typeFilter) params.type = typeFilter;
        const res = await api.get("/qrs", { params });
        if (active) setQrs(res.data.qrs);
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, onlyFav, typeFilter]);

  const handleChange = (updated) => {
    setQrs((list) => {
      const next = list.map((q) => (q.id === updated.id ? updated : q));
      // when "favourites only" is on, an unstarred QR leaves the list
      return onlyFav ? next.filter((q) => q.favourite) : next;
    });
  };
  const handleDelete = (id) => setQrs((list) => list.filter((q) => q.id !== id));

  const totalScans = qrs.reduce((sum, q) => sum + (q.isDynamic ? q.scanCount : 0), 0);
  const filtering = Boolean(search.trim() || onlyFav || typeFilter);

  return (
    <div>
      <div className="dash-head">
        <div>
          <h1>My QR codes</h1>
          <p className="muted">
            {qrs.length} {qrs.length === 1 ? "code" : "codes"} shown &middot; {totalScans} total scans
          </p>
        </div>
        <Link to="/" className="btn primary">
          + New QR
        </Link>
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search by title..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search QR codes"
        />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filter by type">
          <option value="">All types</option>
          {QR_TYPES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={`btn fav-filter ${onlyFav ? "active" : ""}`}
          aria-pressed={onlyFav}
          onClick={() => setOnlyFav(!onlyFav)}
        >
          {onlyFav ? "\u2605" : "\u2606"} Favourites
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}

      {loading && qrs.length === 0 && !error && <p className="muted center-text">Loading your QR codes...</p>}

      {!loading && !error && qrs.length === 0 && (
        <div className="card empty-state">
          <h2>{filtering ? "No matches" : "No QR codes yet"}</h2>
          <p className="muted">
            {filtering
              ? "Try a different search or clear the filters."
              : "Create your first QR code and save it to see it here."}
          </p>
          {!filtering && (
            <Link to="/" className="btn primary" style={{ marginTop: 16 }}>
              Create a QR code
            </Link>
          )}
        </div>
      )}

      <div className="qr-grid">
        {qrs.map((qr) => (
          <QrCard key={qr.id} qr={qr} onChange={handleChange} onDelete={handleDelete} />
        ))}
      </div>
    </div>
  );
}