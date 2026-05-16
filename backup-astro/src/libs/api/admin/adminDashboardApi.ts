import axiosAdminInstance from "../../axiosAdminInstance";

export const getDashboard = async () => {
    try {
        const response = await axiosAdminInstance.get("/admin/dashboard/");
        return response.data;
    } catch (error: any) {
        throw new Error("Error al obtener el dashboard");
    }
};