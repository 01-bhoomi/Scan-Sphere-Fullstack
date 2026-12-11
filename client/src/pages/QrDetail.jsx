import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AnalyticsView from "../components/AnalyticsView.jsx";
import MiniQr, { downloadSavedQr } from "../components/MiniQr.jsx";
import QrSettings from "../components/QrSettings.jsx";
import { api, getErrorMessage } from "../api/axios.js";

export default function QrDetail() {
  const { id } = useParams();
  const [qr, setQr] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0); // change it to reload the data
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const qrRes = await api.get(`/qrs/${id}`);
        if (!active) return;
        setQr(qrRes.data.qr);
        if (qrRes.data.qr.isDynamic) {
          const aRes = await api.get(`/qrs/${id}/analytics`);
          if (active) setAnalytics(aRes.data.analytics);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, tick]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(qr.qrValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // clipboard not available: the link is visible, user can copy it by hand
    }
  };

  if (loading) return <p className="muted center-text">Loading...</p>;

  if (error || !qr) {
    return (
      <div className="card empty-state">
        <h2>{error || "QR code not found"}</h2>
        <Link to="/dashboard" className="btn primary" style={{ marginTop: 16 }}>
          Back to dashboard
        </Link>
      </div>
    );
  }

  const expired = qr.expiresAt && new Date(qr.expiresAt) <= new Date();

  return (
    <div>
      <Link to="/dashboard" className="back-link">
        &larr; Back to dashboard
      </Link>

      <div className="detail-head">
        <h1>{qr.title}</h1>
        <div className="chips">
          <span className="chip">{qr.type.toUpperCase()}</span>
          <span className={`chip ${qr.isDynamic ? "chip-accent" : ""}`}>{qr.isDynamic ? "Dynamic" : "Static"}</span>
          {qr.hasPassword && <span className="chip">Password</span>}
          {expired && <span className="chip chip-danger">Expired</span>}
          {qr.expiresAt && !expired && <span className="chip">Expires {new Date(qr.expiresAt).toLocaleString()}</span>}
        </div>
      </div>

      <div className="detail-grid">
        <div>
          <div className="card detail-qr">
            <MiniQr value={qr.qrValue} design={qr.design} size={220} />
            <button type="button" className="btn primary block" onClick={() => downloadSavedQr(qr)}>
              Download PNG
            </button>
            {qr.isDynamic ? (
              <>
                <p className="muted small-label">Short link</p>
                <p className="short-link">{qr.qrValue}</p>
                <div className="qr-actions">
                  <button type="button" className="btn sm" onClick={copyLink}>
                    {copied ? "Copied" : "Copy link"}
                  </button>
                  <a href={qr.qrValue} target="_blank" rel="noreferrer" className="btn sm">
                    Test link
                  </a>
                </div>
              </>
            ) : (
              <>
                <p className="muted small-label">Content</p>
                <p className="detail-content">{qr.content}</p>
                <p className="muted" style={{ fontSize: "0.88rem" }}>
                  Static QR codes hold the content directly, so scans cannot be tracked.
                </p>
              </>
            )}
          </div>
          {qr.isDynamic && <QrSettings qr={qr} onUpdated={setQr} />}
        </div>

        <div>
          {qr.isDynamic ? (
            <>
              <div className="detail-toolbar">
                <h2>Analytics</h2>
                <button type="button" className="btn sm" onClick={() => setTick(tick + 1)}>
                  Refresh
                </button>
              </div>
              {analytics ? <AnalyticsView analytics={analytics} /> : <p className="muted">Loading analytics...</p>}
            </>
          ) : (
            <div className="card empty-state">
              <h2>No analytics for static QR codes</h2>
              <p className="muted">
                To count scans, create a URL QR code and turn on &quot;Dynamic link (trackable)&quot; while saving.
              </p>
              <Link to="/" className="btn primary" style={{ marginTop: 16 }}>
                Create a dynamic QR
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}