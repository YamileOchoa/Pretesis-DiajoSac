"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, AlertCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import styles from "@/styles/(auth)/register.module.css";
import { register } from "@/libs/api/authApi";
import { useRouter } from "next/navigation";

const cleanErrorMessage = (msg: string) => {
  let cleaned = msg.replace(/^Value error,?\s*/i, "");
  if (cleaned.includes("last_name no puede estar vacío") || cleaned.includes("first_name no puede estar vacío") || cleaned.includes("Input should be a valid string")) {
    return "Por favor ingresa tus nombres y apellidos.";
  }
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
};

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (fieldErrors[e.target.name]) {
      setFieldErrors({ ...fieldErrors, [e.target.name]: "" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    if (formData.password !== formData.confirm) {
      setFieldErrors({ confirm: "Las contraseñas no coinciden" });
      return;
    }

    setLoading(true);

    const parts = formData.fullName.trim().split(" ");
    const first_name = parts[0] || "";
    const last_name = parts.slice(1).join(" ") || "";

    try {
      await register({
        first_name,
        last_name,
        email: formData.email,
        password: formData.password,
      });

      // Redirect to login after successful registration
      router.push("/login?registered=true");
    } catch (err: any) {
      console.error("Registration failed", err);
      const data = err?.response?.data;

      if (data?.detail) {
        if (typeof data.detail === "string") {
          setError(data.detail);
        } else if (Array.isArray(data.detail)) {
          const newFieldErrors: Record<string, string> = {};
          let generalError = "";
          data.detail.forEach((errItem: any) => {
            const loc = errItem.loc;
            let msg = cleanErrorMessage(errItem.msg);
            if (loc && loc.length > 1) {
              let field = loc[loc.length - 1];
              // Map backend fields to frontend fields
              if (field === "first_name" || field === "last_name") field = "fullName";
              newFieldErrors[field] = msg;
            } else {
              generalError += msg + " ";
            }
          });
          setFieldErrors(newFieldErrors);
          if (generalError) setError(generalError);
        }
      } else {
        setError("Error al registrarse. Por favor intente de nuevo.");
      }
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
                {fieldErrors.fullName && (
                  <div className="flex items-start gap-1.5 mt-1.5 text-red-500">
                    <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                    <span className="text-xs font-medium leading-tight">{fieldErrors.fullName}</span>
                  </div>
                )}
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
                {fieldErrors.email && (
                  <div className="flex items-start gap-1.5 mt-1.5 text-red-500">
                    <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                    <span className="text-xs font-medium leading-tight">{fieldErrors.email}</span>
                  </div>
                )}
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
                {fieldErrors.phone && (
                  <div className="flex items-start gap-1.5 mt-1.5 text-red-500">
                    <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                    <span className="text-xs font-medium leading-tight">{fieldErrors.phone}</span>
                  </div>
                )}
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
                  {fieldErrors.password && (
                    <div className="flex items-start gap-1.5 mt-1.5 text-red-500">
                      <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                      <span className="text-xs font-medium leading-tight">{fieldErrors.password}</span>
                    </div>
                  )}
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
                  {fieldErrors.confirm && (
                    <div className="flex items-start gap-1.5 mt-1.5 text-red-500">
                      <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                      <span className="text-xs font-medium leading-tight">{fieldErrors.confirm}</span>
                    </div>
                  )}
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
