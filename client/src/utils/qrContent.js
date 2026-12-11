export const QR_TYPES = [
  { id: "url", label: "URL" },
  { id: "text", label: "Text" },
  { id: "wifi", label: "WiFi" },
  { id: "email", label: "Email" },
  { id: "phone", label: "Phone" },
  { id: "contact", label: "Contact" },
  { id: "upi", label: "UPI" },
];

export const EMPTY_FIELDS = {
  url: { url: "" },
  text: { text: "" },
  wifi: { ssid: "", password: "", encryption: "WPA" },
  email: { to: "", subject: "", body: "" },
  phone: { number: "" },
  contact: { name: "", phone: "", email: "", org: "" },
  upi: { vpa: "", name: "", amount: "", note: "" },
};

export const DEFAULT_DESIGN = {
  fgColor: "#0b1220",
  bgColor: "#ffffff",
  size: 512,
  errorCorrection: "M",
  logo: "",
  dotStyle: "square",
  cornerStyle: "square",
};

export const DOT_STYLES = [
  { id: "square", label: "Square" },
  { id: "rounded", label: "Rounded" },
  { id: "dots", label: "Dots" },
  { id: "classy", label: "Classy" },
  { id: "extra-rounded", label: "Extra rounded" },
];

export const CORNER_STYLES = [
  { id: "square", label: "Square" },
  { id: "extra-rounded", label: "Rounded" },
  { id: "dot", label: "Circle" },
];

// one-click colour themes (all have strong contrast, so they scan well)
export const COLOR_PRESETS = [
  { name: "Classic", fg: "#0b1220", bg: "#ffffff" },
  { name: "Ocean", fg: "#0369a1", bg: "#f0f9ff" },
  { name: "Forest", fg: "#166534", bg: "#f0fdf4" },
  { name: "Sunset", fg: "#c2410c", bg: "#fff7ed" },
  { name: "Royal", fg: "#4338ca", bg: "#eef2ff" },
  { name: "Rose", fg: "#be123c", bg: "#fff1f2" },
];

const emailRegex = /^\S+@\S+\.\S+$/;
const wifiEscape = (s) => String(s).replace(/([\\;,:"])/g, "\\$1");
const vcardEscape = (s) => String(s).replace(/([\\,;])/g, "\\$1").replace(/\r?\n/g, "\\n");

// Turns the form fields into the text that goes inside the QR.
// Returns "" while the required fields are not filled yet.
export function buildQrData(type, f) {
  switch (type) {
    case "url": {
      const v = f.url.trim();
      if (!v) return "";
      return /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
    }
    case "text":
      return f.text.trim() ? f.text : "";
    case "wifi": {
      if (!f.ssid.trim()) return "";
      if (f.encryption === "nopass") return `WIFI:T:nopass;S:${wifiEscape(f.ssid)};;`;
      if (!f.password) return "";
      return `WIFI:T:${f.encryption};S:${wifiEscape(f.ssid)};P:${wifiEscape(f.password)};;`;
    }
    case "email": {
      const to = f.to.trim();
      if (!emailRegex.test(to)) return "";
      const params = [];
      if (f.subject.trim()) params.push(`subject=${encodeURIComponent(f.subject.trim())}`);
      if (f.body.trim()) params.push(`body=${encodeURIComponent(f.body.trim())}`);
      return `mailto:${to}${params.length ? `?${params.join("&")}` : ""}`;
    }
    case "phone": {
      const n = f.number.replace(/\s+/g, "");
      return n.length >= 5 ? `tel:${n}` : "";
    }
    case "contact": {
      const name = f.name.trim();
      if (!name) return "";
      const parts = name.split(/\s+/);
      const first = parts[0];
      const last = parts.slice(1).join(" ");
      const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${vcardEscape(last)};${vcardEscape(first)};;;`, `FN:${vcardEscape(name)}`];
      if (f.org.trim()) lines.push(`ORG:${vcardEscape(f.org.trim())}`);
      if (f.phone.trim()) lines.push(`TEL:${f.phone.replace(/\s+/g, "")}`);
      if (f.email.trim()) lines.push(`EMAIL:${f.email.trim()}`);
      lines.push("END:VCARD");
      return lines.join("\n");
    }
    case "upi": {
      const vpa = f.vpa.trim();
      if (!vpa.includes("@")) return "";
      const params = [`pa=${vpa}`];
      if (f.name.trim()) params.push(`pn=${encodeURIComponent(f.name.trim())}`);
      const amount = Number(f.amount);
      if (f.amount && amount > 0) params.push(`am=${amount}`);
      if (f.note.trim()) params.push(`tn=${encodeURIComponent(f.note.trim())}`);
      params.push("cu=INR");
      return `upi://pay?${params.join("&")}`;
    }
    default:
      return "";
  }
}

// contrast between two hex colours (1 = same, 21 = black on white)
const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function contrastRatio(hexA, hexB) {
  const a = luminance(hexA);
  const b = luminance(hexB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export const isInverted = (fg, bg) => luminance(fg) > luminance(bg);