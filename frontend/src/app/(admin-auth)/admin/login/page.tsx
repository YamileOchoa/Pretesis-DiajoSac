"use client";

import React, { useState, useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";
import styles from "./admin-login.module.css";
import { loginAdmin, isAuthenticated } from "@/libs/api/admin/adminAuthApi";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (isAuthenticated()) {
      window.location.href = "/admin";
    }
  }, []);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError("");

    if (!username || !password) {
      setError("Por favor ingrese usuario y contraseña");
      return;
    }

    setLoading(true);

    try {
      await loginAdmin(username, password);
      if (typeof window !== "undefined") {
        window.location.href = "/admin";
      }
    } catch (err: any) {
      setError(err.message || "Credenciales incorrectas");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSubmit();
    }
  };

  if (!mounted) return null;

  return (
    <div className={styles.loginWrapper}>
      <div className={styles.loginCard}>
        {/* LADO IZQUIERDO */}
        <div className={styles.loginLeft}>
          <div className={styles.loginLogo}>
            <img src="/images/logo-login.png" alt="Diajo SAC" />
          </div>

          <h1 className={styles.loginTitle}>Bienvenid@! Admin</h1>
          <p className={styles.loginSubtitle}>
            Ingrese sus credenciales para continuar.
          </p>

          {error && (
            <div className={styles.errorMsg}>
              {error}
            </div>
          )}

          <div className={styles.formGroup}>
            <label htmlFor="username">Usuario :</label>
            <input
              type="text"
              id="username"
              placeholder="Ingrese su usuario"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password">Contraseña :</label>
            <div className={styles.passwordWrapper}>
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                placeholder="••••••••••••••••"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <button
                type="button"
                className={styles.togglePass}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <button
            className={styles.loginBtn}
            onClick={handleSubmit}
            disabled={loading}
          >
            <span>{loading ? "Cargando..." : "INICIAR SESIÓN"}</span>
          </button>
        </div>

        {/* LADO DERECHO */}
        <div className={styles.loginRight}>
          <img
            src="/images/admin-login.png"
            alt="Equipos de Seguridad Industrial"
            className={styles.loginImage}
          />
        </div>
      </div>
    </div>
  );
}
