import { getAxiosInstance } from "../utils/getAxiosInstance";
import { errorHandler } from "../utils/errorHandler";
import type { Guide } from "../../types/Guide";

export const getGuides = async (
  env: "server" | "client",
  page: number = 1,
  size: number = 24
): Promise<{
  items: Guide[];
  total: number;
  page: number;
  size: number;
  pages: number;
}> => {
  const axiosInstance = getAxiosInstance(env);
  try {
    const response = await axiosInstance.get("/guides/", {
      params: {
        page,
        size,
      },
    });

    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};

export const getGuideById = async (
  env: "server" | "client",
  id: number
): Promise<Guide> => {
  const axiosInstance = getAxiosInstance(env);
  try {
    const response = await axiosInstance.get(`/guides/${id}`);
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};
