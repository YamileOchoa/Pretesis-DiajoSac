"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from "lucide-react";
import { useToast, type Toast, type ToastType } from "@/context/ToastContext";
import styles from "./Toast.module.css";

const icons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 size={20} />,
  error: <XCircle size={20} />,
  info: <Info size={20} />,
  warning: <AlertTriangle size={20} />,
};

const ToastItem: React.FC<{ toast: Toast }> = ({ toast }) => {
  const { dismissToast } = useToast();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // trigger enter animation
    const t = setTimeout(() => setVisible(true), 10);
    return () => clearTimeout(t);
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    setTimeout(() => dismissToast(toast.id), 300);
  };

  return (
    <div
      className={`${styles.toast} ${styles[toast.type]} ${visible ? styles.visible : ""}`}
      role="alert"
      aria-live="polite"
    >
      <span className={styles.icon}>{icons[toast.type]}</span>
      <p className={styles.message}>{toast.message}</p>
      <button
        className={styles.closeBtn}
        onClick={handleDismiss}
        aria-label="Cerrar notificación"
      >
        <X size={16} />
      </button>
    </div>
  );
};

const ToastContainer: React.FC = () => {
  const { toasts } = useToast();

  return (
    <div className={styles.container} aria-label="Notificaciones">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
};

export default ToastContainer;
