// QrCodeBox.jsx: renders a QR code on a white background so cameras can scan it even in dark mode.
// Thin wrapper around qrcode.react, used by CredentialCard and ApplicationDetail.
import { QRCodeSVG } from "qrcode.react";

export default function QrCodeBox({ value, size = 160 }) {
  if (!value) return null;

  return (
    <div className="inline-block rounded-xl border border-line bg-white p-3">
      <QRCodeSVG value={value} size={size} level="M" />
    </div>
  );
}
