"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft } from "lucide-react";
import styles from "@/styles/forgot-password.module.css";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/forgot-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        }
      );

      const data = await res.json();
      setMessage(data.message);
    } catch {
      setMessage("Error al enviar el correo");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.container}>
      {/* BACK BUTTON */}
      <Link href="/login" className={styles.backGlobal}>
        <ArrowLeft size={16} />
        <span>Volver</span>
      </Link>

      <div className={styles.card}>
        <h1 className={styles.title}>Recupera tu contraseña</h1>

        <p className={styles.subtitle}>
          Te enviaremos un enlace a tu correo para restablecerla
        </p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputBox}>
            <Mail size={18} />
            <input
              type="email"
              placeholder="Correo electrónico"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={styles.submitButton}
          >
            {loading ? "Enviando..." : "Enviar enlace"}
          </button>
        </form>

        {message && <div className={styles.message}>{message}</div>}
      </div>
    </main>
  );
}