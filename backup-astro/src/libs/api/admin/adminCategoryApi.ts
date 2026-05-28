import axiosAdminInstance from "../../axiosAdminInstance";

export interface CategoryData {
    name: string;
    image_url: string;
}

export const getAdminCategories = async () => {
    try {
        const response = await axiosAdminInstance.get("/admin/categories/");
        return response.data;
    } catch (error: any) {
        throw new Error("Error al obtener las categorías");
    }
};

export const createCategory = async (categoryData: CategoryData) => {
    try {
        const response = await axiosAdminInstance.post("/admin/categories/", categoryData);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al crear la categoría");
    }
};

export const updateCategory = async (id: number, categoryData: CategoryData) => {
    try {
        const response = await axiosAdminInstance.put(`/admin/categories/${id}`, categoryData);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al actualizar la categoría");
    }
};

export const deleteCategory = async (id: number) => {
    try {
        await axiosAdminInstance.delete(`/admin/categories/${id}`);
    } catch (error: any) {
        throw new Error("Error al eliminar la categoría");
    }
};