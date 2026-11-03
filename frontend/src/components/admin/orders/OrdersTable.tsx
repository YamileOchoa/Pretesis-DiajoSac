"use client";

import React from "react";
import { Search, Eye, ChevronLeft, ChevronRight, PackageX } from "lucide-react";
import type { AdminOrderStatus, AdminOrderSummary } from "@/types/AdminOrder";
import { OrderStatusBadge, PaymentStatusBadge } from "./OrderStatusBadge";
import styles from "./orders-table.module.css";

interface OrdersTableProps {
  orders: AdminOrderSummary[];
  loading: boolean;
  page: number;
  pages: number;
  total: number;
  statusFilter: AdminOrderStatus | "";
  searchTerm: string;
  onStatusFilterChange: (status: AdminOrderStatus | "") => void;
  onSearchChange: (search: string) => void;
  onPageChange: (page: number) => void;
  onViewDetail: (orderId: string) => void;
  actionLoading?: boolean;
}

const TABS: { label: string; value: AdminOrderStatus | "" }[] = [
  { label: "Todos", value: "" },
  { label: "Pendientes", value: "pendiente" },
  { label: "Confirmados", value: "confirmado" },
  { label: "Listos", value: "listo" },
  { label: "Entregados", value: "entregado" },
  { label: "Cancelados", value: "cancelado" },
];

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

export const OrdersTable: React.FC<OrdersTableProps> = ({
  orders,
  loading,
  page,
  pages,
  total,
  statusFilter,
  searchTerm,
  onStatusFilterChange,
  onSearchChange,
  onPageChange,
  onViewDetail,
  actionLoading,
}) => {
  return (
    <div className={styles.card}>
      {/* TOOLBAR */}
      <div className={styles.toolbar}>
        <div className={styles.filterTabs} role="tablist">
          {TABS.map((tab) => {
            const isActive = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                role="tab"
                aria-selected={isActive}
                className={`${styles.filterTab} ${
                  isActive ? styles.filterTabActive : ""
                }`}
                onClick={() => onStatusFilterChange(tab.value)}
                disabled={actionLoading}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className={styles.searchWrapper}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Buscar por ID, cliente, correo..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      {/* TABLE */}
      <div className={styles.tableWrapper}>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              <th>N° Pedido</th>
              <th>Cliente</th>
              <th>Total</th>
              <th>Ítems</th>
              <th>Estado Pago</th>
              <th>Estado Pedido</th>
              <th>Fecha</th>
              <th className={styles.actionsCell}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8}>
                  <div className={styles.loadingOverlay}>
                    <span>Cargando pedidos...</span>
                  </div>
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={8}>
                  <div className={styles.emptyState}>
                    <PackageX size={36} className={styles.emptyIcon} />
                    <p className={styles.emptyText}>No se encontraron pedidos</p>
                    <p className={styles.emptySubtext}>
                      {searchTerm
                        ? "Intenta con otro término de búsqueda"
                        : "No hay registros con los filtros seleccionados"}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const customerName =
                  [order.customer.first_name, order.customer.last_name]
                    .filter(Boolean)
                    .join(" ") || "Cliente no registrado";

                return (
                  <tr key={order.id} className={styles.tableRow}>
                    <td>
                      <span className={styles.orderId}>#{order.short_id}</span>
                    </td>
                    <td>
                      <div className={styles.customerCell}>
                        <span className={styles.customerName}>{customerName}</span>
                        <span className={styles.customerEmail}>
                          {order.customer.email}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={styles.totalAmount}>
                        S/ {Number(order.total_amount || 0).toFixed(2)}
                      </span>
                    </td>
                    <td>
                      <span className={styles.itemsCount}>
                        {order.items_count} {order.items_count === 1 ? "ítem" : "ítems"}
                      </span>
                    </td>
                    <td>
                      <PaymentStatusBadge status={order.payment_status} />
                    </td>
                    <td>
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td>
                      <span className={styles.orderDate}>
                        {formatDate(order.created_at)}
                      </span>
                    </td>
                    <td className={styles.actionsCell}>
                      <button
                        className={styles.btnDetail}
                        onClick={() => onViewDetail(order.id)}
                        disabled={actionLoading}
                        title="Ver detalle del pedido"
                      >
                        <Eye size={15} />
                        <span>Detalle</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* PAGINATION */}
      {!loading && total > 0 && (
        <div className={styles.pagination}>
          <span className={styles.pageInfo}>
            Mostrando página {page} de {pages} ({total} pedidos en total)
          </span>

          <div className={styles.pageControls}>
            <button
              className={styles.btnPage}
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1 || actionLoading}
              title="Página anterior"
            >
              <ChevronLeft size={16} />
            </button>

            {Array.from({ length: pages }, (_, i) => i + 1)
              .filter(
                (p) =>
                  p === 1 ||
                  p === pages ||
                  Math.abs(p - page) <= 1
              )
              .map((p, index, array) => {
                const prev = array[index - 1];
                const showEllipsis = prev && p - prev > 1;

                return (
                  <React.Fragment key={p}>
                    {showEllipsis && <span className={styles.pageInfo}>...</span>}
                    <button
                      className={`${styles.btnPage} ${
                        page === p ? styles.btnPageActive : ""
                      }`}
                      onClick={() => onPageChange(p)}
                      disabled={actionLoading}
                    >
                      {p}
                    </button>
                  </React.Fragment>
                );
              })}

            <button
              className={styles.btnPage}
              onClick={() => onPageChange(page + 1)}
              disabled={page >= pages || actionLoading}
              title="Página siguiente"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrdersTable;
