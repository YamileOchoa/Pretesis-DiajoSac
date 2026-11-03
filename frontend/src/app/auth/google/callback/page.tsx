"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "./callback.module.css";
import { useAuth } from "@/context/AuthContext";
import { exchangeGoogleCode } from "@/libs/api/authApi";

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const called = useRef(false);

  useEffect(() => {
    if (called.current) return;
    called.current = true;

    const code = searchParams.get("code");

    window.history.replaceState({}, "", window.location.pathname);

    if (!code) {
      setError("No se recibió el código de autenticación.");
      setTimeout(() => router.replace("/login?error=google_auth_failed"), 2000);
      return;
    }

    exchangeGoogleCode(code)
      .then((data) => {
        login(data.access_token, data.role);
        router.replace("/");
      })
      .catch((err) => {
        console.error(err);
        setError("No se pudo iniciar sesión con Google.");
        setTimeout(
          () => router.replace("/login?error=google_auth_failed"),
          2000,
        );
      });
  }, [searchParams, router, login]);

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
      <React.Suspense
        fallback={
          <div className={styles.loaderCard}>
            <div className={styles.spinner}></div>
          </div>
        }
      >
        <CallbackHandler />
      </React.Suspense>
    </main>
  );
}
