import { useEffect, useRef } from "react";
import QRCodeStyling from "qr-code-styling";

// same look as the generator, but built from a saved QR
export const buildQrOptions = (value, design, size) => {
  const dotStyle = design.dotStyle || "square";
  const cornerStyle = design.cornerStyle || "square";
  return {
    width: size,
    height: size,
    type: "canvas",
    data: value,
    margin: Math.round(size * 0.1),
    qrOptions: { errorCorrectionLevel: design.errorCorrection },
    dotsOptions: { color: design.fgColor, type: dotStyle },
    backgroundOptions: { color: design.bgColor },
    cornersSquareOptions: { color: design.fgColor, type: cornerStyle },
    cornersDotOptions: { color: design.fgColor, type: cornerStyle === "square" ? "square" : "dot" },
  };
};

// downloads the saved QR as a PNG at its saved size
export function downloadSavedQr(qr) {
  const big = new QRCodeStyling(buildQrOptions(qr.qrValue, qr.design, qr.design.size));
  const name = qr.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "qr-code";
  big.download({ name, extension: "png" });
}

export default function MiniQr({ value, design, size = 130 }) {
  const boxRef = useRef(null);
  const qrRef = useRef(null);

  useEffect(() => {
    const options = buildQrOptions(value, design, size);
    if (!qrRef.current) {
      qrRef.current = new QRCodeStyling(options);
      qrRef.current.append(boxRef.current);
    } else {
      qrRef.current.update(options);
    }
  }, [value, design.fgColor, design.bgColor, design.errorCorrection, design.dotStyle, design.cornerStyle, size]);

  return <div ref={boxRef} className="mini-qr" style={{ width: size, height: size }} />;
}