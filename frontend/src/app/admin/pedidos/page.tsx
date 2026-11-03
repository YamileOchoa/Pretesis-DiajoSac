"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { RefreshCw, AlertTriangle, X } from "lucide-react";
import type {
  AdminOrderDetail,
  AdminOrderStatus,
  AdminOrderSummary,
  OrderStatsOut,
} from "@/types/AdminOrder";
import {
  getAdminOrders,
  getAdminOrderStats,
  getAdminOrderDetail,
  updateAdminOrderStatus,
  downloadAdminOrderReceipt,
  AdminOrderApiError,
} from "@/libs/api/admin/adminOrderApi";
import OrdersStats from "@/components/admin/orders/OrdersStats";
import OrdersTable from "@/components/admin/orders/OrdersTable";
import OrderDetailModal from "@/components/admin/orders/OrderDetailModal";
import OrderStatusModal from "@/components/admin/orders/OrderStatusModal";
import styles from "./pedidos.module.css";

export default function AdminPedidosPage() {
  // Datos principales
  const [orders, setOrders] = useState<AdminOrderSummary[]>([]);
  const [stats, setStats] = useState<OrderStatsOut | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderDetail | null>(
    null
  );

  // Paginación y filtros
  const [page, setPage] = useState<number>(1);
  const [pages, setPages] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<AdminOrderStatus | "">("");

  // Búsqueda con debounce de 400ms
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  // Estados de carga y error
  const [loadingOrders, setLoadingOrders] = useState<boolean>(true);
  const [loadingStats, setLoadingStats] = useState<boolean>(true);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  const [ordersError, setOrdersError] = useState<string>("");
  const [actionError, setActionError] = useState<string>("");
  const [refundNotice, setRefundNotice] = useState<string | null>(null);

  // Modales
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState<boolean>(false);
  const [targetStatus, setTargetStatus] = useState<AdminOrderStatus | null>(
    null
  );

  // Debounce de 400ms para el buscador
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Carga de estadísticas
  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const data = await getAdminOrderStats();
      setStats(data);
    } catch {
      // Error silencioso en stats para no bloquear la lista
    } finally {
      setLoadingStats(false);
    }
  }, []);

  // Carga de la lista de pedidos
  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    setOrdersError("");
    try {
      const data = await getAdminOrders({
        page,
        limit: 10,
        status: statusFilter || undefined,
        search: debouncedSearch || undefined,
      });
      setOrders(data.results || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
    } catch (err: any) {
      setOrdersError(
        err?.message || "No se pudieron cargar los pedidos en este momento."
      );
    } finally {
      setLoadingOrders(false);
    }
  }, [page, statusFilter, debouncedSearch]);

  // Efecto para cargar lista al cambiar página, filtro o búsqueda
  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Efecto inicial para cargar stats
  useEffect(() => {
    loadStats();
  }, [loadStats]);

  // Manejador de cambio de filtro por estado
  const handleStatusFilterChange = (newStatus: AdminOrderStatus | "") => {
    setStatusFilter(newStatus);
    setPage(1);
  };

  // Manejador de cambio de página
  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pages) {
      setPage(newPage);
    }
  };

  // Manejador para abrir detalle de un pedido
  const handleViewDetail = async (orderId: string) => {
    setLoadingDetail(true);
    setIsDetailOpen(true);
    setActionError("");

    try {
      const detail = await getAdminOrderDetail(orderId);
      setSelectedOrder(detail);
    } catch (err: any) {
      setOrdersError(err?.message || "No se pudo cargar el detalle del pedido");
      setIsDetailOpen(false);
    } finally {
      setLoadingDetail(false);
    }
  };

  // Manejador para abrir modal de confirmación de estado
  const handleOpenStatusModal = (status: AdminOrderStatus) => {
    setTargetStatus(status);
    setActionError("");
    setIsStatusModalOpen(true);
  };

  // Confirmar cambio de estado
  const handleConfirmStatusChange = async (
    status: AdminOrderStatus,
    adminNotes?: string,
    cancelReason?: string
  ) => {
    if (!selectedOrder || actionLoading) return;

    setActionLoading(true);
    setActionError("");

    try {
      const response = await updateAdminOrderStatus(selectedOrder.id, {
        status,
        admin_notes: adminNotes,
        cancel_reason: cancelReason,
      });

      // Si el backend devolvió refund_notice (cancelación con pago aprobado)
      if (response.refund_notice) {
        setRefundNotice(response.refund_notice);
      }

      // Actualizar detalle en pantalla
      setSelectedOrder(response.order);

      // Cerrar modal de confirmación
      setIsStatusModalOpen(false);

      // Recargar lista y stats
      await Promise.all([loadOrders(), loadStats()]);
    } catch (err: any) {
      if (err instanceof AdminOrderApiError && err.status === 409) {
        // Conflicto de concurrencia: recargar detalle y lista
        setActionError(
          "Otro administrador modificó este pedido. Se recargarán los datos."
        );
        try {
          const freshDetail = await getAdminOrderDetail(selectedOrder.id);
          setSelectedOrder(freshDetail);
        } catch {
          setIsDetailOpen(false);
        }
        await Promise.all([loadOrders(), loadStats()]);
      } else {
        setActionError(
          err?.message || "Error al actualizar el estado del pedido"
        );
      }
    } finally {
      setActionLoading(false);
    }
  };

  // Descarga de comprobante PDF
  const handleDownloadReceipt = async (orderId: string) => {
    try {
      const blob = await downloadAdminOrderReceipt(orderId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      const shortId = selectedOrder?.short_id || "pedido";
      link.href = url;
      link.setAttribute("download", `comprobante-${shortId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setActionError("No se pudo descargar el comprobante en este momento.");
    }
  };

  // Recarga general manual
  const handleReloadAll = () => {
    loadOrders();
    loadStats();
  };

  return (
    <div className={styles.container}>
      {/* HEADER */}
      <div className={styles.headerCard}>
        <div>
          <h1 className={styles.headerTitle}>Gestión de Pedidos</h1>
          <p className={styles.headerSubtitle}>
            Administración, control de flujo y estados de pedidos de clientes
          </p>
        </div>

        <button
          className={styles.btnReload}
          onClick={handleReloadAll}
          disabled={loadingOrders || loadingStats || actionLoading}
          title="Recargar información"
        >
          <RefreshCw
            size={16}
            className={loadingOrders || loadingStats ? "animate-spin" : ""}
          />
          <span>Recargar</span>
        </button>
      </div>

      {/* BANNER DESTACADO DE REEMBOLSO MANUAL */}
      {refundNotice && (
        <div className={styles.refundAlertBanner} role="alert">
          <div className={styles.refundAlertLeft}>
            <AlertTriangle size={24} className={styles.refundAlertIcon} />
            <div>
              <p className={styles.refundAlertTitle}>
                Acción Manual Requerida: Reembolso Pendiente
              </p>
              <p className={styles.refundAlertText}>{refundNotice}</p>
            </div>
          </div>
          <button
            className={styles.btnDismissAlert}
            onClick={() => setRefundNotice(null)}
            title="Descartar aviso"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* ERROR GENERAL DE PEDIDOS */}
      {ordersError && (
        <div className={styles.errorBanner} role="alert">
          <span>{ordersError}</span>
          <button
            className={styles.btnReload}
            onClick={loadOrders}
            style={{ padding: "0.35rem 0.75rem", fontSize: "0.8rem" }}
          >
            Reintentar
          </button>
        </div>
      )}

      {/* TARJETAS DE ESTADÍSTICAS */}
      <OrdersStats stats={stats} loading={loadingStats} />

      {/* TABLA PRINCIPAL DE PEDIDOS */}
      <OrdersTable
        orders={orders}
        loading={loadingOrders}
        page={page}
        pages={pages}
        total={total}
        statusFilter={statusFilter}
        searchTerm={searchTerm}
        onStatusFilterChange={handleStatusFilterChange}
        onSearchChange={setSearchTerm}
        onPageChange={handlePageChange}
        onViewDetail={handleViewDetail}
        actionLoading={actionLoading}
      />

      {/* MODAL DE DETALLE */}
      <OrderDetailModal
        isOpen={isDetailOpen}
        order={selectedOrder}
        loading={loadingDetail}
        actionLoading={actionLoading}
        actionError={actionError}
        onClose={() => {
          if (!actionLoading) {
            setIsDetailOpen(false);
            setActionError("");
          }
        }}
        onOpenStatusModal={handleOpenStatusModal}
        onDownloadReceipt={handleDownloadReceipt}
      />

      {/* MODAL DE CONFIRMACIÓN DE CAMBIO DE ESTADO */}
      <OrderStatusModal
        isOpen={isStatusModalOpen}
        targetStatus={targetStatus}
        orderShortId={selectedOrder?.short_id || ""}
        actionLoading={actionLoading}
        actionError={actionError}
        onClose={() => {
          if (!actionLoading) {
            setIsStatusModalOpen(false);
          }
        }}
        onConfirm={handleConfirmStatusChange}
      />
    </div>
  );
}
