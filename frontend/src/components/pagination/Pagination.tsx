import React from "react";
import Link from "next/link";
import styles from "./pagination.module.css";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  baseUrl: string;
  className?: string;
}

const Pagination: React.FC<PaginationProps> = ({ 
  currentPage, 
  totalPages, 
  baseUrl, 
  className = "" 
}) => {
  if (totalPages <= 1) return null;

  const page = Math.max(1, Math.min(currentPage, totalPages));

  const getPageUrl = (pageNum: number) => {
    const url = new URL(baseUrl, "http://dummy.com");
    if (pageNum === 1) {
      url.searchParams.delete("page");
    } else {
      url.searchParams.set("page", pageNum.toString());
    }
    const search = url.search;
    return `${url.pathname}${search}`;
  };

  const pageRange = [1, 2, 3].filter((p) => p <= totalPages);
  const showEllipsis = totalPages > 4;

  return (
    <nav className={`${styles.pagination} ${className}`} aria-label="Navegación de páginas">
      <ul className={styles.paginationList}>
        <li className={styles.paginationItem}>
          <Link
            href={page > 1 ? getPageUrl(page - 1) : "#"}
            className={`${styles.paginationLink} ${page === 1 ? styles.disabled : ""}`}
            aria-disabled={page === 1}
          >
            Anterior
          </Link>
        </li>

        {pageRange.map((pageNum) => (
          <li key={pageNum} className={styles.paginationItem}>
            <Link
              href={pageNum === page ? "#" : getPageUrl(pageNum)}
              className={`${styles.paginationLink} ${pageNum === page ? styles.active : ""}`}
              aria-current={pageNum === page ? "page" : undefined}
            >
              {pageNum}
            </Link>
          </li>
        ))}

        {showEllipsis && (
          <li className={`${styles.paginationItem} ${styles.paginationEllipsis}`}>
            <span aria-hidden="true">…</span>
          </li>
        )}

        {totalPages > 3 && (
          <li className={styles.paginationItem}>
            <Link
              href={page === totalPages ? "#" : getPageUrl(totalPages)}
              className={`${styles.paginationLink} ${page === totalPages ? styles.active : ""}`}
            >
              {totalPages}
            </Link>
          </li>
        )}

        <li className={styles.paginationItem}>
          <Link
            href={page < totalPages ? getPageUrl(page + 1) : "#"}
            className={`${styles.paginationLink} ${page === totalPages ? styles.disabled : ""}`}
            aria-disabled={page === totalPages}
          >
            Siguiente
          </Link>
        </li>
      </ul>
    </nav>
  );
};

export default Pagination;
