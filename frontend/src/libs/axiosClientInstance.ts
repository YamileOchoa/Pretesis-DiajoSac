import axios from "axios";

const axiosClientInstance = axios.create({
  baseURL: "/api",
  timeout: 45000,
  headers: {
    "Content-Type": "application/json",
  },

  paramsSerializer: (params) => {
    return Object.keys(params)
      .map((key) => {
        if (Array.isArray(params[key])) {
          return params[key].map((value) => `${key}=${value}`).join("&");
        }
        return `${key}=${params[key]}`;
      })
      .join("&");
  },
});


axiosClientInstance.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export default axiosClientInstance;
