import { apiClient } from "../libs/api/apiClient";

export const getProfile = async () => {
  const response = await apiClient.get("/profile");
  return response.data;
};

export const updateProfile = async (data: {
  first_name?: string;
  last_name?: string;
  phone?: string;
  dni?: string;
}) => {
  const response = await apiClient.patch("/profile", data);
  return response.data;
};

export const changePassword = async (data: {
  current_password: string;
  new_password: string;
}) => {
  const response = await apiClient.patch("/profile/password", data);
  return response.data;
};

export const updateAvatar = async (avatar_url: string) => {
  const response = await apiClient.patch("/profile/avatar", {
    avatar_url,
  });

  return response.data;
};