import { getAxiosInstance } from "@/libs/utils/getAxiosInstance";
import axiosClientInstance from "@/libs/axiosClientInstance";
import { errorHandler } from "@/libs/utils/errorHandler";
import type { RecommendationResponse } from "@/types/Recommendation";

export const getUserRecommendations = async (
  userId: string
): Promise<RecommendationResponse> => {
  try {
    // 1. Obtenemos el token (ajusta según donde lo guardes, usualmente 'token')
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

    const response = await axiosClientInstance.get(
      `/recommendations/user/${userId}`,
      {
        headers: {
          // 2. Agregamos el peaje que pide el backend
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};

export const getRelatedProducts = async (
  env: "server" | "client",
  productId: number
): Promise<RecommendationResponse> => {
  const axiosInstance = getAxiosInstance(env);
  try {
    const response = await axiosInstance.get(
      `/recommendations/related/${productId}`
    );
    return {
      productos:
        response.data.items ||
        response.data.productos ||
        response.data.data ||
        [],
      source: response.data.source || "fallback",
    };
  } catch (error) {
    throw errorHandler(error);
  }
};
