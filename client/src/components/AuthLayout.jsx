import QrCube from "./QrCube.jsx";

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-wrap">
      <div className="auth-side">
        <QrCube />
        <h2>Create. Track. Control.</h2>
        <p className="muted">
          Smart QR codes with live scan analytics, expiry dates and password protection.
        </p>
      </div>
      <div className="card auth-card">
        <h1>{title}</h1>
        <p className="muted" style={{ marginBottom: 20 }}>
          {subtitle}
        </p>
        {children}
      </div>
    </div>
  );
}