import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import StatusIcon from "../components/StatusIcon.jsx";
import { api, getErrorMessage } from "../api/axios.js";

export default function Unlock() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api.post(`/public/unlock/${encodeURIComponent(code)}`, { password });
      const url = res.data.url;
      if (!/^https?:\/\//i.test(url)) {
        setError("This link points to an invalid address.");
        setBusy(false);
        return;
      }
      window.location.replace(url);
    } catch (err) {
      const status = err.response && err.response.status;
      if (status === 410) {
        navigate("/link/expired", { replace: true });
        return;
      }
      if (status === 404) {
        navigate("/link/not-found", { replace: true });
        return;
      }
      setError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="card status-card">
      <div className="status-icon">
        <StatusIcon kind="lock" />
      </div>
      <h1>Password required</h1>
      <p className="muted" style={{ marginBottom: 20 }}>
        This link is protected. Enter the password to continue.
      </p>
      <form onSubmit={handleSubmit} className="unlock-form">
        <div className="field">
          <label htmlFor="unlock-pass" className="sr-only">
            Password
          </label>
          <input
            id="unlock-pass"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            autoComplete="off"
            autoFocus
            required
          />
        </div>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn primary block" disabled={busy || !password}>
          {busy ? "Checking..." : "Unlock link"}
        </button>
      </form>
    </div>
  );
}