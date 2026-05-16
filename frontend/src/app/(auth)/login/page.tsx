"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import Button from "@/components/ui/Button";
import styles from "@/styles/login.module.css";
import { login } from "@/libs/api/authApi";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await login({ email, password });

      if (typeof window !== "undefined") {
        localStorage.setItem("token", response.access_token);
        localStorage.setItem("role", response.role);
        window.location.href = "/";
      }
    } catch (err: any) {
      console.error("Login failed", err);
      setError("Credenciales incorrectas. Por favor, intente de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    window.location.href = `${API_URL}/auth/google`;
  };

  return (
    <main className={styles.loginContainer}>
      <Link href="/" className={styles.backButton}>
        <ArrowLeft size={20} />
        <span>Volver</span>
      </Link>

      <div className={styles.splitLayout}>
        <div className={styles.imageSection}>
          <img
            src="/images/auth-bg.png"
            alt="Seguridad Protec"
            className={styles.bgImage}
          />
          <div className={styles.logoOverlay}>
            {/* Logo would go here, using a simple placeholder or img for now */}
            <div className="text-white font-bold text-4xl">DIAJO</div>
          </div>
        </div>

        <div className={styles.formSection}>
          <div className={styles.formCard}>
            <h1 className={styles.title}>
              Bienvenido de nuevo a <span>Diajo SAC</span>
            </h1>

            <form onSubmit={handleSubmit} className={styles.authForm}>
              <div className={styles.formGroup}>
                <label htmlFor="email">CORREO ELECTRÓNICO</label>
                <div className={styles.inputWrapper}>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Ingresa tu correo electrónico"
                    required
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="password">CONTRASEÑA</label>
                <div className={styles.inputWrapper}>
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Escriba su contraseña"
                    required
                  />
                  <button
                    type="button"
                    className={styles.togglePassword}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <div className={styles.forgotPassword}>
                <Link href="/forgot-password">¿Olvidaste tu contraseña?</Link>
              </div>

              <Button
                type="submit"
                fullWidth
                color="primary"
                size="lg"
                className={styles.submitBtn}
                loading={loading}
              >
                Iniciar sesión
              </Button>

              {error && (
                <p className={styles.loginError} style={{ display: "block" }}>
                  {error}
                </p>
              )}

              <div className={styles.divider}>
                <span>O inicia sesión con</span>
              </div>

              <button
                type="button"
                className={styles.googleBtn}
                onClick={handleGoogleLogin}
              >
                <img src="/assets/google-icon.svg" alt="Google" />
                Iniciar Sesión con Google
              </button>

              <p className={styles.footerText}>
                ¿Es tu primera vez en Diajo SAC?
                <Link href="/register"> Registra tu cuenta</Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
