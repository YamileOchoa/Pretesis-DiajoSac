import axios from "axios";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const loginAdmin = async (
    username: string,
    password: string
): Promise<{ access_token: string; token_type: string }> => {
    try {
        // El login usa form-data no JSON
        const formData = new URLSearchParams();
        formData.append("username", username);
        formData.append("password", password);

        const response = await axios.post(`${BASE_URL}/auth/login`, formData, {
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
        });

        // Guardar token en localStorage
        if (typeof window !== "undefined") {
            localStorage.setItem("admin_token", response.data.access_token);
        }

        return response.data;
    } catch (error: any) {
        if (error.response?.status === 401) {
            throw new Error("Credenciales incorrectas");
        }
        throw new Error("Error al iniciar sesión");
    }
};

export const logoutAdmin = () => {
    if (typeof window !== "undefined") {
        localStorage.removeItem("admin_token");
        window.location.href = "/admin/login";
    }
};

export const isAuthenticated = (): boolean => {
    if (typeof window !== "undefined") {
        return !!localStorage.getItem("admin_token");
    }
    return false;
};