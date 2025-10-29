import { useState, useEffect } from 'react';
import {
    getAllPrescriptions,
    savePrescription,
    deletePrescription as deletePrescriptionDB,
    syncPrescriptions,
} from '../lib/db';
import { isOnlineModeAvailable } from '../lib/supabase';
import { initialPrescriptions } from '../data/sampleData';

export function usePrescriptions() {
    const [prescriptions, setPrescriptions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSyncing, setIsSyncing] = useState(false);

    // Load prescriptions from IndexedDB on mount
    useEffect(() => {
        async function loadPrescriptions() {
            try {
                const data = await getAllPrescriptions();
                if (data.length === 0) {
                    // If no data, seed with initial data
                    for (const prescription of initialPrescriptions) {
                        await savePrescription(prescription);
                    }
                    setPrescriptions(initialPrescriptions);
                } else {
                    setPrescriptions(data);
                }
            } catch (error) {
                console.error('Failed to load prescriptions:', error);
                setPrescriptions(initialPrescriptions);
            } finally {
                setIsLoading(false);
            }
        }
        loadPrescriptions();
    }, []);

    // Periodic sync every 30 seconds if online
    useEffect(() => {
        if (!isOnlineModeAvailable()) {
            return;
        }

        const syncInterval = setInterval(async () => {
            try {
                setIsSyncing(true);
                const result = await syncPrescriptions();
                if (result.success && (result.downloaded > 0 || result.uploaded > 0)) {
                    // Reload prescriptions if sync changed data
                    const data = await getAllPrescriptions();
                    setPrescriptions(data);
                    console.log(`🔄 Auto-sync: ${result.downloaded} downloaded, ${result.uploaded} uploaded`);
                }
            } catch (error) {
                console.warn('Auto-sync failed:', error);
            } finally {
                setIsSyncing(false);
            }
        }, 30000); // Every 30 seconds

        return () => clearInterval(syncInterval);
    }, []);

    // Add or update a prescription
    const updatePrescription = async (prescription) => {
        try {
            await savePrescription(prescription);
            setPrescriptions((prev) => {
                const existing = prev.find((p) => p.id === prescription.id);
                if (existing) {
                    return prev.map((p) => (p.id === prescription.id ? prescription : p));
                } else {
                    return [...prev, prescription];
                }
            });
        } catch (error) {
            console.error('Failed to save prescription:', error);
        }
    };

    // Delete a prescription
    const deletePrescription = async (id) => {
        try {
            await deletePrescriptionDB(id);
            setPrescriptions((prev) => prev.filter((p) => p.id !== id));
        } catch (error) {
            console.error('Failed to delete prescription:', error);
        }
    };

    return {
        prescriptions,
        isLoading,
        isSyncing,
        updatePrescription,
        deletePrescription,
    };
}
