import axiosAdminInstance from "../../axiosAdminInstance";
import type {
  NotificationItem,
  NotificationResponse,
  UnreadCountResponse,
} from "@/types/Notification";

export async function getUnreadCount(): Promise<UnreadCountResponse> {
  try {
    const response = await axiosAdminInstance.get<UnreadCountResponse>(
      "/notifications/unread-count"
    );
    return response.data;
  } catch (error) {
    return { unread_count: 0 };
  }
}

export async function getNotifications(): Promise<NotificationResponse> {
  try {
    const response = await axiosAdminInstance.get<NotificationResponse>(
      "/notifications/"
    );
    return response.data;
  } catch (error) {
    return {
      total: 0,
      unread_count: 0,
      notifications: [],
    };
  }
}


export async function markAsRead(id: string): Promise<NotificationItem> {
  const response = await axiosAdminInstance.patch<NotificationItem>(
    `/notifications/${id}/read`
  );
  return response.data;
}

export async function markAllNotificationsAsRead(
  notifications: NotificationItem[]
): Promise<void> {
  const unreadList = notifications.filter((n) => !n.is_read);
  if (unreadList.length === 0) return;

  await Promise.allSettled(
    unreadList.map((n) =>
      axiosAdminInstance.patch<NotificationItem>(`/notifications/${n.id}/read`)
    )
  );
}


export async function clearReadNotifications(): Promise<{ message: string }> {
  const response = await axiosAdminInstance.delete<{ message: string }>(
    "/notifications/clear"
  );
  return response.data;
}
