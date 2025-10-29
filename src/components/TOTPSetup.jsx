import React, { useState, useEffect } from "react";
import QRCode from "qrcode";
import {
  generateTOTPSecret,
  createTOTPUri,
  verifyTOTP,
  saveTOTPSecret,
} from "../lib/auth";

export default function TOTPSetup({ onComplete }) {
  const [secret, setSecret] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [error, setError] = useState("");
  const [step, setStep] = useState(1); // 1: Show QR, 2: Verify

  useEffect(() => {
    const initSetup = async () => {
      // Generate TOTP secret
      const { secret: newSecret } = generateTOTPSecret();
      const email = "user@rx-ui.app";
      const newUri = createTOTPUri(newSecret, email);

      setSecret(newSecret);

      // Generate QR Code
      QRCode.toDataURL(newUri, {
        width: 250,
        margin: 2,
        color: {
          dark: "#1b1d21",
          light: "#ffffff",
        },
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error("QR Code generation error:", err));
    };

    initSetup();
  }, []);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");

    if (verificationCode.length !== 6) {
      setError("Kode harus 6 digit");
      return;
    }

    // Verify TOTP code locally
    const isValid = verifyTOTP(verificationCode, secret);

    if (isValid) {
      // Save TOTP secret to Supabase
      const result = await saveTOTPSecret(secret, "user@rx-ui.app");

      if (!result.success) {
        setError(result.error || "Gagal menyimpan TOTP secret");
        return;
      }

      onComplete();
    } else {
      setError("Kode tidak valid. Pastikan waktu perangkat Anda sudah benar.");
      setVerificationCode("");
    }
  };

  const copySecret = () => {
    navigator.clipboard.writeText(secret);
    alert("Secret key berhasil disalin!");
  };

  return (
    <div className="app">
      <div className="screen">
        <div className="setup-container">
          <div className="setup-card">
            <div className="setup-header">
              <div className="brand-large">🔐 Setup Autentikasi</div>
              <div className="setup-subtitle">
                Lindungi akses sistem resep Anda dengan TOTP
              </div>
            </div>

            {step === 1 && (
              <div className="setup-content">
                <div className="setup-step">
                  <div className="step-number">1</div>
                  <div className="step-content">
                    <h3>Instal Aplikasi Authenticator</h3>
                    <p>Download salah satu aplikasi berikut:</p>
                    <ul className="app-list">
                      <li>Google Authenticator</li>
                      <li>Microsoft Authenticator</li>
                      <li>Authy</li>
                      <li>2FAS</li>
                    </ul>
                  </div>
                </div>

                <div className="setup-step">
                  <div className="step-number">2</div>
                  <div className="step-content">
                    <h3>Scan QR Code</h3>
                    {qrDataUrl && (
                      <div className="qr-container">
                        <img
                          src={qrDataUrl}
                          alt="QR Code"
                          className="qr-code"
                        />
                      </div>
                    )}
                    <p className="text-center muted">
                      Atau masukkan kode ini secara manual:
                    </p>
                    <div className="secret-box">
                      <code className="secret-code">{secret}</code>
                      <button
                        type="button"
                        className="btn-copy"
                        onClick={copySecret}
                        title="Salin secret key"
                      >
                        📋
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  className="btn btn-primary btn-large"
                  onClick={() => setStep(2)}
                >
                  Lanjut ke Verifikasi
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="setup-content">
                <div className="setup-step">
                  <div className="step-number">3</div>
                  <div className="step-content">
                    <h3>Verifikasi Setup</h3>
                    <p>
                      Masukkan 6 digit kode dari aplikasi authenticator Anda:
                    </p>

                    <form onSubmit={handleVerify}>
                      <input
                        type="text"
                        className="form-input form-input-large"
                        value={verificationCode}
                        onChange={(e) =>
                          setVerificationCode(
                            e.target.value.replace(/\D/g, "").slice(0, 6)
                          )
                        }
                        placeholder="000000"
                        maxLength="6"
                        autoFocus
                      />

                      {error && <div className="error-message">⚠️ {error}</div>}

                      <button
                        type="submit"
                        className="btn btn-primary btn-large"
                        disabled={verificationCode.length !== 6}
                      >
                        Verifikasi & Aktifkan
                      </button>

                      <button
                        type="button"
                        className="btn btn-secondary btn-large"
                        onClick={() => setStep(1)}
                        style={{ marginTop: "8px" }}
                      >
                        Kembali
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
