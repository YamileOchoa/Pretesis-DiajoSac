"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Bell, ShoppingBag,Truck,CheckCircle, AlertCircle,MessagesSquare,Calendar,CheckCheck,Trash2,Inbox,Loader2,
} from "lucide-react";
import type { NotificationItem } from "@/types/Notification";
import {getUnreadCount,getNotifications,markAsRead,markAllNotificationsAsRead,clearReadNotifications,
} from "@/libs/api/admin/adminNotificationApi";
import styles from "./notification-bell.module.css";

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

interface DisplayContent {
  title: string;
  message: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
}

function getDisplayContent(notif: NotificationItem): DisplayContent {
  const type = (notif.type || "").toLowerCase();
  const rawTitle = (notif.title || "").trim();
  const rawMessage = (notif.message || "").trim();
  const lowerTitle = rawTitle.toLowerCase();
  const lowerMsg = rawMessage.toLowerCase();
  const fullText = `${rawTitle} ${rawMessage}`.toLowerCase();

  if (
    fullText.includes("gracias por tu compra") ||
    type === "pedido_nuevo" ||
    type === "pedido_pendiente" ||
    lowerTitle.includes("pedido recibido") ||
    lowerTitle.includes("pedido registrado") ||
    lowerMsg.includes("recibimos tu pedido")
  ) {
    let title = "Nuevo pedido recibido";
    if (!rawTitle) {
      title = "Pedido registrado";
    } else if (
      lowerTitle !== "notificación" &&
      lowerTitle !== "pedido_nuevo" &&
      lowerTitle !== "pedido_pendiente" &&
      !lowerTitle.includes("gracias por tu compra")
    ) {
      title = rawTitle;
    }

    let message = "Recibimos tu pedido y tu pago.";
    if (
      rawMessage &&
      !lowerMsg.includes("gracias por tu compra") &&
      lowerMsg !== "pedido_nuevo"
    ) {
      message = rawMessage;
    }

    return {
      title,
      message,
      icon: <ShoppingBag size={18} />,
      color: "#16a34a",
      bg: "rgba(22, 163, 74, 0.10)",
    };
  }

  if (
    type === "pedido_listo" ||
    lowerTitle.includes("recojo") ||
    lowerTitle.includes("listo") ||
    lowerMsg.includes("listo para recoger")
  ) {
    let title = rawTitle;
    if (!title || lowerTitle === "notificación" || lowerTitle === "pedido_listo") {
      title = "Listo para recojo";
    }
    return {
      title,
      message: rawMessage || "El pedido ya está disponible para recoger en tienda.",
      icon: <Truck size={18} />,
      color: "#16a34a",
      bg: "rgba(22, 163, 74, 0.10)",
    };
  }

  if (
    type === "pedido_confirmado" ||
    type === "pedido_entregado" ||
    lowerTitle.includes("confirmado") ||
    lowerTitle.includes("entregado") ||
    lowerMsg.includes("confirmado") ||
    lowerMsg.includes("entregado")
  ) {
    let title = rawTitle;
    if (!title || lowerTitle === "notificación" || lowerTitle.startsWith("pedido_")) {
      title = type === "pedido_entregado" ? "Pedido entregado" : "Pedido confirmado";
    }
    return {
      title,
      message:
        rawMessage ||
        (type === "pedido_entregado"
          ? "El pedido fue entregado satisfactoriamente."
          : "El pedido ha sido confirmado para preparación."),
      icon: <CheckCircle size={18} />,
      color: "#16a34a",
      bg: "rgba(22, 163, 74, 0.10)",
    };
  }

  if (
    type === "pedido_cancelado" ||
    lowerTitle.includes("cancelado") ||
    lowerMsg.includes("cancelado")
  ) {
    let title = rawTitle;
    if (!title || lowerTitle === "notificación" || lowerTitle === "pedido_cancelado") {
      title = "Pedido cancelado";
    }
    return {
      title,
      message: rawMessage || "El pedido fue cancelado en el sistema.",
      icon: <AlertCircle size={18} />,
      color: "#dc2626",
      bg: "rgba(220, 38, 38, 0.10)",
    };
  }

  if (
    type.includes("contacto") ||
    type.includes("mensaje") ||
    lowerTitle.includes("contacto") ||
    lowerTitle.includes("mensaje")
  ) {
    let title = rawTitle;
    if (!title || lowerTitle === "notificación") {
      title = "Nuevo mensaje";
    }
    return {
      title,
      message: rawMessage || "Has recibido una nueva consulta de contacto.",
      icon: <MessagesSquare size={18} />,
      color: "#2563eb",
      bg: "rgba(37, 99, 235, 0.10)",
    };
  }

  if (type.includes("webinar") || lowerTitle.includes("webinar")) {
    return {
      title: rawTitle || "Webinar",
      message: rawMessage || "Actualización sobre inscripciones o evento de webinar.",
      icon: <Calendar size={18} />,
      color: "#d97706",
      bg: "rgba(217, 119, 6, 0.10)",
    };
  }

  let title = rawTitle;
  if (!title || lowerTitle === "notificación") {
    title = "Aviso del sistema";
  }
  return {
    title,
    message: rawMessage || "Nueva actividad en la plataforma.",
    icon: <ShoppingBag size={18} />,
    color: "#16a34a",
    bg: "rgba(22, 163, 74, 0.10)",
  };
}

