import { useState, useEffect } from "react";
import { RouterProvider } from "@tanstack/react-router";
import { router } from "./router";
import {
  isAuthenticated,
  isTOTPEnabled,
  isSupabaseConfigured,
} from "./lib/auth";
import Login from "./components/Login";
import TOTPSetup from "./components/TOTPSetup";
import ConnectionStatus from "./components/ConnectionStatus";

export default function App() {
  const [authState, setAuthState] = useState({
    isLoading: true,
    isAuthenticated: false,
    totpEnabled: false,
  });

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    // If Supabase not configured, skip auth flow
    if (!isSupabaseConfigured) {
      setAuthState({
        isLoading: false,
        isAuthenticated: true, // Allow offline-only mode
        totpEnabled: true, // Skip TOTP in offline mode
      });
      return;
    }

    const authenticated = await isAuthenticated();
    const totpEnabled = await isTOTPEnabled();

    setAuthState({
      isLoading: false,
      isAuthenticated: authenticated,
      totpEnabled: totpEnabled,
    });
  };

  const handleLoginSuccess = () => {
    checkAuth(); // Refresh auth state
  };

  const handleSetupComplete = () => {
    checkAuth(); // Refresh auth state
  };

  if (authState.isLoading) {
    return (
      <div className="screen">
        <div style={{ padding: "20px", textAlign: "center" }}>
          <div>Memuat...</div>
        </div>
      </div>
    );
  }

  // Show TOTP setup for first-time users (no TOTP configured yet)
  if (!authState.totpEnabled) {
    return <TOTPSetup onComplete={handleSetupComplete} />;
  }

  // Show login if TOTP is configured but user not authenticated
  if (!authState.isAuthenticated) {
    return <Login onSuccess={handleLoginSuccess} />;
  }

  // Show main app with connection status indicator
  return (
    <>
      <RouterProvider router={router} />
      <ConnectionStatus />
    </>
  );
}
