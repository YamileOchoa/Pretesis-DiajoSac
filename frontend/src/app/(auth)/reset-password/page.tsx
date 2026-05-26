"use client";

import React, { useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import styles from "@/styles/reset-password.module.css";
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
} from "lucide-react";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  // 🔥 REGLAS PASSWORD (frontend UX)
  const passwordRules = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
  };

  const isPasswordValid =
    passwordRules.length &&
    passwordRules.uppercase &&
    passwordRules.number;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setMessage("");
    setStatus("idle");

    if (!token) {
      setStatus("error");
      setMessage("Token inválido o expirado");
      return;
    }

    if (!isPasswordValid) {
      setStatus("error");
      setMessage("La contraseña no cumple los requisitos");
      return;
    }

    if (password !== confirm) {
      setStatus("error");
      setMessage("Las contraseñas no coinciden");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/reset-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            new_password: password,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setMessage(data.detail || "Error al cambiar contraseña");
        return;
      }

      setStatus("success");
      setMessage("Contraseña actualizada correctamente");

      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch {
      setStatus("error");
      setMessage("Error de conexión");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.container}>
      <div className={styles.card}>

        {/* ICONO HEADER */}
        <div className={styles.iconBox}>
          {status === "success" ? (
            <CheckCircle size={42} color="#01b051" />
          ) : status === "error" ? (
            <XCircle size={42} color="#e11d48" />
          ) : (
            <Lock size={42} color="#01b051" />
          )}
        </div>

        <h1 className={styles.title}>Nueva contraseña</h1>

        <form onSubmit={handleSubmit} className={styles.form}>

          {/* PASSWORD */}
          <div className={styles.inputBox}>
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Nueva contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button
              type="button"
              className={styles.eyeButton}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {/* 🔥 PASSWORD RULES */}
          <div className={styles.rules}>
            <div className={styles.rule}>
              {passwordRules.length ? (
                <CheckCircle size={16} color="#01b051" />
              ) : (
                <XCircle size={16} color="#9ca3af" />
              )}
              <span>Mínimo 8 caracteres</span>
            </div>

            <div className={styles.rule}>
              {passwordRules.uppercase ? (
                <CheckCircle size={16} color="#01b051" />
              ) : (
                <XCircle size={16} color="#9ca3af" />
              )}
              <span>Al menos una mayúscula</span>
            </div>

            <div className={styles.rule}>
              {passwordRules.number ? (
                <CheckCircle size={16} color="#01b051" />
              ) : (
                <XCircle size={16} color="#9ca3af" />
              )}
              <span>Al menos un número</span>
            </div>
          </div>

          {/* CONFIRM PASSWORD */}
          <div className={styles.inputBox}>
            <input
              type={showConfirm ? "text" : "password"}
              placeholder="Confirmar contraseña"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />

            <button
              type="button"
              className={styles.eyeButton}
              onClick={() => setShowConfirm(!showConfirm)}
            >
              {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {/* BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className={styles.submitButton}
          >
            {loading ? "Actualizando..." : "Cambiar contraseña"}
          </button>
        </form>

        {/* MESSAGE */}
        {message && (
          <div
            className={`${styles.message} ${
              status === "error"
                ? styles.error
                : status === "success"
                ? styles.success
                : ""
            }`}
          >
            {message}
          </div>
        )}
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <React.Suspense fallback={
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
        <div className="w-10 h-10 border-4 border-[#01b051]/20 border-t-[#01b051] rounded-full animate-spin"></div>
      </div>
    }>
      <ResetPasswordForm />
    </React.Suspense>
  );
}