import { useState, useEffect, useCallback } from "react";
import { getNotifications, markNotificationAsRead, clearReadNotifications } from "@/services/notification.service";
import type { NotificationItem } from "@/types/Notification";
import { useAuth } from "@/context/AuthContext";
export const useNotifications = () => {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1. PRIMERO: fetchNotifications
  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;

    setLoading(true);
    setError(null);

    try {
      const data = await getNotifications();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch (err: any) {
      setError(err?.message || "Error al cargar notificaciones");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // 2. FETCH INICIAL
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // 3. POLLING (AQUÍ YA EXISTE fetchNotifications)
  useEffect(() => {
    if (!isAuthenticated) return;

    const interval = setInterval(() => {
      fetchNotifications();
    }, 15000);

    return () => clearInterval(interval);
  }, [isAuthenticated, fetchNotifications]);

  // 4. MARK AS READ
  const markAsRead = async (id: string) => {
    const target = notifications.find((n) => n.id === id);
    if (!target || target.is_read) return;

    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await markNotificationAsRead(id);
    } catch (err) {
      console.error(err);
    }
  };

  // 5. CLEAR READ
  const clearRead = async () => {
    const prev = [...notifications];
    setNotifications((n) => n.filter((x) => !x.is_read));

    try {
      await clearReadNotifications();
    } catch (err) {
      setNotifications(prev);
    }
  };

  return {
    notifications,
    unreadCount,
    loading,
    error,
    fetchNotifications,
    markAsRead,
    clearRead,
  };
};