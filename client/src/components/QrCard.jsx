import { useState } from "react";
import { Link } from "react-router-dom";
import { api, getErrorMessage } from "../api/axios.js";
import MiniQr, { downloadSavedQr } from "./MiniQr.jsx";

export default function QrCard({ qr, onChange, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(qr.title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const expired = qr.expiresAt && new Date(qr.expiresAt) <= new Date();

  const update = async (changes) => {
    setBusy(true);
    setError("");
    try {
      const res = await api.patch(`/qrs/${qr.id}`, changes);
      onChange(res.data.qr);
      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveTitle = async () => {
    if (!title.trim()) {
      setError("Title cannot be empty");
      return;
    }
    if (await update({ title })) setEditing(false);
  };

  const cancelEdit = () => {
    setTitle(qr.title);
    setEditing(false);
    setError("");
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${qr.title}"? Its scan history will be deleted too.`)) return;
    setBusy(true);
    setError("");
    try {
      await api.delete(`/qrs/${qr.id}`);
      onDelete(qr.id);
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <article className="card qr-card">
      <div className="qr-card-top">
        <MiniQr value={qr.qrValue} design={qr.design} size={120} />
        <div className="qr-card-info">
          {editing ? (
            <div className="rename-row">
              <input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} aria-label="QR title" />
              <button type="button" className="btn sm primary" disabled={busy} onClick={saveTitle}>
                Save
              </button>
              <button type="button" className="btn sm" onClick={cancelEdit}>
                Cancel
              </button>
            </div>
          ) : (
            <h3 className="qr-title" title={qr.title}>
              {qr.title}
            </h3>
          )}

          <div className="chips">
            <span className="chip">{qr.type.toUpperCase()}</span>
            <span className={`chip ${qr.isDynamic ? "chip-accent" : ""}`}>{qr.isDynamic ? "Dynamic" : "Static"}</span>
            {qr.hasPassword && <span className="chip">Password</span>}
            {expired && <span className="chip chip-danger">Expired</span>}
            {qr.expiresAt && !expired && (
              <span className="chip">Expires {new Date(qr.expiresAt).toLocaleDateString()}</span>
            )}
          </div>

          <p className="muted qr-content" title={qr.content}>
            {qr.content.split("\n")[0]}
          </p>
          <p className="scan-count">
            {qr.isDynamic ? (
              <>
                <strong>{qr.scanCount}</strong> {qr.scanCount === 1 ? "scan" : "scans"}
              </>
            ) : (
              <span className="muted">Static QR (scans are not tracked)</span>
            )}
          </p>
        </div>
        <button
          type="button"
          className={`star ${qr.favourite ? "on" : ""}`}
          aria-label={qr.favourite ? "Remove from favourites" : "Add to favourites"}
          aria-pressed={qr.favourite}
          disabled={busy}
          onClick={() => update({ favourite: !qr.favourite })}
        >
          {qr.favourite ? "\u2605" : "\u2606"}
        </button>
      </div>

      {error && <p className="form-error" style={{ marginTop: 12 }}>{error}</p>}

      <div className="qr-card-actions">
        <Link to={`/qr/${qr.id}`} className="btn sm primary">
          Details
        </Link>
        <button type="button" className="btn sm" onClick={() => downloadSavedQr(qr)}>
            Download
        </button>
        <button type="button" className="btn sm" disabled={editing} onClick={() => setEditing(true)}>
          Rename
        </button>
        <button type="button" className="btn sm danger" disabled={busy} onClick={remove}>
          Delete
        </button>
      </div>
    </article>
  );
}