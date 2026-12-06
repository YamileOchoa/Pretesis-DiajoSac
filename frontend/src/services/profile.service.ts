import { apiClient } from "../libs/api/apiClient";
import { errorHandler } from "../libs/utils/errorHandler";

export const getProfile = async () => {
  try {
    const response = await apiClient.get("/profile");
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};

export const updateProfile = async (data: {
  first_name?: string;
  last_name?: string;
  phone?: string;
  dni?: string;
}) => {
  try {
    const response = await apiClient.patch("/profile", data);
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};

export const changePassword = async (data: {
  current_password: string;
  new_password: string;
}) => {
  try {
    const response = await apiClient.patch("/profile/password", data);
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};

export const updateAvatar = async (avatar_url: string) => {
  try {
    const response = await apiClient.patch("/profile/avatar", {
      avatar_url,
    });

    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};