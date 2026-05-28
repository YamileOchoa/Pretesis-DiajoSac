import axios from "axios";

const axiosAdminInstance = axios.create({
    baseURL: import.meta.env.PUBLIC_API_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

// Interceptor que agrega el token automáticamente en cada request
axiosAdminInstance.interceptors.request.use((config) => {
    const token = localStorage.getItem("admin_token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Interceptor que si el token expira redirige al login
axiosAdminInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 || error.response?.status === 403) {
            localStorage.removeItem("admin_token");
            window.location.href = "/admin/login";
        }
        return Promise.reject(error);
    }
);

export default axiosAdminInstance;