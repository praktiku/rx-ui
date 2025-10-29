/**
 * Authentication Module
 * Supabase Auth + TOTP (stored in user metadata)
 * - Supabase Auth: User identity and session management
 * - TOTP: Two-factor authentication stored in Supabase user metadata
 * - No local storage: All auth data centralized in Supabase
 */

import * as OTPAuth from 'otpauth';
import { supabase, isSupabaseConfigured } from './supabase';

// Re-export for convenience
export { isSupabaseConfigured };

// ============================================
// Supabase Auth Functions
// ============================================

/**
 * Sign up with email and password
 */
export async function signUp(email, password) {
    if (!isSupabaseConfigured) {
        return {
            success: false,
            error: 'Supabase not configured. Running in offline-only mode.',
        };
    }

    try {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
        });

        if (error) throw error;

        return {
            success: true,
            user: data.user,
            session: data.session,
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
        };
    }
}

/**
 * Sign in with email and password
 */
export async function signIn(email, password) {
    if (!isSupabaseConfigured) {
        return {
            success: false,
            error: 'Supabase not configured. Running in offline-only mode.',
        };
    }

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) throw error;

        return {
            success: true,
            user: data.user,
            session: data.session,
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
        };
    }
}

/**
 * Sign out
 */
export async function signOut() {
    // Clear localStorage login flag
    localStorage.removeItem('totp_logged_in');

    if (!isSupabaseConfigured) {
        return { success: true };
    }

    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;

        return { success: true };
    } catch (error) {
        return {
            success: true, // Still clear local session even if Supabase fails
            warning: error.message,
        };
    }
}

/**
 * Get current session
 */
export async function getSession() {
    if (!isSupabaseConfigured) {
        return null;
    }

    const { data } = await supabase.auth.getSession();
    return data.session;
}

/**
 * Get current user
 */
export async function getCurrentUser() {
    if (!isSupabaseConfigured) {
        return null;
    }

    const { data } = await supabase.auth.getUser();
    return data.user;
}

/**
 * Check if user is authenticated (TOTP verified)
 */
export async function isAuthenticated() {
    // For TOTP-only auth, check localStorage session marker
    const totpLoggedIn = localStorage.getItem('totp_logged_in');
    return totpLoggedIn === 'true';
}

// ============================================
// TOTP Functions (2FA stored in Supabase)
// ============================================

/**
 * Generate TOTP Secret and Configuration
 */
export function generateTOTPSecret() {
    const secret = new OTPAuth.Secret({ size: 20 });

    return {
        secret: secret.base32,
        uri: null, // Will be set when user info is provided
    };
}

/**
 * Create TOTP URI for QR Code
 */
export function createTOTPUri(secret, userEmail = 'user@rx-ui.app', issuer = 'Rx-UI') {
    const totp = new OTPAuth.TOTP({
        issuer: issuer,
        label: userEmail,
        algorithm: 'SHA1',
        digits: 6,
        period: 30,
        secret: OTPAuth.Secret.fromBase32(secret),
    });

    return totp.toString();
}

/**
 * Verify TOTP Token
 */
export function verifyTOTP(token, secret) {
    try {
        const totp = new OTPAuth.TOTP({
            algorithm: 'SHA1',
            digits: 6,
            period: 30,
            secret: OTPAuth.Secret.fromBase32(secret),
        });

        // Verify with ±1 window (allows 30 seconds before/after)
        const delta = totp.validate({ token, window: 1 });

        return delta !== null;
    } catch (error) {
        console.error('TOTP verification error:', error);
        return false;
    }
}

/**
 * Save TOTP secret to Supabase totp_secrets table
 */
export async function saveTOTPSecret(secret, email = 'user@rx-ui.app') {
    if (!isSupabaseConfigured) {
        return {
            success: false,
            error: 'Supabase not configured. TOTP requires Supabase.',
        };
    }

    try {
        const { error } = await supabase
            .from('totp_secrets')
            .upsert({
                user_email: email,
                secret: secret,
                updated_at: new Date().toISOString(),
            }, {
                onConflict: 'user_email'
            });

        if (error) throw error;

        return { success: true };
    } catch (error) {
        console.error('Failed to save TOTP secret:', error);
        return {
            success: false,
            error: error.message || 'Failed to save TOTP secret',
        };
    }
}

/**
 * Get TOTP secret from Supabase only
 */
export async function getTOTPSecret(email = 'user@rx-ui.app') {
    if (!isSupabaseConfigured) {
        return null;
    }

    try {
        const { data, error } = await supabase
            .from('totp_secrets')
            .select('secret')
            .eq('user_email', email)
            .single();

        if (error) throw error;

        return data?.secret || null;
    } catch (error) {
        console.error('Failed to get TOTP secret from Supabase:', error);
        return null;
    }
}

/**
 * Check if user has TOTP enabled
 */
export async function isTOTPEnabled(email = 'user@rx-ui.app') {
    if (!isSupabaseConfigured) {
        return false;
    }

    try {
        const { data, error } = await supabase
            .from('totp_secrets')
            .select('secret')
            .eq('user_email', email)
            .single();

        return !error && !!data?.secret;
    } catch {
        return false;
    }
}

/**
 * Disable TOTP for user
 */
export async function disableTOTP() {
    if (!isSupabaseConfigured) {
        return {
            success: false,
            error: 'Supabase not configured',
        };
    }

    try {
        const { data, error } = await supabase.auth.updateUser({
            data: {
                totp_secret: null,
                totp_enabled: false,
            },
        });

        if (error) throw error;

        return {
            success: true,
            user: data.user,
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
        };
    }
}

/**
 * Verify TOTP for current user
 */
export async function verifyUserTOTP(token, email = 'user@rx-ui.app') {
    const secret = await getTOTPSecret(email);
    if (!secret) {
        return {
            success: false,
            error: 'TOTP not set up for this user',
        };
    }

    const isValid = verifyTOTP(token, secret);
    return {
        success: isValid,
        error: isValid ? null : 'Invalid TOTP code',
    };
}
