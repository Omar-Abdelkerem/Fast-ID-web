// QrScannerBox.jsx: opens the device camera to scan a credential QR code and stops the camera on exit.
// Thin wrapper around html5-qrcode, used by the public Verify page.
import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { useLanguage } from "../context/LanguageContext";

const scannerElementId = "fastid-qr-scanner-region";

export default function QrScannerBox({ onScan }) {
  const { t } = useLanguage();
  const [isScanning, setIsScanning] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const scannerRef = useRef(null);

  async function stopCamera() {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
      } catch {
        // Ignore if the scanner was already stopped.
      }
      scannerRef.current = null;
    }
    setIsScanning(false);
  }

  async function handleStartClick() {
    setErrorMessage("");
    setIsScanning(true);
    try {
      const scanner = new Html5Qrcode(scannerElementId);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          await stopCamera();
          onScan(decodedText);
        }
      );
    } catch {
      setIsScanning(false);
      setErrorMessage(t("verify.scanError"));
    }
  }

  // Always close the camera if the user leaves this page.
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="space-y-3">
      <div id={scannerElementId} className={isScanning ? "overflow-hidden rounded-xl border border-line" : "hidden"} />
      {errorMessage ? <p role="alert" className="field-error">{errorMessage}</p> : null}
      {isScanning ? (
        <button type="button" onClick={stopCamera} className="btn-secondary btn-sm">
          {t("verify.stopScan")}
        </button>
      ) : (
        <button type="button" onClick={handleStartClick} className="btn-secondary btn-sm">
          {t("verify.startScan")}
        </button>
      )}
    </div>
  );
}
