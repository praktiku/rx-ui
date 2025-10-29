import React, { useState } from "react";
import { verifyUserTOTP } from "../lib/auth";

export default function Login({ onSuccess }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    // Validate input
    if (code.length !== 6 || !/^\d+$/.test(code)) {
      setError("Kode harus 6 digit angka");
      setIsLoading(false);
      return;
    }

    // Verify TOTP
    const result = await verifyUserTOTP(code);

    if (result.success) {
      // Mark as logged in
      localStorage.setItem("totp_logged_in", "true");
      onSuccess();
    } else {
      setError(result.error || "Kode tidak valid atau sudah kadaluwarsa");
      setCode("");
    }

    setIsLoading(false);
  };

  return (
    <div className="app">
      <div className="screen">
        <div className="login-container">
          <div className="login-card">
            <div className="login-header">
              <div className="brand-large">ALODOKTER</div>
              <div className="login-subtitle">Sistem Resep Digital</div>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Kode Autentikasi</label>
                <input
                  type="text"
                  className="form-input form-input-large"
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  maxLength="6"
                  autoFocus
                  disabled={isLoading}
                />
                <div className="form-hint">
                  Masukkan 6 digit kode dari aplikasi authenticator Anda
                </div>
              </div>

              {error && <div className="error-message">⚠️ {error}</div>}

              <button
                type="submit"
                className="btn btn-primary btn-large"
                disabled={isLoading || code.length !== 6}
              >
                {isLoading ? "Memverifikasi..." : "Masuk"}
              </button>
            </form>

            <div className="login-footer">
              <div className="login-help">
                <strong>Tips:</strong> Buka aplikasi Google Authenticator,
                Microsoft Authenticator, atau Authy untuk mendapatkan kode.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
