import React from "react";
import { Calendar, Package, FileText } from "lucide-react";
import type { OrderSummary, OrderStatus } from "@/libs/api/ordersApi";
import styles from "../mis-pedidos.module.css";

const STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  listo: "Listo",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

const STATUS_CLASS: Record<OrderStatus, string> = {
  pendiente: styles.statusPendiente,
  confirmado: styles.statusConfirmado,
  listo: styles.statusListo,
  entregado: styles.statusEntregado,
  cancelado: styles.statusCancelado,
};

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatOrderId(id: string): string {
  const short = id.replace(/-/g, "").toUpperCase().slice(0, 10);
  return `# ${short}`;
}

export function StatusChip({ status }: { status: OrderStatus }) {
  return (
    <span className={`${styles.statusChip} ${STATUS_CLASS[status] ?? ""}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

interface OrderCardProps {
  order: OrderSummary;
  onViewDetail: (id: string) => void;
}

export function OrderCard({ order, onViewDetail }: OrderCardProps) {
  const itemCount = order.items_count ?? 0;

  return (
    <article className={styles.orderCard}>
      {/* Header */}
      <div className={styles.cardHeader}>
        <div className={styles.orderMeta}>
          <span className={styles.orderId}>{formatOrderId(order.id)}</span>
          <span className={styles.orderDate}>
            <Calendar size={11} />
            {formatDate(order.created_at)}
          </span>
        </div>
        <StatusChip status={order.status} />
      </div>

      <div className={styles.cardItems}>
        <div className={styles.orderItem}>
          <div className={styles.itemThumb}>
            <Package size={18} />
          </div>
          <div className={styles.itemInfo}>
            <p className={styles.itemName}>
              {itemCount} producto{itemCount !== 1 ? "s" : ""} en este pedido
            </p>
            <p className={styles.itemVariant}>
              Ver detalle para más información
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className={styles.cardFooter}>
        <div>
          <p className={styles.totalLabel}>Total del pedido</p>
          <p className={styles.totalAmount}>S/ {Number(order.total_amount ?? 0).toFixed(2)}</p>
        </div>
        <div className={styles.cardActions}>
          <button
            className={styles.btnReceipt}
            disabled
            title="Próximamente disponible"
            aria-disabled="true"
          >
            <FileText size={13} />
            Comprobante
          </button>
          <button
            className={styles.btnDetail}
            onClick={() => onViewDetail(order.id)}
            aria-label={`Ver detalle del pedido ${formatOrderId(order.id)}`}
          >
            Ver detalle
          </button>
        </div>
      </div>
    </article>
  );
}
