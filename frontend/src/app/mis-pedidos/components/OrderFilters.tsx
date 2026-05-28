import React from "react";
import type { OrderStatus } from "@/libs/api/ordersApi";
import styles from "../mis-pedidos.module.css";

const FILTERS: { label: string; value: "" | OrderStatus }[] = [
  { label: "Todos", value: "" },
  { label: "Entregados", value: "entregado" },
  { label: "En proceso", value: "confirmado" },
  { label: "Pendientes", value: "pendiente" },
  { label: "Cancelados", value: "cancelado" },
];

interface OrderFiltersProps {
  statusFilter: "" | OrderStatus;
  onChange: (value: "" | OrderStatus) => void;
}

export function OrderFilters({ statusFilter, onChange }: OrderFiltersProps) {
  return (
    <div className={styles.filterBar} role="group" aria-label="Filtrar por estado">
      {FILTERS.map((f) => (
        <button
          key={f.value}
          className={`${styles.filterBtn} ${statusFilter === f.value ? styles.filterBtnActive : ""}`}
          onClick={() => onChange(f.value)}
          aria-pressed={statusFilter === f.value}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}
