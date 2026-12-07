import axios from "axios";
import axiosAdminInstance from "../../axiosAdminInstance";
import type {
  QuoteDetail,
  QuoteItemPayload,
  QuoteListResponse,
  QuoteStatus,
} from "../../../types/AdminQuote";

const extractMessage = (error: unknown, fallback: string): Error => {
  const detail = axios.isAxiosError(error)
    ? error.response?.data?.detail
    : undefined;
  if (typeof detail === "string") return new Error(detail);
  if (Array.isArray(detail))
    return new Error(detail.map((d) => d?.msg ?? "Dato inválido").join(", "));
  return new Error(fallback);
};

export const quoteErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Ocurrió un error inesperado";

export const getQuotes = async (
  status?: QuoteStatus | "",
  page = 1,
): Promise<QuoteListResponse> => {
  try {
    const response = await axiosAdminInstance.get("/admin/quotes", {
      params: { status: status || undefined, page, page_size: 20 },
    });
    return response.data;
  } catch (error) {
    throw extractMessage(error, "Error al obtener las cotizaciones");
  }
};

export const getQuote = async (id: string): Promise<QuoteDetail> => {
  try {
    const response = await axiosAdminInstance.get(`/admin/quotes/${id}`);
    return response.data;
  } catch (error) {
    throw extractMessage(error, "Error al obtener la cotización");
  }
};

// Toma los productos de la solicitud (o los extrae con IA del mensaje) y carga los precios del catálogo
export const generateQuoteWithAI = async (id: string): Promise<void> => {
  try {
    await axiosAdminInstance.post(`/admin/quotes/${id}/generate`, null, {
      timeout: 90000,
    });
  } catch (error) {
    throw extractMessage(error, "Error al generar la cotización con IA");
  }
};

export const saveQuote = async (
  id: string,
  items: QuoteItemPayload[],
  adminNotes: string | null,
): Promise<void> => {
  try {
    await axiosAdminInstance.put(`/admin/quotes/${id}`, {
      items,
      admin_notes: adminNotes,
    });
  } catch (error) {
    throw extractMessage(error, "Error al guardar la cotización");
  }
};

export const createQuotePdf = async (id: string): Promise<void> => {
  try {
    await axiosAdminInstance.post(`/admin/quotes/${id}/pdf`);
  } catch (error) {
    throw extractMessage(error, "Error al generar el PDF");
  }
};

// El PDF requiere el token del admin, por eso se descarga como blob y se abre desde memoria
export const fetchQuotePdf = async (id: string): Promise<Blob> => {
  try {
    const response = await axiosAdminInstance.get(`/admin/quotes/${id}/pdf`, {
      responseType: "blob",
    });
    return response.data;
  } catch (error) {
    throw extractMessage(error, "No se pudo abrir el PDF");
  }
};

export const sendQuote = async (id: string): Promise<void> => {
  try {
    await axiosAdminInstance.post(`/admin/quotes/${id}/send`, null, {
      timeout: 90000,
    });
  } catch (error) {
    throw extractMessage(error, "Error al enviar la cotización");
  }
};

export const setQuoteResult = async (
  id: string,
  status: "aceptada" | "rechazada",
): Promise<void> => {
  try {
    await axiosAdminInstance.patch(`/admin/quotes/${id}/status`, { status });
  } catch (error) {
    throw extractMessage(error, "Error al actualizar el estado");
  }
};
