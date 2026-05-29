import axiosClientInstance from "@/libs/axiosClientInstance";
import { errorHandler } from "@/libs/utils/errorHandler";
import type { NotificationResponse } from "@/types/Notification";

export const getNotifications = async (): Promise<NotificationResponse> => {
  try {
    const response = await axiosClientInstance.get("/notifications/");
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};

export const markNotificationAsRead = async (id: string): Promise<void> => {
  try {
    await axiosClientInstance.patch(`/notifications/${id}/read`);
  } catch (error) {
    throw errorHandler(error);
  }
};

export const clearReadNotifications = async (): Promise<void> => {
  try {
    await axiosClientInstance.delete("/notifications/clear");
  } catch (error) {
    throw errorHandler(error);
  }
};
