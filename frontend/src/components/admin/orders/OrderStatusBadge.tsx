"use client";

import React from "react";
import type { AdminOrderStatus } from "@/types/AdminOrder";
import styles from "./order-status-badge.module.css";

const STATUS_LABELS: Record<AdminOrderStatus, string> = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  listo: "Listo",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

interface OrderStatusBadgeProps {
  status: AdminOrderStatus;
}

export const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = ({ status }) => {
  const statusClass = styles[status] || styles.pendiente;
  const label = STATUS_LABELS[status] || status;

  return (
    <span className={`${styles.badge} ${statusClass}`}>
      <span className={styles.dot} />
      {label}
    </span>
  );
};

interface PaymentStatusBadgeProps {
  status?: string | null;
}

export const PaymentStatusBadge: React.FC<PaymentStatusBadgeProps> = ({ status }) => {
  if (!status) {
    return <span className={`${styles.badge} ${styles.pagoPendiente}`}>Sin pago</span>;
  }

  const s = status.toLowerCase();
  let statusClass = styles.pagoPendiente;
  let label = status;

  if (s === "aprobado") {
    statusClass = styles.pagoAprobado;
    label = "Aprobado";
  } else if (s === "pendiente") {
    statusClass = styles.pagoPendiente;
    label = "Pendiente";
  } else if (s === "rechazado") {
    statusClass = styles.pagoRechazado;
    label = "Rechazado";
  } else if (s === "reembolsado") {
    statusClass = styles.pagoReembolsado;
    label = "Reembolsado";
  }

  return <span className={`${styles.badge} ${statusClass}`}>{label}</span>;
};

export default OrderStatusBadge;
