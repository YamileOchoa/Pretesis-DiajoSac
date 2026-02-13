import { getAxiosInstance } from "../utils/getAxiosInstance";
import { errorHandler } from "../utils/errorHandler";
import type { TrainingVideo } from "../../types/TrainingVideo";

export const getTrainingVideosApi = async (env: "server" | "client", categoryId?: number): Promise<TrainingVideo[]> => {
    const axios = getAxiosInstance(env);
    try {
        const response = await axios.get("/training-videos/", {
            params: categoryId ? { category_id: categoryId } : {},
        });
        return response.data;
    } catch (error) {
        throw errorHandler(error);
    }
};

export const getTrainingVideoByIdApi = async (id: number, env: "server" | "client"): Promise<TrainingVideo> => {
    const axios = getAxiosInstance(env);
    try {
        const response = await axios.get(`/training-videos/${id}`);
        return response.data;
    } catch (error) {
        throw errorHandler(error);
    }
};
