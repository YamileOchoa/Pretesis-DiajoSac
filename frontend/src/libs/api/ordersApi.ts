import axiosClientInstance from "../axiosClientInstance";
import { errorHandler } from "../utils/errorHandler";

// ── Tipos ──────────────────────────────────────────────────────────────────

export type OrderStatus =
  | "pendiente"
  | "confirmado"
  | "listo"
  | "entregado"
  | "cancelado";

export interface OrderItemProductDetail {
  id: number;
  name: string;
  image_url?: string | null;
}

export interface OrderItemVariantDetail {
  id: number;
  size?: string | null;
  color?: string | null;
}

export interface OrderItemDetail {
  id: number;
  product_id: number;
  variant_id?: number | null;
  quantity: number;
  unit_price: number;
  product?: OrderItemProductDetail | null;
  variant?: OrderItemVariantDetail | null;
}

export interface OrderPaymentDetail {
  id: string;
  status: string;
  payment_method?: string | null;
  amount: number;
  paid_at?: string | null;
}

export interface OrderSummary {
  id: string;
  status: OrderStatus;
  total_amount: number;
  created_at: string;
  confirmed_at?: string | null;
  cancelled_at?: string | null;
  items_count: number;
  payment?: OrderPaymentDetail | null;
}

export interface OrderDetail {
  id: string;
  status: OrderStatus;
  total_amount: number;
  notes?: string | null;
  created_at: string;
  confirmed_at?: string | null;
  ready_at?: string | null;
  delivered_at?: string | null;
  cancelled_at?: string | null;
  cancel_reason?: string | null;
  items: OrderItemDetail[];
  payment?: OrderPaymentDetail | null;
}

export interface OrderListResponse {
  total: number;
  page: number;
  pages: number;
  limit: number;
  results: OrderSummary[];
}

export interface OrdersQueryParams {
  page?: number;
  limit?: number;
  status?: OrderStatus | "";
}

// ── Endpoints ─────────────────────────────────────────────────────────────

/** GET /api/orders — historial de pedidos con paginación y filtro de estado */
export const getOrdersApi = async (
  params: OrdersQueryParams = {}
): Promise<OrderListResponse> => {
  try {
    const query: Record<string, string | number> = {
      page: params.page ?? 1,
      limit: params.limit ?? 10,
    };
    if (params.status) query.status = params.status;

    const response = await axiosClientInstance.get("/orders", { params: query });
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};

/** GET /api/orders/{order_id} — detalle de un pedido */
export const getOrderDetailApi = async (
  orderId: string
): Promise<OrderDetail> => {
  try {
    const response = await axiosClientInstance.get(`/orders/${orderId}`);
    return response.data;
  } catch (error) {
    throw errorHandler(error);
  }
};
