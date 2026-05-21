"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Button from "@/components/ui/Button";
import styles from "@/styles/register.module.css";
import { register } from "@/libs/api/authApi";

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (formData.password !== formData.confirm) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setLoading(true);

    const parts = formData.fullName.trim().split(" ");
    const first_name = parts[0] || "";
    const last_name = parts.slice(1).join(" ") || "";

    try {
      const response = await register({
        first_name,
        last_name,
        email: formData.email,
        password: formData.password,
      });

      if (typeof window !== "undefined") {
        localStorage.setItem("token", response.access_token);
        localStorage.setItem("role", response.role);
        window.location.href = "/";
      }
    } catch (err: any) {
      console.error("Registration failed", err);
      const data = err?.response?.data;

      let message = "Error al registrarse";
      if (typeof data?.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data?.detail)) {
        message = data.detail.map((e: any) => e.msg).join(", ");
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.registerContainer}>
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
            <div className="text-white font-bold text-4xl">DIAJO</div>
          </div>
        </div>

        <div className={styles.formSection}>
          <div className={styles.formCard}>
            <h1 className={styles.title}>Crea tu cuenta - Diajo SAC</h1>
            <p className={styles.subtitle}>
              Registrate para acceder a equipos de protección industrial de alta
              protección
            </p>

            <form onSubmit={handleSubmit} className={styles.authForm}>
              <div className={styles.formGroup}>
                <label htmlFor="fullName">NOMBRE COMPLETO</label>
                <div className={styles.inputWrapper}>
                  <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Ej. Juan Perez"
                    required
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="email">CORREO ELECTRÓNICO</label>
                <div className={styles.inputWrapper}>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="ejemplo@email.com"
                    required
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="phone">CELULAR</label>
                <div className={styles.inputWrapper}>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="999999999"
                    pattern="[0-9]{9}"
                    maxLength={9}
                    inputMode="numeric"
                    required
                  />
                </div>
              </div>

              <div className={styles.row}>
                <div className={`${styles.formGroup} ${styles.flex1}`}>
                  <label htmlFor="password">CONTRASEÑA</label>
                  <div className={styles.inputWrapper}>
                    <input
                      type="password"
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="**********"
                      required
                    />
                  </div>
                </div>
                <div className={`${styles.formGroup} ${styles.flex1}`}>
                  <label htmlFor="confirm">CONFIRMAR</label>
                  <div className={styles.inputWrapper}>
                    <input
                      type="password"
                      id="confirm"
                      name="confirm"
                      value={formData.confirm}
                      onChange={handleChange}
                      placeholder="**********"
                      required
                    />
                  </div>
                </div>
              </div>
              <p className={styles.helperText}>
                Minimo 8 caracteres, una mayúscula y un número
              </p>

              <Button
                type="submit"
                fullWidth
                color="primary"
                size="lg"
                className={styles.submitBtn}
                loading={loading}
              >
                Registrarme
              </Button>

              {error && (
                <p className={styles.errorMessage} style={{ display: "block" }}>
                  {error}
                </p>
              )}

              <p className={styles.footerText}>
                ¿Ya tienes una cuenta? <Link href="/login">Inicia sesión</Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
