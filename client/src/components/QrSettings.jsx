import { useEffect, useState } from "react";
import { api, getErrorMessage } from "../api/axios.js";

const pad = (n) => String(n).padStart(2, "0");
const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// edit destination, expiry and password of a dynamic QR
export default function QrSettings({ qr, onUpdated }) {
  const [url, setUrl] = useState(qr.content);
  const [expiry, setExpiry] = useState(toLocalInput(qr.expiresAt));
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    setUrl(qr.content);
    setExpiry(toLocalInput(qr.expiresAt));
  }, [qr.content, qr.expiresAt]);

  const save = async (changes, message) => {
    setBusy(true);
    setError("");
    setOk("");
    try {
      const res = await api.patch(`/qrs/${qr.id}`, changes);
      onUpdated(res.data.qr);
      setPassword("");
      setOk(message);
      setTimeout(() => setOk(""), 3000);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const saveExpiry = () => {
    if (!expiry) {
      setError("Pick a date and time first");
      return;
    }
    save({ expiresAt: new Date(expiry).toISOString() }, "Expiry updated");
  };

  return (
    <div className="card settings-card">
      <h3>Link settings</h3>
      <p className="muted" style={{ marginBottom: 16, fontSize: "0.9rem" }}>
        The QR image stays the same. You can change where it leads, anytime.
      </p>

      <div className="field">
        <label htmlFor="e-url">Destination URL</label>
        <div className="inline-row">
          <input id="e-url" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button type="button" className="btn sm" disabled={busy || url === qr.content} onClick={() => save({ content: url }, "Destination updated")}>
            Save
          </button>
        </div>
      </div>

      <div className="field">
        <label htmlFor="e-exp">Expires on</label>
        <div className="inline-row">
          <input id="e-exp" type="datetime-local" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
          <button type="button" className="btn sm" disabled={busy} onClick={saveExpiry}>
            Set
          </button>
          {qr.expiresAt && (
            <button type="button" className="btn sm" disabled={busy} onClick={() => save({ expiresAt: null }, "Expiry removed")}>
              Remove
            </button>
          )}
        </div>
      </div>

      <div className="field">
        <label htmlFor="e-pass">Link password {qr.hasPassword && <span className="chip chip-accent">On</span>}</label>
        <div className="inline-row">
          <input
            id="e-pass"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={qr.hasPassword ? "Enter a new password to change it" : "At least 4 characters"}
            autoComplete="new-password"
          />
          <button
            type="button"
            className="btn sm"
            disabled={busy || !password}
            onClick={() => save({ password }, qr.hasPassword ? "Password changed" : "Password set")}
          >
            {qr.hasPassword ? "Change" : "Set"}
          </button>
          {qr.hasPassword && (
            <button type="button" className="btn sm" disabled={busy} onClick={() => save({ password: null }, "Password removed")}>
              Remove
            </button>
          )}
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}
      {ok && <p className="ok-text">{ok}</p>}
    </div>
  );
}