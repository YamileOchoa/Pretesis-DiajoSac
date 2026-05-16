import { getAxiosInstance } from "../utils/getAxiosInstance";
import { errorHandler } from "../utils/errorHandler";
import type { Brand } from "../../types/Brand";

export const getBrands = async (env: "server" | "client"): Promise<Brand[]> => {
    const axiosInstance = getAxiosInstance(env);
    try {
        const response = await axiosInstance.get(`/brands/`);
        return response.data;
    } catch (error) {
        throw errorHandler(error);
    }
};

export const getBrandById = async (
    id: number,
    env: "server" | "client",
): Promise<Brand> => {
    const axiosInstance = getAxiosInstance(env);
    try {
        const response = await axiosInstance.get(`/brands/${id}`);
        return response.data;
    } catch (error) {
        throw errorHandler(error);
    }
};
