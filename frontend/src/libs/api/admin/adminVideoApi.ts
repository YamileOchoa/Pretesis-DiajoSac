import axiosAdminInstance from "../../axiosAdminInstance";

export interface VideoData {
    youtube_url: string;
    category_id: number;
    is_featured: boolean;
}

export interface VideoUpdateData {
    is_featured?: boolean;
    is_new?: boolean;
    is_active?: boolean;
    category_id?: number;
}

export interface VideoCategoryData {
    name: string;
}

// =====================
// VIDEOS
// =====================

export const getAdminVideos = async () => {
    try {
        const response = await axiosAdminInstance.get("/admin/videos/");
        return response.data;
    } catch (error: any) {
        throw new Error("Error al obtener los videos");
    }
};

export const createVideo = async (videoData: VideoData) => {
    try {
        const response = await axiosAdminInstance.post("/admin/videos/", videoData);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al crear el video");
    }
};

export const updateVideo = async (id: number, videoData: VideoUpdateData) => {
    try {
        const response = await axiosAdminInstance.patch(`/admin/videos/${id}`, videoData);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al actualizar el video");
    }
};

export const refreshVideoMetadata = async (id: number) => {
    try {
        const response = await axiosAdminInstance.patch(`/admin/videos/${id}/refresh-metadata`);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al refrescar metadata del video");
    }
};

export const deleteVideo = async (id: number) => {
    try {
        await axiosAdminInstance.delete(`/admin/videos/${id}`);
    } catch (error: any) {
        throw new Error("Error al eliminar el video");
    }
};

// =====================
// CATEGORÍAS DE VIDEO
// =====================

export const getAdminVideoCategories = async () => {
    try {
        const response = await axiosAdminInstance.get("/admin/videos/categories");
        return response.data;
    } catch (error: any) {
        throw new Error("Error al obtener las categorías de video");
    }
};

export const createVideoCategory = async (categoryData: VideoCategoryData) => {
    try {
        const response = await axiosAdminInstance.post("/admin/videos/categories", categoryData);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al crear la categoría de video");
    }
};

export const toggleVideoCategory = async (id: number) => {
    try {
        const response = await axiosAdminInstance.patch(`/admin/videos/categories/${id}/toggle`);
        return response.data;
    } catch (error: any) {
        throw new Error("Error al actualizar la categoría de video");
    }
};

export const deleteVideoCategory = async (id: number) => {
    try {
        await axiosAdminInstance.delete(`/admin/videos/categories/${id}`);
    } catch (error: any) {
        throw new Error("Error al eliminar la categoría de video");
    }
};