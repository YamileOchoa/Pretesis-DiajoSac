"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Bell,
  ShoppingBag,
  Truck,
  Info,
  Trash2,
  CheckCircle2,
  PackageCheck,
  XCircle,
  Inbox,
} from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";
import { useAuth } from "@/context/AuthContext";
import styles from "./notifications.module.css";

function formatRelativeTime(dateStr: string): string {
  try {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return "hace un momento";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `hace ${diffMin} min`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `hace ${diffHours} h`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 30) return `hace ${diffDays} d`;
    return new Date(dateStr).toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "short",
    });
  } catch {
    return dateStr;
  }
}

interface NotificationBellProps {
  isScrolled?: boolean;
}

const NotificationBell: React.FC<NotificationBellProps> = ({
  isScrolled = false,
}) => {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const {
    notifications,
    unreadCount,
    loading,
    error,
    fetchNotifications,
    markAsRead,
    clearRead,
  } = useNotifications();

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  if (!isAuthenticated) return null;

  const getDisplayContent = (type: string, backendTitle: string, backendMessage: string) => {
    switch (type) {
      case "pedido_nuevo":
        return {
          title: "Pedido registrado",
          message: "Tu pedido fue recibido correctamente.",
          icon: <ShoppingBag size={18} />,
          color: "#16a34a",
          bg: "rgba(22,163,74,0.10)",
        };

      case "pedido_confirmado":
        return {
          title: "Pedido confirmado",
          message: "Tu pedido ha sido confirmado.",
          icon: <CheckCircle2 size={18} />,
          color: "#16a34a",
          bg: "rgba(22,163,74,0.10)",
        };

      case "pedido_listo":
        return {
          title: "Listo para recojo",
          message: "Tu pedido ya está disponible para recoger.",
          icon: <Truck size={18} />,
          color: "#16a34a",
          bg: "rgba(22,163,74,0.10)",
        };

      case "pedido_entregado":
        return {
          title: backendTitle || "Pedido entregado",
          message: "Gracias por tu compra.",
          icon: <PackageCheck size={18} />,
          color: "#16a34a",
          bg: "rgba(22,163,74,0.10)",
        };

      case "pedido_cancelado":
        return {
          title: backendTitle || "Pedido cancelado",
          message: backendMessage || "Tu pedido fue cancelado.",
          icon: <XCircle size={18} />,
          color: "#dc2626",
          bg: "rgba(220,38,38,0.10)",
        };

      default:
        return {
          title: backendTitle || "Notificación",
          message: backendMessage,
          icon: <Info size={18} />,
          color: "#6b7280",
          bg: "rgba(107,114,128,0.10)",
        };
    }
  };

  return (
    <div className={styles.bellWrapper} ref={wrapperRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`${styles.bellButton} ${isScrolled ? styles.light : styles.dark
          }`}
      >
        <Bell size={22} className={styles.bellIcon} />

        {unreadCount > 0 && (
          <span className={styles.badge}>{unreadCount}</span>
        )}
      </button>

      {isOpen && (
        <div className={styles.dropdownPanel}>
          <div className={styles.header}>
            <div className={styles.headerTop}>
              <h3 className={styles.title}>Notificaciones</h3>

              {unreadCount > 0 && (
                <span className={styles.unreadTag}>
                  {unreadCount} nuevas
                </span>
              )}
            </div>

            <div className={styles.actionButtonsRow}>
              <button
                onClick={() =>
                  notifications.forEach(
                    (n) => !n.is_read && markAsRead(n.id)
                  )
                }
                className={styles.greenActionBtn}
              >
                <CheckCircle2 size={16} />
                Marcar todas como leídas
              </button>

              <button
                onClick={clearRead}
                className={styles.grayActionBtn}
              >
                <Trash2 size={16} />
                Limpiar bandeja
              </button>
            </div>
          </div>

          <div className={styles.list}>
            {loading && notifications.length === 0 ? (
              <div className={styles.emptyState}>
                <p>Cargando notificaciones...</p>
              </div>
            ) : error && notifications.length === 0 ? (
              <div className={styles.emptyState}>
                <Inbox size={36} className={styles.emptyIcon} />
                <p>No pudimos cargar tus notificaciones</p>
                <span>{error}</span>
                <button
                  type="button"
                  onClick={fetchNotifications}
                  className={styles.greenActionBtn}
                  style={{ marginTop: "0.75rem" }}
                >
                  Reintentar
                </button>
              </div>
            ) : notifications.length === 0 ? (
              <div className={styles.emptyState}>
                <Inbox size={36} className={styles.emptyIcon} />
                <p>No tienes notificaciones</p>
                <span>
                  Te avisaremos cuando haya actividad en tus pedidos
                </span>
              </div>
            ) : (
              notifications.map((n) => {
                const content = getDisplayContent(n.type, n.title, n.message);

                return (
                  <div
                    key={n.id}
                    className={`${styles.item} ${!n.is_read ? styles.unreadBg : ""
                      }`}
                    onClick={() =>
                      !n.is_read && markAsRead(n.id)
                    }
                  >
                    <div
                      className={styles.iconContainer}
                      style={{
                        backgroundColor: content.bg,
                        color: content.color,
                      }}
                    >
                      {content.icon}
                    </div>

                    <div className={styles.itemBody}>
                      <div className={styles.itemMainLine}>
                        <h4 className={styles.itemTitle}>
                          {content.title}
                        </h4>

                        {!n.is_read && (
                          <span className={styles.dot} />
                        )}
                      </div>

                      <p className={styles.itemMessage}>
                        {content.message}
                      </p>

                      <span className={styles.itemTime}>
                        {formatRelativeTime(n.created_at)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;