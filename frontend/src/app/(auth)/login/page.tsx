"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, AlertCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import styles from "@/styles/(auth)/login.module.css";
import { login as loginApi } from "@/libs/api/authApi";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

const cleanErrorMessage = (msg: string) => {
  let cleaned = msg.replace(/^Value error,?\s*/i, "");
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login: setAuthContext } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (searchParams?.get("registered") === "true") {
      setSuccess("¡Cuenta creada exitosamente! Por favor, inicie sesión.");
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setLoading(true);

    try {
      const response = await loginApi({ email, password });

      if (typeof window !== "undefined") {
        setAuthContext(response.access_token, response.role);
        router.push("/");
      }
    } catch (err: any) {
      console.error("Login failed", err);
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
              if (field === "username") field = "email";
              newFieldErrors[field] = msg;
            } else {
              generalError += msg + " ";
            }
          });
          setFieldErrors(newFieldErrors);
          if (generalError) setError(generalError);
        }
      } else {
        setError("Credenciales incorrectas. Por favor, intente de nuevo.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = `/api/auth/google`;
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
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email)
                        setFieldErrors({ ...fieldErrors, email: "" });
                    }}
                    placeholder="Ingresa tu correo electrónico"
                    required
                  />
                </div>
                {fieldErrors.email && (
                  <div className="flex items-start gap-1.5 mt-1.5 text-red-500">
                    <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                    <span className="text-xs font-medium leading-tight">
                      {fieldErrors.email}
                    </span>
                  </div>
                )}
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="password">CONTRASEÑA</label>
                <div className={styles.inputWrapper}>
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password)
                        setFieldErrors({ ...fieldErrors, password: "" });
                    }}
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
                {fieldErrors.password && (
                  <div className="flex items-start gap-1.5 mt-1.5 text-red-500">
                    <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                    <span className="text-xs font-medium leading-tight">
                      {fieldErrors.password}
                    </span>
                  </div>
                )}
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

              {success && (
                <p className="text-green-600 bg-green-50 p-3 rounded-md text-sm text-center font-medium mt-4">
                  {success}
                </p>
              )}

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

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "100vh",
          }}
        >
          <div className="w-10 h-10 border-4 border-[#01b051]/20 border-t-[#01b051] rounded-full animate-spin"></div>
        </div>
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}
