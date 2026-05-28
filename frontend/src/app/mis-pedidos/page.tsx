"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ClipboardList,Home,ChevronRight, Package,ShoppingBag,} from "lucide-react";
import Navbar from "@/components/navbar/navbar";
import { OrderCard } from "./components/OrderCard";
import { OrderDetailModal } from "./components/OrderDetailModal";
import { OrderFilters } from "./components/OrderFilters";
import { Pagination } from "./components/Pagination";
import { useOrders } from "./hooks/useOrders";
import styles from "./mis-pedidos.module.css";
import type { OrderStatus } from "@/libs/api/ordersApi";

const STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  listo: "Listo",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

function SkeletonCard() {
  return (
    <div className={styles.skeletonCard}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <div className={`${styles.skeletonLine} ${styles.skeletonShort}`} />
        <div className={`${styles.skeletonLine}`} style={{ width: 80, height: 26, borderRadius: 999 }} />
      </div>
      <div className={`${styles.skeletonLine} ${styles.skeletonMed}`} />
      <div className={`${styles.skeletonLine} ${styles.skeletonFull}`} />
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
        <div className={`${styles.skeletonLine}`} style={{ width: 110, height: 34 }} />
        <div className={`${styles.skeletonLine}`} style={{ width: 130, height: 34 }} />
      </div>
    </div>
  );
}

// ── Página principal ──────────────────────────────────────────────────────

export default function MisPedidosPage() {
  const {
    data,
    loading,
    error,
    statusFilter,
    page,
    limit,
    fetchOrders,
    handleFilterChange,
    handlePageChange,
  } = useOrders(5); // Usar limit de 5 por página (o 10, según prefieras)

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  return (
    <div className={styles.pageWrapper}>
      <Navbar hasHero={false} />
      <main className={styles.mainContainer}>
        <div className={styles.contentLimit}>

          {/* Header */}
          <div className={styles.headerSection}>
            <div className={styles.headerTop}>
              <div className={styles.headerIcon}>
                <ClipboardList size={26} />
              </div>
              <div>
                <h1 className={styles.headerTitle}>Mis pedidos</h1>
                <nav className={styles.breadcrumb} aria-label="Migas de pan">
                  <Link href="/"><Home size={13} /> Inicio</Link>
                  <ChevronRight size={11} />
                  <span className={styles.breadcrumbActive}>Mis pedidos</span>
                </nav>
              </div>
            </div>
          </div>

          {/* Filtros */}
          <OrderFilters
            statusFilter={statusFilter}
            onChange={handleFilterChange}
          />

          {/* Contenido */}
          {loading && (
            <div className={styles.ordersList}>
              {[1, 2, 3].map((n) => <SkeletonCard key={n} />)}
            </div>
          )}

          {!loading && error && (
            <div className={styles.stateBox}>
              <div className={styles.stateIcon} style={{ background: "#fef2f2", color: "#ef4444" }}>
                <Package size={32} />
              </div>
              <h2 className={styles.stateTitle}>No se pudieron cargar los pedidos</h2>
              <p className={styles.stateText}>{error}</p>
              <button className={styles.btnPrimary} onClick={fetchOrders}>
                Reintentar
              </button>
            </div>
          )}

          {!loading && !error && data && data.results.length === 0 && (
            <div className={styles.stateBox}>
              <div className={styles.stateIcon}>
                <ShoppingBag size={32} />
              </div>
              <h2 className={styles.stateTitle}>
                {statusFilter
                  ? `No tienes pedidos "${STATUS_LABELS[statusFilter]}"`
                  : "Aún no tienes pedidos"}
              </h2>
              <p className={styles.stateText}>
                {statusFilter
                  ? "Prueba seleccionando otro filtro."
                  : "Explora nuestro catálogo y realiza tu primer pedido."}
              </p>
              {!statusFilter && (
                <Link href="/productos" className={styles.btnPrimary}>
                  <ShoppingBag size={16} />
                  Explorar productos
                </Link>
              )}
              {statusFilter && (
                <button className={styles.btnPrimary} onClick={() => handleFilterChange("")}>
                  Ver todos los pedidos
                </button>
              )}
            </div>
          )}

          {!loading && !error && data && data.results.length > 0 && (
            <>
              <div className={styles.ordersList}>
                {data.results.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onViewDetail={setSelectedOrderId}
                  />
                ))}
              </div>

              <Pagination
                page={data.page}
                pages={data.pages}
                total={data.total}
                limit={limit}
                onChange={handlePageChange}
              />
            </>
          )}

        </div>
      </main>

      {/* Modal de detalle */}
      {selectedOrderId && (
        <OrderDetailModal
          orderId={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
        />
      )}
    </div>
  );
}
