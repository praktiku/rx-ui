import React, { useState, useEffect, useRef } from "react";
import { getSyncStatus, syncPrescriptions } from "../lib/db";

export function SyncStatusDropdown() {
  const [syncStatus, setSyncStatus] = useState({
    total: 0,
    unsynced: 0,
    synced: 0,
    lastSyncTime: null,
    isOnline: false,
    supabaseEnabled: false,
  });
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const dropdownRef = useRef(null);

  const loadSyncStatus = async () => {
    const status = await getSyncStatus();
    setSyncStatus(status);
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      await syncPrescriptions();
      await loadSyncStatus();
    } catch (error) {
      console.error("Sync error:", error);
    } finally {
      setIsSyncing(false);
    }
  };

  const formatLastSync = (timestamp) => {
    if (!timestamp) return "Belum pernah";
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Baru saja";
    if (minutes < 60) return `${minutes} menit yang lalu`;
    if (hours < 24) return `${hours} jam yang lalu`;
    return `${days} hari yang lalu`;
  };

  useEffect(() => {
    loadSyncStatus();
    const interval = setInterval(loadSyncStatus, 5000); // Update every 5 seconds
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  const getStatusIcon = () => {
    if (!syncStatus.supabaseEnabled) return "📴";
    if (!syncStatus.isOnline) return "⚠️";
    if (syncStatus.unsynced > 0) return "🔄";
    return "☁️";
  };

  return (
    <div ref={dropdownRef} style={{ position: "relative" }}>
      <button
        className="icon-btn"
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        aria-label="Status sinkronisasi"
        title="Status sinkronisasi"
        style={{ position: "relative" }}
      >
        <span style={{ fontSize: "20px" }}>{getStatusIcon()}</span>
        {syncStatus.unsynced > 0 && (
          <span
            style={{
              position: "absolute",
              top: "4px",
              right: "4px",
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              backgroundColor: "#2196f3",
            }}
          />
        )}
      </button>

      {isDropdownOpen && (
        <div
          className="sync-dropdown"
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: "0",
            backgroundColor: "#fff",
            border: "1px solid #e0e0e0",
            borderRadius: "8px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            padding: "12px",
            minWidth: "280px",
            zIndex: 1000,
          }}
        >
          <div style={{ marginBottom: "12px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginBottom: "8px",
              }}
            >
              <span style={{ fontSize: "24px" }}>{getStatusIcon()}</span>
              <div>
                <div style={{ fontWeight: "600", fontSize: "14px" }}>
                  {!syncStatus.supabaseEnabled
                    ? "Mode Offline"
                    : !syncStatus.isOnline
                    ? "Tidak Terhubung"
                    : syncStatus.unsynced > 0
                    ? "Perlu Sinkronisasi"
                    : "Tersinkronisasi"}
                </div>
                <div
                  style={{ fontSize: "12px", color: "#666", marginTop: "2px" }}
                >
                  {formatLastSync(syncStatus.lastSyncTime)}
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              borderTop: "1px solid #e0e0e0",
              paddingTop: "12px",
              marginBottom: "12px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: "8px",
                fontSize: "13px",
              }}
            >
              <span style={{ color: "#666" }}>Total Resep:</span>
              <span style={{ fontWeight: "600" }}>{syncStatus.total}</span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: "8px",
                fontSize: "13px",
              }}
            >
              <span style={{ color: "#666" }}>Tersinkronisasi:</span>
              <span style={{ fontWeight: "600", color: "#4caf50" }}>
                {syncStatus.synced}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "13px",
              }}
            >
              <span style={{ color: "#666" }}>Belum Sinkronisasi:</span>
              <span
                style={{
                  fontWeight: "600",
                  color: syncStatus.unsynced > 0 ? "#2196f3" : "#666",
                }}
              >
                {syncStatus.unsynced}
              </span>
            </div>
          </div>

          {syncStatus.supabaseEnabled && syncStatus.isOnline && (
            <button
              onClick={handleSync}
              disabled={isSyncing}
              style={{
                width: "100%",
                padding: "8px 12px",
                backgroundColor: isSyncing ? "#e0e0e0" : "#2196f3",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                fontSize: "13px",
                fontWeight: "600",
                cursor: isSyncing ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              {isSyncing ? (
                <>
                  <span className="spinner-small" />
                  Menyinkronkan...
                </>
              ) : (
                <>
                  <span>🔄</span>
                  Sinkronkan Sekarang
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
