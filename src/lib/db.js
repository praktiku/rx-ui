/**
 * Unified Database Layer
 * Handles both Supabase (online) and IndexedDB (offline) with automatic sync
 * Supports user-specific data with Supabase Auth
 */

import { openDB } from "idb";
import { supabase, isOnline, isOnlineModeAvailable } from "./supabase";

const DB_NAME = "RxDB";
const DB_VERSION = 2; // Increment for sync metadata
const STORE_NAME = "prescriptions";
const SYNC_STORE = "sync_metadata";

// Initialize IndexedDB
export async function initDB() {
    return openDB(DB_NAME, DB_VERSION, {
        upgrade(db) {
            // Prescriptions store
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
                store.createIndex("updated_at", "updated_at");
                store.createIndex("synced", "synced");
                store.createIndex("user_id", "user_id"); // For multi-user support
            }

            // Sync metadata store
            if (!db.objectStoreNames.contains(SYNC_STORE)) {
                db.createObjectStore(SYNC_STORE, { keyPath: "key" });
            }
        },
    });
}

// Helper: Get sync metadata
async function getSyncMeta(key) {
    const db = await initDB();
    return db.get(SYNC_STORE, key);
}

// Helper: Set sync metadata
async function setSyncMeta(key, value) {
    const db = await initDB();
    return db.put(SYNC_STORE, { key, value, timestamp: new Date().toISOString() });
}

// Helper: Mark prescription as synced/unsynced
async function markSynced(id, synced = true) {
    const db = await initDB();
    const prescription = await db.get(STORE_NAME, id);
    if (prescription) {
        prescription.synced = synced;
        prescription.updated_at = new Date().toISOString();
        await db.put(STORE_NAME, prescription);
    }
}

/**
 * Sync prescriptions from Supabase to IndexedDB (download)
 */
async function syncFromSupabase() {
    if (!isOnline() || !isOnlineModeAvailable()) {
        console.log("⚠️ Offline or Supabase not available, skipping sync from server");
        return { success: false, message: "Offline mode" };
    }

    try {
        const lastSync = await getSyncMeta("last_sync_from_supabase");
        const lastSyncTime = lastSync?.value || "1970-01-01T00:00:00.000Z";

        // Fetch prescriptions updated since last sync
        const { data, error } = await supabase
            .from("prescriptions")
            .select("*")
            .gte("updated_at", lastSyncTime)
            .order("updated_at", { ascending: true });

        if (error) {
            // If table doesn't exist, just skip sync silently
            if (error.code === 'PGRST204' || error.code === 'PGRST205') {
                console.warn("⚠️ Prescriptions table not found in Supabase. Continuing in offline-only mode.");
                return { success: false, message: "Table not found", skipSync: true };
            }
            throw error;
        }

        // Save to IndexedDB
        const db = await initDB();
        const tx = db.transaction(STORE_NAME, "readwrite");

        for (const prescription of data || []) {
            prescription.synced = true;
            await tx.store.put(prescription);
        }

        await tx.done;

        // Update last sync time
        await setSyncMeta("last_sync_from_supabase", new Date().toISOString());

        console.log(`✅ Synced ${data?.length || 0} prescriptions from Supabase`);
        return { success: true, count: data?.length || 0 };
    } catch (error) {
        console.error("❌ Sync from Supabase failed:", error);
        return { success: false, error: error.message };
    }
}

/**
 * Sync prescriptions from IndexedDB to Supabase (upload)
 */
async function syncToSupabase() {
    if (!isOnline() || !isOnlineModeAvailable()) {
        console.log("⚠️ Offline or Supabase not available, skipping sync to server");
        return { success: false, message: "Offline mode" };
    }

    try {
        const db = await initDB();
        const prescriptions = await db.getAll(STORE_NAME);

        // Find unsynced prescriptions
        const unsynced = prescriptions.filter((p) => !p.synced);

        if (unsynced.length === 0) {
            console.log("✅ All prescriptions already synced");
            return { success: true, count: 0 };
        }

        // Add default user_id to each prescription
        const prescriptionsWithUserId = unsynced.map(p => ({
            ...p,
            user_id: p.user_id || 'user@rx-ui.app', // Use default user_id for TOTP-only auth
        }));

        // Upsert to Supabase
        const { error } = await supabase.from("prescriptions").upsert(prescriptionsWithUserId, {
            onConflict: "id",
        });

        if (error) {
            // If table doesn't exist, just skip sync silently
            if (error.code === 'PGRST204' || error.code === 'PGRST205') {
                console.warn("⚠️ Prescriptions table not found in Supabase. Continuing in offline-only mode.");
                return { success: false, message: "Table not found", skipSync: true };
            }
            throw error;
        }

        // Mark as synced in IndexedDB and update with user_id
        for (let i = 0; i < unsynced.length; i++) {
            const prescription = unsynced[i];
            prescription.user_id = prescriptionsWithUserId[i].user_id;
            prescription.synced = true;
            await db.put(STORE_NAME, prescription);
        }

        console.log(`✅ Synced ${unsynced.length} prescriptions to Supabase`);
        return { success: true, count: unsynced.length };
    } catch (error) {
        console.error("❌ Sync to Supabase failed:", error);
        return { success: false, error: error.message };
    }
}

