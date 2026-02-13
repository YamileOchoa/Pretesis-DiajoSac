import { getAxiosInstance } from "../utils/getAxiosInstance";
import { errorHandler } from "../utils/errorHandler";
import type { Category } from "../../types/Category";

export const getCategories = async (
  env: "server" | "client",
): Promise<Category[]> => {
  const axiosInstance = getAxiosInstance(env);

  try {
    const response = await axiosInstance.get("/categories/");
    return response.data;
  } catch (error) {
    errorHandler(error);
    throw error; // 👈 ESTO es lo que faltaba
  }
};


export const getCategoryById = async (
    id: number,
    env: "server" | "client",
): Promise<Category> => {
    const axiosInstance = getAxiosInstance(env);
    try {
        const response = await axiosInstance.get(`/categories/${id}`);
        return response.data;
    } catch (error) {
        throw errorHandler(error);
    }
};
