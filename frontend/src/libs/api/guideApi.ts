import { getAxiosInstance } from "../utils/getAxiosInstance";
import { errorHandler } from "../utils/errorHandler";
import type { Guide } from "../../types/Guide";
export interface GuidesResponse {
  items: Guide[];
  pages: number;
}
export const getGuides = async (
  env: "server" | "client",
  page: number = 1,
  size: number = 6,
  search?: string
): Promise<GuidesResponse> => {
  const axiosInstance = getAxiosInstance(env);

  const params: any = { page, size };
  if (search) params.search = search;

  try {
    const response = await axiosInstance.get("/guides/", { params });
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
