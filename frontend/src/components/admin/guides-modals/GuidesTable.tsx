"use client";

import React, { useState, useMemo } from "react";
import { Search, Pencil, Eye, Trash2, Plus } from "lucide-react";
import styles from "./table.module.css";
import type { GuideResponse } from "@/types/Guide";

interface GuidesTableProps {
  guides: GuideResponse[];
  total: number;
  loading: boolean;
  currentPage: number;
  totalPages: number;
  searchValue: string;
  onSearchChange: (val: string) => void;
  onPageChange: (page: number) => void;
  onNew: () => void;
  onEdit: (guide: GuideResponse) => void;
  onView: (guide: GuideResponse) => void;
  onDelete: (guide: GuideResponse) => void;
}

const truncate = (s: string, n = 30) => s?.length > n ? s.substring(0, n) + "…" : (s ?? "—");
const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" });

const GuidesTable: React.FC<GuidesTableProps> = ({
  guides, total, loading, currentPage, totalPages,
  searchValue, onSearchChange, onPageChange,
  onNew, onEdit, onView, onDelete,
}) => {
  // Pagination range
  const pages: (number | "...")[] = [];
  if (totalPages > 1) {
    const delta = 1;
    let prev = 0;
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - delta && i <= currentPage + delta)) {
        if (prev && i - prev > 1) pages.push("...");
        pages.push(i);
        prev = i;
      }
    }
  }

  return (
    <div>
      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} size={16} />
          <input
            type="text"
            placeholder="Buscar blog de seguridad..."
            className={styles.searchInput}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        <button className={styles.btnNew} onClick={onNew}>
          <Plus size={18} /> Nuevo Blog de Seguridad
        </button>
      </div>

      {/* Table */}
      <div className={styles.tableCard}>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              <th>BLOG DE SEGURIDAD</th>
              <th>DESCRIPCIÓN</th>
              <th>IMAGEN URL</th>
              <th>PDF URL</th>
              <th>CREADO</th>
              <th>ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className={styles.loadingCell}>Cargando...</td></tr>
            ) : guides.length === 0 ? (
              <tr><td colSpan={6} className={styles.loadingCell}>No se encontraron guías</td></tr>
            ) : (
              guides.map((g) => (
                <tr key={g.id}>
                  <td className={styles.tdTitle} title={g.title}>{truncate(g.title, 30)}</td>
                  <td className={styles.tdDesc} title={g.description}>{truncate(g.description, 30)}</td>
                  <td className={styles.tdUrl} title={g.image_url}>{truncate(g.image_url, 22)}</td>
                  <td className={styles.tdUrl} title={g.file_name}>{truncate(g.file_name, 22)}</td>
                  <td className={styles.tdDate}>{formatDate(g.created_at)}</td>
                  <td>
                    <div className={styles.actions}>
                      <button
                        className={`${styles.btnAction} ${styles.edit}`}
                        title="Editar"
                        onClick={() => onEdit(g)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        className={`${styles.btnAction} ${styles.view}`}
                        title="Ver"
                        onClick={() => onView(g)}
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        className={`${styles.btnAction} ${styles.delete}`}
                        title="Eliminar"
                        onClick={() => onDelete(g)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Footer */}
        <div className={styles.tableFooter}>
          <span className={styles.countLabel}>
            Mostrando {guides.length} de {total} guías
          </span>
          {totalPages > 1 && (
            <div className={styles.pagination}>
              <button
                className={styles.pageBtn}
                disabled={currentPage === 1}
                onClick={() => onPageChange(currentPage - 1)}
              >
                ‹
              </button>
              {pages.map((p, idx) =>
                p === "..." ? (
                  <span key={`dots-${idx}`} className={styles.pageDots}>···</span>
                ) : (
                  <button
                    key={p}
                    className={`${styles.pageBtn} ${p === currentPage ? styles.active : ""}`}
                    onClick={() => onPageChange(Number(p))}
                  >
                    {p}
                  </button>
                )
              )}
              <button
                className={styles.pageBtn}
                disabled={currentPage === totalPages}
                onClick={() => onPageChange(currentPage + 1)}
              >
                ›
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GuidesTable;
