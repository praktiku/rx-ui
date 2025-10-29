/**
 * Supabase Client Configuration
 * Provides online database connectivity with fallback to offline mode
 */

import { createClient } from '@supabase/supabase-js';

// Supabase configuration from environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if Supabase is configured
export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey);

// Create Supabase client (only if configured)
export const supabase = isSupabaseConfigured
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
            persistSession: false, // We manage auth with TOTP
        },
        db: {
            schema: 'public',
        },
        global: {
            headers: {
                'X-Client-Info': 'rx-ui@1.0.0',
            },
        },
    })
    : null;

/**
 * Check if online and Supabase is available
 */
export function isOnline() {
    return navigator.onLine;
}

/**
 * Check if online mode is available (Supabase configured + online)
 */
export function isOnlineModeAvailable() {
    return isSupabaseConfigured && isOnline();
}

/**
 * Test Supabase connection
 */
export async function testSupabaseConnection() {
    if (!isSupabaseConfigured) {
        return {
            success: false,
            message: 'Supabase not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env',
            mode: 'offline-only',
        };
    }

    if (!isOnline()) {
        return {
            success: false,
            message: 'No internet connection',
            mode: 'offline',
        };
    }

    try {
        // Try a simple query to test connection
        const { error } = await supabase.from('prescriptions').select('count', { count: 'exact', head: true });

        if (error) {
            // Check if it's a "table not found" error
            if (error.code === 'PGRST204' || error.code === 'PGRST205' || error.message?.includes('could not find') || error.message?.includes('does not exist')) {
                console.warn('⚠️ Supabase configured but prescriptions table not created yet. Running in offline-only mode.');
                console.log('💡 To enable sync, create the prescriptions table in Supabase');
                return {
                    success: false,
                    message: 'Prescriptions table not found in Supabase',
                    error: error,
                    mode: 'offline-only',
                };
            }

            return {
                success: false,
                message: `Supabase connection failed: ${error.message}`,
                error: error,
                mode: 'offline',
            };
        }

        return {
            success: true,
            message: 'Supabase connection successful',
            mode: 'online',
        };
    } catch (error) {
        return {
            success: false,
            message: `Supabase connection error: ${error.message}`,
            error: error,
            mode: 'offline',
        };
    }
}

/**
 * Get connection status for UI display
 */
export async function getConnectionStatus() {
    const online = isOnline();
    const configured = isSupabaseConfigured;

    if (!configured) {
        return {
            status: 'offline-only',
            message: 'Running in offline-only mode',
            color: 'gray',
            icon: '💾',
        };
    }

    if (!online) {
        return {
            status: 'offline',
            message: 'No internet connection',
            color: 'orange',
            icon: '📴',
        };
    }

    // Test actual connection
    const testResult = await testSupabaseConnection();

    if (testResult.success) {
        return {
            status: 'online',
            message: 'Connected to cloud',
            color: 'green',
            icon: '🌐',
        };
    }

    return {
        status: 'error',
        message: 'Connection error',
        color: 'red',
        icon: '⚠️',
    };
}

/**
 * Listen for online/offline events
 */
export function setupOnlineListeners(onStatusChange) {
    const handleOnline = async () => {
        console.log('🌐 Connection restored');
        const status = await getConnectionStatus();
        onStatusChange?.(status);
    };

    const handleOffline = async () => {
        console.log('📴 Connection lost');
        const status = await getConnectionStatus();
        onStatusChange?.(status);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Return cleanup function
    return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
    };
}

// Log configuration status on module load
if (isSupabaseConfigured) {
    console.log('✅ Supabase configured - Online/Offline mode enabled');
    testSupabaseConnection().then((result) => {
        if (result.success) {
            console.log('✅ Supabase connection test successful');
        } else {
            console.warn('⚠️ Supabase configured but connection failed:', result.message);
        }
    });
} else {
    console.log('💾 Supabase not configured - Running in offline-only mode');
    console.log('💡 To enable online sync, add Supabase credentials to .env file');
}
