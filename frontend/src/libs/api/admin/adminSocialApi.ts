import axios from "axios";
import axiosAdminInstance from "../../axiosAdminInstance";
import type {
  GeneratePostPayload,
  MetaStatus,
  SocialPost,
  UpdatePostPayload,
} from "../../../types/SocialPost";

const extractMessage = (error: unknown, fallback: string): Error => {
  const detail = axios.isAxiosError(error)
    ? error.response?.data?.detail
    : undefined;
  return new Error(typeof detail === "string" ? detail : fallback);
};

export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Ocurrió un error inesperado";

export const getMetaStatus = async (): Promise<MetaStatus> => {
  try {
    const response = await axiosAdminInstance.get("/admin/social/status");
    return response.data;
  } catch (error) {
    throw extractMessage(error, "Error al consultar la configuración de Meta");
  }
};

export const getSocialPosts = async (): Promise<SocialPost[]> => {
  try {
    const response = await axiosAdminInstance.get("/admin/social/posts");
    return response.data;
  } catch (error) {
    throw extractMessage(error, "Error al obtener las publicaciones");
  }
};

export const generateSocialPost = async (
  payload: GeneratePostPayload,
): Promise<SocialPost> => {
  try {
    // La IA y la imagen pueden tardar: se amplía el timeout de esta llamada
    const response = await axiosAdminInstance.post(
      "/admin/social/generate",
      payload,
      { timeout: 90000 },
    );
    return response.data;
  } catch (error) {
    throw extractMessage(error, "Error al generar el contenido con IA");
  }
};

export const updateSocialPost = async (
  id: string,
  payload: UpdatePostPayload,
): Promise<SocialPost> => {
  try {
    const response = await axiosAdminInstance.put(
      `/admin/social/posts/${id}`,
      payload,
    );
    return response.data;
  } catch (error) {
    throw extractMessage(error, "Error al guardar la publicación");
  }
};

export const publishSocialPost = async (
  id: string,
  networks: { facebook: boolean; instagram: boolean },
): Promise<SocialPost> => {
  try {
    // Instagram procesa la imagen antes de publicar, puede tardar
    const response = await axiosAdminInstance.post(
      `/admin/social/posts/${id}/publish`,
      networks,
      { timeout: 90000 },
    );
    return response.data;
  } catch (error) {
    throw extractMessage(error, "Error al publicar");
  }
};

export const renderSocialPostImage = async (
  id: string,
): Promise<SocialPost> => {
  try {
    // Genera el afiche con los datos del producto (usa Puppeteer en el servidor)
    const response = await axiosAdminInstance.post(
      `/admin/social/posts/${id}/render-image`,
      null,
      { timeout: 90000 },
    );
    return response.data;
  } catch (error) {
    throw extractMessage(error, "Error al generar la imagen del anuncio");
  }
};

export const deleteSocialPost = async (id: string): Promise<void> => {
  try {
    await axiosAdminInstance.delete(`/admin/social/posts/${id}`);
  } catch (error) {
    throw extractMessage(error, "Error al eliminar la publicación");
  }
};

export const uploadSocialImage = async (file: File): Promise<string> => {
  try {
    const formData = new FormData();
    formData.append("image", file);
    const response = await axiosAdminInstance.post(
      "/admin/social/upload-image",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return response.data.url;
  } catch (error) {
    throw extractMessage(error, "Error al subir la imagen");
  }
};
