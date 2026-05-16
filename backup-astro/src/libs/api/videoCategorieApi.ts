import { getAxiosInstance } from "../utils/getAxiosInstance";
import { errorHandler } from "../utils/errorHandler";
import type { VideoCategory } from "../../types/VideoCategory";

export const getVideoCategoriesApi = async (env: "server" | "client"): Promise<VideoCategory[]> => {
    const axios = getAxiosInstance(env);
    try {
        const response = await axios.get("/video-categories/");
        return response.data;
    } catch (error) {
        throw errorHandler(error);
    }
};

export const getVideoCategoryByIdApi = async (id: number, env: "server" | "client"): Promise<VideoCategory> => {
    const axios = getAxiosInstance(env);
    try {
        const response = await axios.get(`/video-categories/${id}`);
        return response.data;
    } catch (error) {
        throw errorHandler(error);
    }
};