export const NotificationBell: React.FC = () => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const data = await getUnreadCount();
      setUnreadCount(data?.unread_count ?? 0);
    } catch {
    }
  }, []);

  const fetchNotificationList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getNotifications();
      setNotifications(data?.notifications ?? []);
      setUnreadCount(data?.unread_count ?? 0);
    } catch {
      setError("No se pudieron cargar las notificaciones en este momento.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  const handleToggle = () => {
    if (!isOpen) {
      setIsOpen(true);
      fetchNotificationList();
    } else {
      setIsOpen(false);
    }
  };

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

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleItemClick = (notif: NotificationItem) => {
    // 1. Actualización optimista inmediata de estado
    if (!notif.is_read) {
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notif.id
            ? { ...n, is_read: true, read_at: new Date().toISOString() }
            : n
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      markAsRead(notif.id).catch(() => {});
    }

    // 2. Cerrar dropdown
    setIsOpen(false);

    // 3. Determinar ruta de redirección
    const type = (notif.type || "").toLowerCase();
    const refType = (notif.reference_type || "").toLowerCase();
    const rawTitle = (notif.title || "").toLowerCase();
    const rawMessage = (notif.message || "").toLowerCase();
    const fullText = `${rawTitle} ${rawMessage}`.toLowerCase();

    let targetUrl = "/admin/pedidos";
    if (
      refType === "contact" ||
      type.startsWith("contacto") ||
      type.includes("mensaje") ||
      fullText.includes("contacto") ||
      fullText.includes("mensaje")
    ) {
      targetUrl = "/admin/mensajes";
    } else if (
      refType === "webinar" ||
      type.includes("webinar") ||
      fullText.includes("webinar")
    ) {
      targetUrl = "/admin/webinars";
    } else {
      targetUrl = "/admin/pedidos";
    }

    // 4. Redirección automática inmediata
    router.push(targetUrl);
    if (typeof window !== "undefined" && window.location.pathname === targetUrl) {
      router.refresh();
    }
  };

  const handleMarkAllAsRead = async () => {
    const unreadItems = notifications.filter((n) => !n.is_read);
    if (unreadItems.length === 0) return;

    setNotifications((prev) =>
      prev.map((n) => ({
        ...n,
        is_read: true,
        read_at: n.read_at || new Date().toISOString(),
      }))
    );
    setUnreadCount(0);

    try {
      await markAllNotificationsAsRead(notifications);
    } catch {
      fetchNotificationList();
    }
  };

  const handleClearTray = async () => {
    const prev = [...notifications];
    setNotifications((n) => n.filter((item) => !item.is_read));

    try {
      await clearReadNotifications();
    } catch {
      setNotifications(prev);
    }
  };

  return (
    <div className={styles.bellWrapper} ref={wrapperRef}>
      <button
        type="button"
        className={`${styles.bellButton} ${isOpen ? styles.bellButtonActive : ""}`}
        onClick={handleToggle}
        aria-label="Notificaciones"
        aria-expanded={isOpen}
      >
        <Bell size={20} className={styles.bellIcon} />
        {unreadCount > 0 && (
          <span className={styles.badge}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className={styles.dropdownPanel} role="region" aria-label="Bandeja de notificaciones">
          <div className={styles.header}>
            <div className={styles.headerTop}>
              <h3 className={styles.title}>Notificaciones</h3>

              {unreadCount > 0 && (
                <span className={styles.unreadTag}>
                  {unreadCount} {unreadCount === 1 ? "nueva" : "nuevas"}
                </span>
              )}
            </div>

            <div className={styles.actionButtonsRow}>
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                disabled={unreadCount === 0}
                className={styles.greenActionBtn}
              >
                <CheckCheck size={14} />
                <span>Marcar todas como leídas</span>
              </button>

              <button
                type="button"
                onClick={handleClearTray}
                disabled={notifications.length === 0}
                className={styles.grayActionBtn}
              >
                <Trash2 size={14} />
                <span>Limpiar bandeja</span>
              </button>
            </div>
          </div>

          <div className={styles.list}>
            {loading ? (
              <div className={styles.loadingBox}>
                <Loader2 size={18} className={styles.spinner} />
                <span>Cargando...</span>
              </div>
            ) : error && notifications.length === 0 ? (
              <div className={styles.emptyState}>
                <AlertCircle size={32} className={styles.emptyIcon} />
                <p>No pudimos cargar las notificaciones</p>
                <span>{error}</span>
                <button
                  type="button"
                  onClick={fetchNotificationList}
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
                <span>Te avisaremos cuando haya actividad en tus pedidos</span>
              </div>
            ) : (
              notifications.map((n) => {
                const content = getDisplayContent(n);

                return (
                  <div
                    key={n.id}
                    className={`${styles.item} ${!n.is_read ? styles.unreadBg : ""}`}
                    onClick={() => handleItemClick(n)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        handleItemClick(n);
                      }
                    }}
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
                        <h4 className={styles.itemTitle}>{content.title}</h4>
                        {!n.is_read && <span className={styles.dot} />}
                      </div>

                      <p className={styles.itemMessage}>{content.message}</p>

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
