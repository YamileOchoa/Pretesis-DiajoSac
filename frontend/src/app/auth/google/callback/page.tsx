"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "./callback.module.css";

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleAuth = () => {
      const token = searchParams.get("token");
      const role = searchParams.get("role");

      if (!token) {
        setError("Error: No se recibió token de autenticación.");
        setTimeout(() => {
          window.location.href = "/login?error=no_token";
        }, 2000);
        return;
      }

      try {
        localStorage.setItem("token", token);
        localStorage.setItem("role", role ?? "client");
        
        // Use window.location to force a full refresh, so the navbar updates with the token
        window.location.replace("/");
      } catch (err) {
        setError("Error al guardar la sesión.");
        setTimeout(() => {
          window.location.href = "/login?error=callback_error";
        }, 2000);
      }
    };

    handleAuth();
  }, [searchParams]);

  return (
    <div className={styles.loaderCard}>
      {error ? (
        <div className="text-center">
          <div className="text-red-500 mb-4 text-4xl">⚠️</div>
          <h1 className="text-xl font-bold mb-2">Error de autenticación</h1>
          <p className="text-gray-600">{error}</p>
        </div>
      ) : (
        <>
          <div className={styles.spinner}></div>
          <h1>Verificando cuenta...</h1>
          <p>Estamos conectando con Google, un momento por favor.</p>
        </>
      )}
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <main className={styles.callbackContainer}>
      <React.Suspense fallback={<div className={styles.loaderCard}><div className={styles.spinner}></div></div>}>
        <CallbackHandler />
      </React.Suspense>
    </main>
  );
}
