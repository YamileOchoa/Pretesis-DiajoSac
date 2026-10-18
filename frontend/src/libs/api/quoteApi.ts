import axios from "axios";
import { apiClient } from "./apiClient";

export interface QuoteItemIn {
  product_id: number;
  quantity: number;
}

export interface QuoteRequestIn {
  sender_first_name: string;
  sender_last_name: string;
  sender_email: string;
  sender_phone: string;
  sender_company: string;
  message?: string;
  items: QuoteItemIn[];
}

export interface QuoteCreatedOut {
  id: string;
  status: string;
  items_count: number;
  detail: string;
}

export const createQuoteRequest = async (
  data: QuoteRequestIn
): Promise<QuoteCreatedOut> => {
  try {
    const response = await apiClient.post<QuoteCreatedOut>("/quotes/request", data);
    return response.data;
  } catch (error: any) {
    if (axios.isAxiosError(error) && error.response?.data?.detail) {
      const detail = error.response.data.detail;
      const message =
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
          ? detail.map((d: any) => d.msg || d.message || JSON.stringify(d)).join(", ")
          : "Error al procesar la cotización";
      throw new Error(message);
    }
    throw new Error(error?.message || "Ocurrió un error al enviar la solicitud de cotización");
  }
};
