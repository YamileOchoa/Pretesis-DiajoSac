import axiosAdminInstance from "../../axiosAdminInstance";

export interface GuideData {
    title: string;
    description: string;
    image_url: string;
    file_name: string;
}

export const getAdminGuides = async () => {
    try {
        const response = await axiosAdminInstance.get("/admin/guides/");
        return response.data;
    } catch (error: any) {
        throw new Error("Error al obtener las guías");
    }
};

export const getAdminGuideById = async (id: number) => {
    try {
        const response = await axiosAdminInstance.get(`/admin/guides/${id}`);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al obtener la guía");
    }
};

export const createGuide = async (guideData: GuideData) => {
    try {
        const response = await axiosAdminInstance.post("/admin/guides/", guideData);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al crear la guía");
    }
};

export const updateGuide = async (id: number, guideData: GuideData) => {
    try {
        const response = await axiosAdminInstance.put(`/admin/guides/${id}`, guideData);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al actualizar la guía");
    }
};

export const deleteGuide = async (id: number) => {
    try {
        await axiosAdminInstance.delete(`/admin/guides/${id}`);
    } catch (error: any) {
        throw new Error("Error al eliminar la guía");
    }
};