/**
 * Bi-directional sync: download then upload
 */
export async function syncPrescriptions() {
    if (!isOnline() || !isOnlineModeAvailable()) {
        return { success: false, message: "Offline mode - no sync available" };
    }

    console.log("🔄 Starting bi-directional sync...");

    // First download from Supabase
    const downloadResult = await syncFromSupabase();

    // If table doesn't exist, skip upload too
    if (downloadResult.skipSync) {
        return {
            success: false,
            message: "Supabase table not configured - running in offline-only mode",
            downloaded: 0,
            uploaded: 0,
        };
    }

    // Then upload to Supabase
    const uploadResult = await syncToSupabase();

    return {
        success: downloadResult.success && uploadResult.success,
        downloaded: downloadResult.count || 0,
        uploaded: uploadResult.count || 0,
    };
}

/**
 * Get all prescriptions (prioritize online if available)
 */
export async function getAllPrescriptions() {
    // Always load from IndexedDB (cache-first strategy)
    const db = await initDB();
    const localPrescriptions = await db.getAll(STORE_NAME);

    // Background sync from Supabase if online
    if (isOnline() && isOnlineModeAvailable()) {
        syncFromSupabase().catch((err) =>
            console.warn("Background sync failed:", err)
        );
    }

    return localPrescriptions;
}

/**
 * Get a single prescription by ID
 */
export async function getPrescription(id) {
    const db = await initDB();
    return db.get(STORE_NAME, id);
}

/**
 * Add or update a prescription
 */
export async function savePrescription(prescription) {
    const db = await initDB();

    // Add metadata
    prescription.updated_at = new Date().toISOString();
    prescription.synced = false; // Mark as unsynced

    // Save to IndexedDB
    await db.put(STORE_NAME, prescription);

    // Try to sync to Supabase immediately if online
    if (isOnline() && isOnlineModeAvailable()) {
        try {
            const { error } = await supabase
                .from("prescriptions")
                .upsert([prescription], { onConflict: "id" });

            if (!error) {
                await markSynced(prescription.id, true);
                console.log(`✅ Prescription ${prescription.id} synced to Supabase`);
            } else {
                console.warn("⚠️ Failed to sync immediately, will retry later");
            }
        } catch (error) {
            console.warn("⚠️ Sync failed:", error.message);
        }
    }

    return prescription;
}

/**
 * Delete a prescription
 */
export async function deletePrescription(id) {
    const db = await initDB();

    // Delete from IndexedDB
    await db.delete(STORE_NAME, id);

    // Delete from Supabase if online
    if (isOnline() && isOnlineModeAvailable()) {
        try {
            const { error } = await supabase
                .from("prescriptions")
                .delete()
                .eq("id", id);

            if (error) {
                console.warn("⚠️ Failed to delete from Supabase:", error.message);
            } else {
                console.log(`✅ Prescription ${id} deleted from Supabase`);
            }
        } catch (error) {
            console.warn("⚠️ Delete from Supabase failed:", error.message);
        }
    }
}

/**
 * Clear all prescriptions (use with caution!)
 */
export async function clearAllPrescriptions() {
    const db = await initDB();
    await db.clear(STORE_NAME);

    // Clear from Supabase if online (optional - usually not needed)
    if (isOnline() && isOnlineModeAvailable()) {
        console.warn("⚠️ clearAllPrescriptions does not clear Supabase data");
    }
}

/**
 * Get sync status
 */
export async function getSyncStatus() {
    const db = await initDB();
    const prescriptions = await db.getAll(STORE_NAME);
    const unsynced = prescriptions.filter((p) => !p.synced);

    const lastSync = await getSyncMeta("last_sync_from_supabase");

    return {
        total: prescriptions.length,
        unsynced: unsynced.length,
        synced: prescriptions.length - unsynced.length,
        lastSyncTime: lastSync?.timestamp || null,
        isOnline: isOnline(),
        supabaseEnabled: isOnlineModeAvailable(),
    };
}
