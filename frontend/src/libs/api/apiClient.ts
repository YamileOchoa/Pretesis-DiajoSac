import axios from "axios";

const API_URL = "/api";

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 45000,
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});