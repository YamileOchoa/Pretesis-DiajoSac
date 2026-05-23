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
      // 1. Try query params first
      let token = searchParams.get("token");
      let role = searchParams.get("role") ?? "client";

      // 2. Fallback to cookie
      if (!token) {
        const cookies = document.cookie.split(";");

        const authCookie = cookies.find((cookie) =>
          cookie.trim().startsWith("auth_token_temp=")
        );

        if (authCookie) {
          token = authCookie.split("=")[1];
        }
      }

      // 3. Validate token
      if (!token) {
        setError("Error: No se recibió token de autenticación.");

        setTimeout(() => {
          router.replace("/login?error=no_token");
        }, 2000);

        return;
      }

      try {
        // Save session
        localStorage.setItem("token", token);
        localStorage.setItem("role", role);

        // Clear temporary cookie
        document.cookie =
          "auth_token_temp=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";

        // Redirect
        router.replace("/");
      } catch (err) {
        console.error(err);

        setError("Error al guardar la sesión.");

        setTimeout(() => {
          router.replace("/login?error=callback_error");
        }, 2000);
      }
    };

    handleAuth();
  }, [searchParams, router]);

  return (
    <div className={styles.loaderCard}>
      {error ? (
        <div className="text-center">
          <div className="text-red-500 mb-4 text-4xl">⚠️</div>

          <h1 className="text-xl font-bold mb-2">
            Error de autenticación
          </h1>

          <p className="text-gray-600">{error}</p>
        </div>
      ) : (
        <>
          <div className={styles.spinner}></div>

          <h1>Verificando cuenta...</h1>

          <p>
            Estamos conectando con Google, un momento por favor.
          </p>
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

