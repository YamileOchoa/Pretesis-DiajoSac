import axiosAdminInstance from "../../axiosAdminInstance";

export interface BrandData {
    name: string;
    image_url: string;
}

export const getAdminBrands = async () => {
    try {
        const response = await axiosAdminInstance.get("/admin/brands/");
        return response.data;
    } catch (error: any) {
        throw new Error("Error al obtener las marcas");
    }
};

export const createBrand = async (brandData: BrandData) => {
    try {
        const response = await axiosAdminInstance.post("/admin/brands/", brandData);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al crear la marca");
    }
};

export const updateBrand = async (id: number, brandData: BrandData) => {
    try {
        const response = await axiosAdminInstance.put(`/admin/brands/${id}`, brandData);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al actualizar la marca");
    }
};

export const deleteBrand = async (id: number) => {
    try {
        await axiosAdminInstance.delete(`/admin/brands/${id}`);
    } catch (error: any) {
        throw new Error("Error al eliminar la marca");
    }
};