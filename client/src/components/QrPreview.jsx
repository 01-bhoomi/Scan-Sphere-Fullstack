import { useEffect, useRef, useState } from "react";
import QRCodeStyling from "qr-code-styling";

const buildOptions = (data, design) => ({
  width: design.size,
  height: design.size,
  type: "canvas",
  data,
  margin: Math.round(design.size * 0.1),
  image: design.logo || undefined,
  qrOptions: { errorCorrectionLevel: design.logo ? "H" : design.errorCorrection },
  dotsOptions: { color: design.fgColor, type: design.dotStyle || "square" },
  backgroundOptions: { color: design.bgColor },
  cornersSquareOptions: { color: design.fgColor, type: design.cornerStyle || "square" },
  cornersDotOptions: { color: design.fgColor, type: (design.cornerStyle || "square") === "square" ? "square" : "dot" },
  imageOptions: { crossOrigin: "anonymous", margin: 6, imageSize: 0.3, hideBackgroundDots: true },
});

export default function QrPreview({ data, design }) {
  const boxRef = useRef(null);
  const qrRef = useRef(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!data) return;
    const options = buildOptions(data, design);
    if (!qrRef.current) {
      qrRef.current = new QRCodeStyling(options);
      qrRef.current.append(boxRef.current);
    } else {
      qrRef.current.update(options);
    }
  }, [data, design]);

  const flash = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(""), 2500);
  };

  const download = (extension) => {
    if (!qrRef.current) return;
    qrRef.current.download({ name: "scan-sphere-qr", extension });
  };

  const copy = async () => {
    if (!qrRef.current) return;
    try {
      const blob = await qrRef.current.getRawData("png");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      flash("Copied to clipboard");
    } catch (err) {
      flash("Copy is not supported here. Use Download.");
    }
  };

  return (
    <div>
      <div className="qr-stage">
        {/* always mounted, so the QR library keeps its place; hidden while empty */}
        <div ref={boxRef} className="qr-box" style={{ display: data ? "block" : "none" }} />
        {!data && (
          <div className="qr-empty">
            <div className="qr-empty-grid" aria-hidden="true" />
            <p className="muted">Fill in the details and your QR code appears here instantly.</p>
          </div>
        )}
      </div>
      <div className="qr-actions">
        <button type="button" className="btn primary" disabled={!data} onClick={() => download("png")}>
          Download PNG
        </button>
        <button type="button" className="btn" disabled={!data} onClick={() => download("svg")}>
          Download SVG
        </button>
        <button type="button" className="btn" disabled={!data} onClick={copy}>
          Copy
        </button>
      </div>
      <p className="muted qr-msg" aria-live="polite">
        {message}
      </p>
    </div>
  );
}