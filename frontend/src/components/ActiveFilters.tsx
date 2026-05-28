"use client";

import React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { X } from "lucide-react";
import styles from "./active-filters.module.css";

interface FilterItem {
  id: number | string;
  type: "category" | "brand" | "price";
  name: string;
}

interface ActiveFiltersProps {
  filters: FilterItem[];
  baseUrl: string;
  className?: string;
}

const ActiveFilters: React.FC<ActiveFiltersProps> = ({ filters = [], baseUrl, className = "" }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  if (filters.length === 0) return null;

  const removeFilter = (type: string, id: number | string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (type === "price") {
      params.delete("min_price");
      params.delete("max_price");
    } else {
      const currentValues = params.get(type)?.split(",") || [];
      const newValues = currentValues.filter(val => val !== id.toString());
      
      if (newValues.length > 0) {
        params.set(type, newValues.join(","));
      } else {
        params.delete(type);
      }
    }
    
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  const clearAll = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("category");
    params.delete("brand");
    params.delete("min_price");
    params.delete("max_price");
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className={`${styles.activeFilters} ${className}`}>
      <div className={styles.filtersHeader}>
        <h3 className={styles.filtersTitle}>Filtros activos:</h3>
        <button onClick={clearAll} className={styles.clearAll}>
          Limpiar todos
        </button>
      </div>

      <div className={styles.filtersList}>
        {filters.map((filter) => (
          <button
            key={`${filter.type}-${filter.id}`}
            className={styles.filterTag}
            onClick={() => removeFilter(filter.type, filter.id)}
            aria-label={`Quitar filtro ${filter.name}`}
          >
            <span className={styles.filterName}>{filter.name}</span>
            <X className={styles.removeIcon} size={14} />
          </button>
        ))}
      </div>
    </div>
  );
};

export default ActiveFilters;
