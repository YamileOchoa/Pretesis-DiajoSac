"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  fallbackUrl?: string;
}

/**
 * Wraps protected pages. Redirects to login if user is not authenticated.
 * Usage: wrap in a layout.tsx for any route group that requires auth.
 */
export default function ProtectedRoute({
  children,
  fallbackUrl = "/login",
}: ProtectedRouteProps) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // Wait for auth context to mount and read localStorage
    const timer = setTimeout(() => {
      setChecked(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (checked && !isAuthenticated) {
      router.replace(fallbackUrl);
    }
  }, [checked, isAuthenticated, router, fallbackUrl]);

  // Show nothing while checking auth
  if (!checked || !isAuthenticated) {
    return (
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "60vh",
      }}>
        <div style={{
          width: "2.5rem",
          height: "2.5rem",
          border: "3px solid #e5e7eb",
          borderTopColor: "#01b051",
          borderRadius: "50%",
          animation: "spin 0.8s linear infinite",
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return <>{children}</>;
}
