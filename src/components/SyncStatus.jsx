/**
 * SyncStatus Component
 * Displays online/offline status and provides manual sync button
 */

import { useState, useEffect } from "react";
import { getConnectionStatus, setupOnlineListeners } from "../lib/supabase";
import { syncPrescriptions, getSyncStatus } from "../lib/db";

export function SyncStatus() {
  const [connectionStatus, setConnectionStatus] = useState(null);
  const [syncStatus, setSyncStatus] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncResult, setLastSyncResult] = useState(null);

  // Load initial status
  useEffect(() => {
    async function loadStatus() {
      const connStatus = await getConnectionStatus();
      setConnectionStatus(connStatus);

      const syncStat = await getSyncStatus();
      setSyncStatus(syncStat);
    }
    loadStatus();

    // Setup online/offline listeners
    const cleanup = setupOnlineListeners(async (status) => {
      setConnectionStatus(status);
      const syncStat = await getSyncStatus();
      setSyncStatus(syncStat);
    });

    return cleanup;
  }, []);

  // Handle manual sync
  const handleSync = async () => {
    if (!connectionStatus || connectionStatus.status !== "online") {
      return;
    }

    setIsSyncing(true);
    setLastSyncResult(null);

    try {
      const result = await syncPrescriptions();
      setLastSyncResult(result);

      // Refresh sync status
      const syncStat = await getSyncStatus();
      setSyncStatus(syncStat);

      // Auto-hide success message after 3 seconds
      if (result.success) {
        setTimeout(() => setLastSyncResult(null), 3000);
      }
    } catch (error) {
      setLastSyncResult({
        success: false,
        error: error.message,
      });
    } finally {
      setIsSyncing(false);
    }
  };

  if (!connectionStatus || !syncStatus) {
    return null;
  }

  const isOfflineOnly = connectionStatus.status === "offline-only";
  const canSync = connectionStatus.status === "online" && !isSyncing;
  const hasUnsyncedData = syncStatus.unsynced > 0;

  return (
    <div className="sync-status">
      <div className="sync-status-header">
        <div className="connection-indicator">
          <span
            className={`status-dot status-${connectionStatus.status}`}
          ></span>
          <span className="status-text">{connectionStatus.message}</span>
        </div>

        {!isOfflineOnly && (
          <button
            className={`btn-sync ${isSyncing ? "syncing" : ""} ${
              !canSync ? "disabled" : ""
            }`}
            onClick={handleSync}
            disabled={!canSync}
            title={canSync ? "Sync now" : "Cannot sync offline"}
          >
            {isSyncing ? "🔄" : "↻"}
          </button>
        )}
      </div>

      {/* Sync Statistics */}
      {!isOfflineOnly && (
        <div className="sync-stats">
          <div className="sync-stat">
            <span className="stat-label">Total:</span>
            <span className="stat-value">{syncStatus.total}</span>
          </div>
          <div className="sync-stat">
            <span className="stat-label">Synced:</span>
            <span className="stat-value">{syncStatus.synced}</span>
          </div>
          {hasUnsyncedData && (
            <div className="sync-stat warning">
              <span className="stat-label">Pending:</span>
              <span className="stat-value">{syncStatus.unsynced}</span>
            </div>
          )}
        </div>
      )}

      {/* Last Sync Result */}
      {lastSyncResult && (
        <div
          className={`sync-result ${
            lastSyncResult.success ? "success" : "error"
          }`}
        >
          {lastSyncResult.success ? (
            <>
              ✓ Synced {lastSyncResult.downloaded} down,{" "}
              {lastSyncResult.uploaded} up
            </>
          ) : (
            <>
              ⚠️ Sync failed: {lastSyncResult.message || lastSyncResult.error}
            </>
          )}
        </div>
      )}

      {/* Last Sync Time */}
      {syncStatus.lastSyncTime && (
        <div className="last-sync-time">
          Last sync: {new Date(syncStatus.lastSyncTime).toLocaleTimeString()}
        </div>
      )}
    </div>
  );
}
