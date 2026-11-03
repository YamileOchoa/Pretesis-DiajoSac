export type AdminOrderStatus =
  | "pendiente"
  | "confirmado"
  | "listo"
  | "entregado"
  | "cancelado";

export const VALID_TRANSITIONS: Record<AdminOrderStatus, AdminOrderStatus[]> = {
  pendiente: ["confirmado", "cancelado"],
  confirmado: ["listo", "cancelado"],
  listo: ["entregado", "cancelado"],
  entregado: [],
  cancelado: [],
};

export interface AdminCustomerOut {
  id: string;
  first_name?: string | null;
  last_name?: string | null;
  email: string;
  phone?: string | null;
  dni?: string | null;
}

export interface AdminOrderItemOut {
  product_id: number;
  product_name: string;
  image_url?: string | null;
  variant_id?: number | null;
  size?: string | null;
  color?: string | null;
  sku?: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface AdminPaymentOut {
  payment_method?: string | null;
  amount: number;
  status: string;
  paid_at?: string | null;
}

export interface AdminOrderSummary {
  id: string;
  short_id: string;
  customer: AdminCustomerOut;
  status: AdminOrderStatus;
  total_amount: number;
  items_count: number;
  payment_status?: string | null;
  created_at: string;
}

export interface AdminOrderListResponse {
  total: number;
  page: number;
  pages: number;
  limit: number;
  results: AdminOrderSummary[];
}

export interface AdminOrderDetail {
  id: string;
  short_id: string;
  customer: AdminCustomerOut;
  status: AdminOrderStatus;
  total_amount: number;
  notes?: string | null;
  admin_notes?: string | null;
  created_at: string;
  confirmed_at?: string | null;
  ready_at?: string | null;
  delivered_at?: string | null;
  cancelled_at?: string | null;
  cancel_reason?: string | null;
  items: AdminOrderItemOut[];
  payment?: AdminPaymentOut | null;
}

export interface OrderStatsOut {
  total_count: number;
  pending_count: number;
  confirmed_count: number;
  ready_count: number;
  delivered_count: number;
  cancelled_count: number;
}

export interface OrderStatusUpdate {
  status: AdminOrderStatus;
  admin_notes?: string | null;
  cancel_reason?: string | null;
}

export interface AdminOrderStatusResponse {
  order: AdminOrderDetail;
  refund_notice?: string | null;
}
