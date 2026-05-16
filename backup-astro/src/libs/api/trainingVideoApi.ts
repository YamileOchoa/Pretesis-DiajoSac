import { getAxiosInstance } from "../utils/getAxiosInstance";
import { errorHandler } from "../utils/errorHandler";
import type { TrainingVideo } from "../../types/TrainingVideo";

export interface PaginatedVideos {
    items: TrainingVideo[];
    total: number;
    page: number;
    size: number;
    pages: number;
}

export const getTrainingVideosApi = async (
    env: "server" | "client",
    categoryId?: number,
    page: number = 1,
    size: number = 12,
    onlyRegular: boolean = false
): Promise<PaginatedVideos> => {
    const axios = getAxiosInstance(env);

    try {
        const response = await axios.get<PaginatedVideos>("/training-videos/", {
            params: {
                ...(categoryId ? { category_id: categoryId } : {}),
                ...(onlyRegular ? { is_featured: 0, is_active: 1 } : {}),
                page,
                size,
            },
        });

        return response.data;
    } catch (error) {
        throw errorHandler(error);
    }
};
export const getTrainingVideoByIdApi = async (
    id: number,
    env: "server" | "client"
): Promise<TrainingVideo> => {
    const axios = getAxiosInstance(env);
    try {
        const response = await axios.get(`/training-videos/${id}`);
        return response.data;
    } catch (error) {
        throw errorHandler(error);
    }
};