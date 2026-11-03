import axiosAdminInstance from "../../axiosAdminInstance";
import type {
  AdminOrderDetail,
  AdminOrderListResponse,
  AdminOrderStatus,
  AdminOrderStatusResponse,
  OrderStatsOut,
  OrderStatusUpdate,
} from "@/types/AdminOrder";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class AdminOrderApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "AdminOrderApiError";
    this.status = status;
  }
}

function handleApiError(error: any): never {
  const status = error.response?.status;
  const detail = error.response?.data?.detail;

  if (status === 400 || status === 422) {
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
        ? detail.map((d: any) => d?.msg ?? "Dato inválido").join(", ")
        : "Datos de la solicitud inválidos.";
    throw new AdminOrderApiError(message, status);
  }

  if (status === 404) {
    throw new AdminOrderApiError("El pedido ya no existe", status);
  }

  if (status === 409) {
    throw new AdminOrderApiError(
      "Otro administrador modificó este pedido. Se recargarán los datos.",
      status
    );
  }

  // 401 y 403 son interceptados por axiosAdminInstance
  if (status === 401 || status === 403) {
    throw error;
  }

  throw new AdminOrderApiError(
    "Ha ocurrido un error al procesar el pedido. Por favor, intente nuevamente.",
    status
  );
}

export interface GetOrdersParams {
  page?: number;
  limit?: number;
  status?: AdminOrderStatus | "";
  search?: string;
  date_from?: string;
  date_to?: string;
}

export async function getAdminOrders(
  params: GetOrdersParams = {}
): Promise<AdminOrderListResponse> {
  const page = Math.max(1, Math.floor(params.page ?? 1));
  const limit = Math.min(50, Math.max(1, Math.floor(params.limit ?? 10)));

  const queryParams: Record<string, any> = {
    page,
    limit,
  };

  if (params.status) {
    queryParams.status = params.status;
  }

  if (params.search && params.search.trim()) {
    queryParams.search = params.search.trim();
  }

  if (params.date_from) {
    queryParams.date_from = params.date_from;
  }

  if (params.date_to) {
    queryParams.date_to = params.date_to;
  }

  try {
    const response = await axiosAdminInstance.get<AdminOrderListResponse>(
      "/admin/orders",
      { params: queryParams }
    );
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function getAdminOrderStats(): Promise<OrderStatsOut> {
  try {
    const response = await axiosAdminInstance.get<OrderStatsOut>(
      "/admin/orders/stats"
    );
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function getAdminOrderDetail(
  orderId: string
): Promise<AdminOrderDetail> {
  if (!orderId || !UUID_REGEX.test(orderId)) {
    throw new AdminOrderApiError("Identificador de pedido no válido", 400);
  }

  try {
    const response = await axiosAdminInstance.get<AdminOrderDetail>(
      `/admin/orders/${orderId}`
    );
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function updateAdminOrderStatus(
  orderId: string,
  payload: OrderStatusUpdate
): Promise<AdminOrderStatusResponse> {
  if (!orderId || !UUID_REGEX.test(orderId)) {
    throw new AdminOrderApiError("Identificador de pedido no válido", 400);
  }

  try {
    const response = await axiosAdminInstance.patch<AdminOrderStatusResponse>(
      `/admin/orders/${orderId}/status`,
      payload
    );
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function downloadAdminOrderReceipt(orderId: string): Promise<Blob> {
  if (!orderId || !UUID_REGEX.test(orderId)) {
    throw new AdminOrderApiError("Identificador de pedido no válido", 400);
  }

  try {
    const response = await axiosAdminInstance.get(
      `/admin/orders/${orderId}/comprobante`,
      { responseType: "blob" }
    );
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
}
