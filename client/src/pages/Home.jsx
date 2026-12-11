import { useMemo, useState } from "react";
import QrForm from "../components/QrForm.jsx";
import QrPreview from "../components/QrPreview.jsx";
import SaveQrPanel from "../components/SaveQrPanel.jsx";
import { DEFAULT_DESIGN, EMPTY_FIELDS, buildQrData } from "../utils/qrContent.js";

export default function Home() {
  const [type, setType] = useState("url");
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [design, setDesign] = useState(DEFAULT_DESIGN);
  const [saved, setSaved] = useState(null); // { qr, forData }

  const data = useMemo(() => buildQrData(type, fields[type]), [type, fields]);

  // after saving a dynamic QR the picture must hold the short link instead of the raw URL
  const shownData = saved && saved.forData === data ? saved.qr.qrValue : data;

  return (
    <div>
      <section className="hero-mini">
        <h1>
          QR codes that <span className="grad">do more</span>
        </h1>
        <p className="muted">
          Make a QR code in seconds, no sign-up needed. Log in to save codes, track scans and set expiry or a password.
        </p>
      </section>

      <div className="gen-grid">
        <div className="card">
          <QrForm
            type={type}
            setType={setType}
            fields={fields}
            setFields={setFields}
            design={design}
            setDesign={setDesign}
          />
        </div>
        <div className="card gen-preview">
          <QrPreview data={shownData} design={design} />
          <SaveQrPanel
            type={type}
            data={data}
            design={design}
            onSaved={(qr) => setSaved({ qr, forData: data })}
          />
        </div>
      </div>
    </div>
  );
}