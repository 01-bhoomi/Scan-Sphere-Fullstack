import { useState } from "react";
import { COLOR_PRESETS, CORNER_STYLES, DOT_STYLES, QR_TYPES, contrastRatio, isInverted } from "../utils/qrContent.js";
export default function QrForm({ type, setType, fields, setFields, design, setDesign }) {
  const f = fields[type];
  const [logoError, setLogoError] = useState("");

  const setField = (key, value) => setFields({ ...fields, [type]: { ...f, [key]: value } });
  const setD = (key, value) => setDesign({ ...design, [key]: value });

  const onLogo = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    setLogoError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setLogoError("Please choose an image file");
      return;
    }
    if (file.size > 300 * 1024) {
      setLogoError("Logo must be under 300 KB (keeps the page fast)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setD("logo", reader.result);
    reader.readAsDataURL(file);
  };

  const lowContrast = contrastRatio(design.fgColor, design.bgColor) < 3;
  const inverted = isInverted(design.fgColor, design.bgColor);

  return (
    <div>
      <div className="tabs" role="tablist">
        {QR_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={type === t.id}
            className={`tab ${type === t.id ? "active" : ""}`}
            onClick={() => setType(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {type === "url" && (
        <div className="field">
          <label htmlFor="f-url">Website link</label>
          <input id="f-url" value={f.url} onChange={(e) => setField("url", e.target.value)} placeholder="https://example.com" />
        </div>
      )}

      {type === "text" && (
        <div className="field">
          <label htmlFor="f-text">Your text</label>
          <textarea id="f-text" rows={4} value={f.text} onChange={(e) => setField("text", e.target.value)} placeholder="Type anything..." />
        </div>
      )}

      {type === "wifi" && (
        <>
          <div className="field">
            <label htmlFor="f-ssid">Network name (SSID)</label>
            <input id="f-ssid" value={f.ssid} onChange={(e) => setField("ssid", e.target.value)} placeholder="MyHomeWiFi" />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="f-enc">Security</label>
              <select id="f-enc" value={f.encryption} onChange={(e) => setField("encryption", e.target.value)}>
                <option value="WPA">WPA / WPA2</option>
                <option value="WEP">WEP</option>
                <option value="nopass">No password</option>
              </select>
            </div>
            {f.encryption !== "nopass" && (
              <div className="field">
                <label htmlFor="f-wpass">Password</label>
                <input id="f-wpass" value={f.password} onChange={(e) => setField("password", e.target.value)} placeholder="WiFi password" />
              </div>
            )}
          </div>
        </>
      )}

      {type === "email" && (
        <>
          <div className="field">
            <label htmlFor="f-to">Send to</label>
            <input id="f-to" type="email" value={f.to} onChange={(e) => setField("to", e.target.value)} placeholder="hello@example.com" />
          </div>
          <div className="field">
            <label htmlFor="f-sub">Subject (optional)</label>
            <input id="f-sub" value={f.subject} onChange={(e) => setField("subject", e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="f-body">Message (optional)</label>
            <textarea id="f-body" rows={3} value={f.body} onChange={(e) => setField("body", e.target.value)} />
          </div>
        </>
      )}

      {type === "phone" && (
        <div className="field">
          <label htmlFor="f-num">Phone number</label>
          <input id="f-num" value={f.number} onChange={(e) => setField("number", e.target.value)} placeholder="+91 98765 43210" />
        </div>
      )}

      {type === "contact" && (
        <>
          <div className="field">
            <label htmlFor="f-cname">Full name</label>
            <input id="f-cname" value={f.name} onChange={(e) => setField("name", e.target.value)} placeholder="Bhoomi Singh" />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="f-cphone">Phone</label>
              <input id="f-cphone" value={f.phone} onChange={(e) => setField("phone", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="f-cemail">Email</label>
              <input id="f-cemail" type="email" value={f.email} onChange={(e) => setField("email", e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="f-corg">Company (optional)</label>
            <input id="f-corg" value={f.org} onChange={(e) => setField("org", e.target.value)} />
          </div>
        </>
      )}

      {type === "upi" && (
        <>
          <div className="field">
            <label htmlFor="f-vpa">UPI ID</label>
            <input id="f-vpa" value={f.vpa} onChange={(e) => setField("vpa", e.target.value)} placeholder="name@bank" />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="f-uname">Payee name (optional)</label>
              <input id="f-uname" value={f.name} onChange={(e) => setField("name", e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="f-amt">Amount in INR (optional)</label>
              <input id="f-amt" type="number" min="0" value={f.amount} onChange={(e) => setField("amount", e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="f-note">Note (optional)</label>
            <input id="f-note" value={f.note} onChange={(e) => setField("note", e.target.value)} />
          </div>
        </>
      )}

      <h3 className="section-title">Customize</h3>

      <div className="field">
        <label>Colour themes</label>
        <div className="presets">
          {COLOR_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              className={`preset ${design.fgColor === p.fg && design.bgColor === p.bg ? "active" : ""}`}
              title={p.name}
              aria-label={`${p.name} colour theme`}
              onClick={() => setDesign({ ...design, fgColor: p.fg, bgColor: p.bg })}
              style={{ background: p.bg, borderColor: p.fg }}
            >
              <span style={{ background: p.fg }} />
            </button>
          ))}
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label htmlFor="c-dot">Dot style</label>
          <select id="c-dot" value={design.dotStyle || "square"} onChange={(e) => setD("dotStyle", e.target.value)}>
            {DOT_STYLES.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="c-corner">Corner style</label>
          <select id="c-corner" value={design.cornerStyle || "square"} onChange={(e) => setD("cornerStyle", e.target.value)}>
            {CORNER_STYLES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="c-fg">QR colour</label>
          <input id="c-fg" type="color" value={design.fgColor} onChange={(e) => setD("fgColor", e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="c-bg">Background</label>
          <input id="c-bg" type="color" value={design.bgColor} onChange={(e) => setD("bgColor", e.target.value)} />
        </div>
      </div>
      {(lowContrast || inverted) && (
        <p className="form-warn">
          {lowContrast
            ? "These colours are too close. Phones may not be able to scan this QR."
            : "Light QR on a dark background does not scan on some phones. Test it before printing."}
        </p>
      )}
      <div className="field-row">
        <div className="field">
          <label htmlFor="c-size">Download size</label>
          <select id="c-size" value={design.size} onChange={(e) => setD("size", Number(e.target.value))}>
            <option value={256}>256 px (small)</option>
            <option value={512}>512 px (medium)</option>
            <option value={1000}>1000 px (print)</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="c-ec">Error correction</label>
          <select
            id="c-ec"
            value={design.logo ? "H" : design.errorCorrection}
            disabled={Boolean(design.logo)}
            onChange={(e) => setD("errorCorrection", e.target.value)}
          >
            <option value="L">Low (7%)</option>
            <option value="M">Medium (15%)</option>
            <option value="Q">Quartile (25%)</option>
            <option value="H">High (30%)</option>
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="c-logo">Centre logo (optional)</label>
        <input id="c-logo" type="file" accept="image/*" onChange={onLogo} />
        {design.logo && (
          <div className="logo-row">
            <img src={design.logo} alt="Logo preview" width="36" height="36" />
            <span className="muted">Error correction is set to High automatically.</span>
            <button type="button" className="btn sm" onClick={() => setD("logo", "")}>
              Remove
            </button>
          </div>
        )}
        {logoError && <p className="error-text">{logoError}</p>}
      </div>
    </div>
  );
}