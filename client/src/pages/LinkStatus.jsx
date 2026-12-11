import { Link } from "react-router-dom";
import StatusIcon from "../components/StatusIcon.jsx";

const CONTENT = {
  expired: {
    icon: "clock",
    title: "This link has expired",
    text: "The owner set an end date for this QR code and it has passed. Please ask them for a new one.",
  },
  "not-found": {
    icon: "broken",
    title: "Link not found",
    text: "This QR code does not exist, or the owner has deleted it.",
  },
};

export default function LinkStatus({ kind }) {
  const c = CONTENT[kind] || CONTENT["not-found"];
  return (
    <div className="card status-card">
      <div className="status-icon">
        <StatusIcon kind={c.icon} />
      </div>
      <h1>{c.title}</h1>
      <p className="muted">{c.text}</p>
      <div className="status-actions">
        <Link to="/" className="btn primary">
          Make your own QR code
        </Link>
      </div>
    </div>
  );
}