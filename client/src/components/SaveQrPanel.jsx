import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getErrorMessage } from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import { QR_TYPES } from "../utils/qrContent.js";

export default function SaveQrPanel({ type, data, design, onSaved }) {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [dynamic, setDynamic] = useState(false);
  const [expiresAt, setExpiresAt] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(null);

  // when the QR content changes, the old "saved" message is no longer true
  useEffect(() => {
    setSaved(null);
    setError("");
  }, [data]);

  if (!user) {
    return (
      <div className="save-panel">
        <h3>Want to save this QR?</h3>
        <p className="muted" style={{ marginBottom: 12 }}>
          Log in to keep your QR codes, track scans, and add expiry or a password.
        </p>
        <div className="qr-actions">
          <Link to="/login" className="btn sm">
            Log in
          </Link>
          <Link to="/signup" className="btn primary sm">
            Sign up
          </Link>
        </div>
      </div>
    );
  }

  const isDynamic = type === "url" && dynamic;

  const handleSave = async () => {
    setError("");
    setSaved(null);
    if (isDynamic && expiresAt && new Date(expiresAt) <= new Date()) {
      setError("Expiry must be a time in the future");
      return;
    }
    if (isDynamic && password && password.length < 4) {
      setError("Link password must be at least 4 characters");
      return;
    }
    setBusy(true);
    try {
      const label = QR_TYPES.find((t) => t.id === type).label;
      const payload = {
        title: title.trim() || `${label} QR`,
        type,
        content: data,
        isDynamic,
        design: {
          fgColor: design.fgColor,
          bgColor: design.bgColor,
          size: design.size,
          errorCorrection: design.errorCorrection,
          dotStyle: design.dotStyle,
          cornerStyle: design.cornerStyle,
        },
      };
      if (isDynamic && expiresAt) payload.expiresAt = new Date(expiresAt).toISOString();
      if (isDynamic && password) payload.password = password;

      const res = await api.post("/qrs", payload);
      setSaved(res.data.qr);
      onSaved(res.data.qr);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="save-panel">
      <h3>Save to my account</h3>

      <div className="field">
        <label htmlFor="s-title">Title</label>
        <input
          id="s-title"
          value={title}
          maxLength={80}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. My portfolio link"
        />
      </div>

      {type === "url" ? (
        <label className="check-row" htmlFor="s-dyn">
          <input id="s-dyn" type="checkbox" checked={dynamic} onChange={(e) => setDynamic(e.target.checked)} />
          <span>
            <strong>Dynamic link (trackable)</strong>
            <span className="muted block-text">
              QR holds a short link. You can count scans, and set expiry or a password.
            </span>
          </span>
        </label>
      ) : (
        <p className="muted" style={{ marginBottom: 14, fontSize: "0.9rem" }}>
          Only URL QR codes can be dynamic. This one will be saved as a normal (static) QR.
        </p>
      )}

      {isDynamic && (
        <>
          <div className="field">
            <label htmlFor="s-exp">Expires on (optional)</label>
            <input id="s-exp" type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="s-pass">Link password (optional)</label>
            <input
              id="s-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 4 characters"
              autoComplete="new-password"
            />
          </div>
        </>
      )}

      {error && <p className="form-error">{error}</p>}

      <button type="button" className="btn primary block" disabled={busy || !data} onClick={handleSave}>
        {busy ? "Saving..." : "Save QR"}
      </button>
      {!data && <p className="muted" style={{ marginTop: 8, fontSize: "0.88rem" }}>Fill in the details first.</p>}

      {saved && (
        <div className="success-box">
          <strong>Saved!</strong>
          {saved.isDynamic ? (
            <>
              <p>
                The QR above now holds your short link. <strong>Download it now</strong> to get the trackable version.
              </p>
              <p className="short-link">{saved.qrValue}</p>
              <a href={saved.qrValue} target="_blank" rel="noreferrer" className="btn sm">
                Test the short link
              </a>
            </>
          ) : (
            <p>Your QR code is saved in your account.</p>
          )}
        </div>
      )}
    </div>
  );
}