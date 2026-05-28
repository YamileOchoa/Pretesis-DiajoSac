import { useState, useEffect, useCallback } from "react";
import { getOrdersApi, type OrderStatus, type OrderListResponse } from "@/libs/api/ordersApi";

export function useOrders(initialLimit = 10) {
  const [data, setData] = useState<OrderListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<"" | OrderStatus>("");
  const [page, setPage] = useState(1);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getOrdersApi({
        page,
        limit: initialLimit,
        status: statusFilter || undefined,
      });
      setData(result);
    } catch (err: any) {
      setError(err.message || "Error al cargar los pedidos");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, initialLimit]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleFilterChange = (value: "" | OrderStatus) => {
    setStatusFilter(value);
    setPage(1); // Resetear a primera página al cambiar filtro
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return {
    data,
    loading,
    error,
    statusFilter,
    page,
    limit: initialLimit,
    fetchOrders,
    handleFilterChange,
    handlePageChange,
  };
}
