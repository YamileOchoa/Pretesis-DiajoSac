import React from "react";
import { ChevronLeft, ChevronRight as ChevronRightIcon } from "lucide-react";
import styles from "../mis-pedidos.module.css";

interface PaginationProps {
  page: number;
  pages: number;
  total: number;
  limit: number;
  onChange: (p: number) => void;
}

export function Pagination({ page, pages, total, limit, onChange }: PaginationProps) {
  if (pages <= 1) return null;

  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  // Generar rango de páginas (máx 5 visibles)
  const range: (number | "…")[] = [];
  if (pages <= 5) {
    for (let i = 1; i <= pages; i++) range.push(i);
  } else {
    range.push(1);
    if (page > 3) range.push("…");
    for (let i = Math.max(2, page - 1); i <= Math.min(pages - 1, page + 1); i++) range.push(i);
    if (page < pages - 2) range.push("…");
    range.push(pages);
  }

  return (
    <nav className={styles.pagination} aria-label="Paginación de pedidos">
      <button
        className={styles.pageBtn}
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        aria-label="Página anterior"
      >
        <ChevronLeft size={15} />
      </button>

      {range.map((item, idx) =>
        item === "…" ? (
          <span key={`ellipsis-${idx}`} style={{ padding: "0 4px", color: "#94a3b8" }}>…</span>
        ) : (
          <button
            key={item}
            className={`${styles.pageBtn} ${page === item ? styles.pageBtnActive : ""}`}
            onClick={() => onChange(item as number)}
            aria-label={`Página ${item}`}
            aria-current={page === item ? "page" : undefined}
          >
            {item}
          </button>
        )
      )}

      <button
        className={styles.pageBtn}
        onClick={() => onChange(page + 1)}
        disabled={page === pages}
        aria-label="Página siguiente"
      >
        <ChevronRightIcon size={15} />
      </button>

      <span className={styles.paginationInfo}>
        {from}–{to} de {total} pedidos
      </span>
    </nav>
  );
}
