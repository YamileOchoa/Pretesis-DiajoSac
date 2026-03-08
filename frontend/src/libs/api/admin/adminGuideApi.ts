import axiosAdminInstance from "../../axiosAdminInstance";

export interface GuideData {
    title: string;
    description: string;
    image_url: string;
    file_name: string;
}

export interface GuideResponse {
    id: number;
    title: string;
    description: string;
    image_url: string;
    file_name: string;
    created_at: string;
}

export interface GuidesListResponse {
    data: GuideResponse[];
    total: number;
    pages: number;
    page: number;
}

export const getAdminGuides = async (
    page: number = 1,
    search: string = "",
    limit: number = 6
): Promise<GuidesListResponse> => {
    try {
        const response = await axiosAdminInstance.get(
            `/admin/guides/?page=${page}&limit=${limit}&search=${search}`
        );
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

/**
 * Crea una guía subiendo el .docx al backend.
 * El backend ejecuta Word → JSON → PDF y devuelve la guía guardada.
 *
 * @param title       Nombre de la guía
 * @param description Descripción
 * @param imageUrl    URL de Cloudinary (ya subida previamente)
 * @param docxFile    Archivo .docx seleccionado por el usuario
 */
export const createGuideWithDocx = async (
    title: string,
    description: string,
    imageUrl: string,
    docxFile: File
): Promise<GuideResponse> => {
    const formData = new FormData();
    formData.append("title",       title);
    formData.append("description", description);
    formData.append("image_url",   imageUrl);
    formData.append("docx_file",   docxFile);

    try {
        const response = await axiosAdminInstance.post(
            "/admin/guides/upload",
            formData,
            { headers: { "Content-Type": "multipart/form-data" } }
        );
        return response.data;
    } catch (error: any) {
        const detail = error?.response?.data?.detail;
        throw new Error(detail ?? "Error al crear la guía");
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