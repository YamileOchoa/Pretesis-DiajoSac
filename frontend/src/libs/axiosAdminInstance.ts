import axios from "axios";

const axiosAdminInstance = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

// Interceptor que agrega el token automáticamente en cada request
axiosAdminInstance.interceptors.request.use((config) => {
    if (typeof window !== "undefined") {
        const token = localStorage.getItem("admin_token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    }
    return config;
});

// Interceptor que si el token expira redirige al login
axiosAdminInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (typeof window !== "undefined") {
            if (error.response?.status === 401 || error.response?.status === 403) {
                localStorage.removeItem("admin_token");
                window.location.href = "/admin/login";
            }
        }
        return Promise.reject(error);
    }
);

export default axiosAdminInstance;