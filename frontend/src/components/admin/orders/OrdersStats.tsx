"use client";

import React from "react";
import {
  ShoppingBag,
  Clock,
  CheckCircle,
  PackageCheck,
  Truck,
  XCircle,
} from "lucide-react";
import type { OrderStatsOut } from "@/types/AdminOrder";
import styles from "./orders-stats.module.css";

interface OrdersStatsProps {
  stats: OrderStatsOut | null;
  loading?: boolean;
}

export const OrdersStats: React.FC<OrdersStatsProps> = ({ stats, loading }) => {
  const items = [
    {
      key: "total",
      label: "Total Pedidos",
      count: stats?.total_count ?? 0,
      icon: <ShoppingBag size={20} />,
      cardClass: styles.cardTotal,
    },
    {
      key: "pendiente",
      label: "Pendientes",
      count: stats?.pending_count ?? 0,
      icon: <Clock size={20} />,
      cardClass: styles.cardPendiente,
    },
    {
      key: "confirmado",
      label: "Confirmados",
      count: stats?.confirmed_count ?? 0,
      icon: <CheckCircle size={20} />,
      cardClass: styles.cardConfirmado,
    },
    {
      key: "listo",
      label: "Listos para entrega",
      count: stats?.ready_count ?? 0,
      icon: <PackageCheck size={20} />,
      cardClass: styles.cardListo,
    },
    {
      key: "entregado",
      label: "Entregados",
      count: stats?.delivered_count ?? 0,
      icon: <Truck size={20} />,
      cardClass: styles.cardEntregado,
    },
    {
      key: "cancelado",
      label: "Cancelados",
      count: stats?.cancelled_count ?? 0,
      icon: <XCircle size={20} />,
      cardClass: styles.cardCancelado,
    },
  ];

  return (
    <div className={styles.grid}>
      {items.map((item) => (
        <div key={item.key} className={`${styles.card} ${item.cardClass}`}>
          <div className={styles.iconWrapper}>{item.icon}</div>
          <div className={styles.info}>
            <span className={styles.count}>
              {loading ? "..." : item.count}
            </span>
            <p className={styles.label}>{item.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default OrdersStats;
