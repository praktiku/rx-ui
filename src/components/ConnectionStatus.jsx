import React, { useState, useEffect, useCallback } from "react";
import {
  isOnline,
  isOnlineModeAvailable,
  setupOnlineListeners,
} from "../lib/supabase";
import { getSyncStatus, syncPrescriptions } from "../lib/db";

export default function ConnectionStatus() {
  const [online, setOnline] = useState(isOnline());
  const [syncStatus, setSyncStatus] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  // Load sync status
  const loadSyncStatus = useCallback(async () => {
    try {
      const status = await getSyncStatus();
      setSyncStatus(status);
    } catch (error) {
      console.error("Failed to load sync status:", error);
    }
  }, []);

  // Handle sync when connection is established
  const handleSync = useCallback(async () => {
    if (!online || !isOnlineModeAvailable()) {
      return;
    }

    setSyncing(true);
    try {
      const result = await syncPrescriptions();
      console.log("Sync result:", result);
      await loadSyncStatus();
    } catch (error) {
      console.error("Sync failed:", error);
    } finally {
      setSyncing(false);
    }
  }, [online, loadSyncStatus]);

  // Monitor connection status
  useEffect(() => {
    const cleanup = setupOnlineListeners(async (status) => {
      setOnline(status.status === "online");

      // Auto-sync when coming online
      if (status.status === "online" && isOnlineModeAvailable()) {
        handleSync();
      }
    });

    return cleanup;
  }, [handleSync]);

  // Load sync status periodically
  useEffect(() => {
    loadSyncStatus();
    const interval = setInterval(loadSyncStatus, 30000); // Update every 30s
    return () => clearInterval(interval);
  }, [loadSyncStatus]);

  const getStatusClass = () => {
    if (syncing) return "connection-syncing";
    return online ? "connection-online" : "connection-offline";
  };

  const getStatusText = () => {
    if (syncing) return "Menyinkronkan...";
    return online ? "Online" : "Offline";
  };

  // Don't show if Supabase is not configured
  if (!isOnlineModeAvailable()) {
    return null;
  }

  return (
    <div
      className={`connection-status-indicator ${getStatusClass()}`}
      onClick={() => setShowDetails(!showDetails)}
      role="button"
      tabIndex={0}
      title={
        showDetails ? "Klik untuk menyembunyikan detail" : "Klik untuk detail"
      }
    >
      <div className={`connection-status-dot ${getStatusClass()}`} />
      <span>{getStatusText()}</span>

      {showDetails && syncStatus && (
        <span className="connection-sync-info">
          ({syncStatus.synced}/{syncStatus.total} tersinkron
          {syncStatus.unsynced > 0 && `, ${syncStatus.unsynced} pending`})
        </span>
      )}

      {online && !syncing && syncStatus?.unsynced > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleSync();
          }}
          style={{
            marginLeft: "8px",
            fontSize: "14px",
            background: "none",
            border: "none",
            cursor: "pointer",
          }}
          title="Sinkronkan sekarang"
        >
          ↻
        </button>
      )}
    </div>
  );
}
