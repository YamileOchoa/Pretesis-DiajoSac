"use client";

import React, { useEffect, useState, useMemo } from "react";
import { Search, Pencil, Eye, Trash2, Plus } from "lucide-react";
import { getAdminCategories } from "@/libs/api/admin/adminCategoryApi";
import styles from "./categories-table.module.css";

interface CategoriesTableProps {
  refreshKey: number;
  onNew: () => void;
  onEdit: (category: any) => void;
  onView: (category: any) => void;
  onDelete: (category: any) => void;
}

const CategoriesTable: React.FC<CategoriesTableProps> = ({ 
  refreshKey, 
  onNew, 
  onEdit, 
  onView, 
  onDelete 
}) => {
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 6;

  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        const cats = await getAdminCategories();
        setAllCategories(cats);
      } catch (e) {
        console.error("Error cargando categorías:", e);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [refreshKey]); // Recargar si refreshKey cambia

  const filtered = useMemo(() => {
    return allCategories.filter((c: any) => {
      return c.name.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [allCategories, searchTerm]);

  const total = filtered.length;
  const totalPages = Math.ceil(total / perPage);
  const start = (currentPage - 1) * perPage;
  const pageCategories = filtered.slice(start, start + perPage);

  const pages = [];
  if (currentPage > 1) pages.push(currentPage - 1);
  pages.push(currentPage);
  if (currentPage < totalPages) pages.push(currentPage + 1);

  return (
    <div className="flex flex-col gap-6">
      <div className={styles.toolbar}>
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} size={16} />
          <input 
            type="text" 
            placeholder="Buscar categoría..." 
            className={styles.searchInput}
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
          />
        </div>
        <button className={styles.btnNuevo} onClick={onNew}>
          <Plus size={18} /> Nueva Categoría
        </button>
      </div>

      <div className={styles.card}>
        <div className={styles.tableWrapper}>
          <table className={styles.dataTable}>
            <thead>
              <tr>
                <th>IMAGEN</th>
                <th>NOMBRE</th>
                <th>URL IMAGEN</th>
                <th>ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className={styles.loadingCell}>Cargando...</td></tr>
              ) : pageCategories.length > 0 ? (
                pageCategories.map((c) => {
                  return (
                    <tr key={c.id}>
                      <td>
                        <img src={c.image_url} alt={c.name} className={styles.productThumb} />
                      </td>
                      <td className={styles.productName}>{c.name}</td>
                      <td>
                        <span className="text-gray-500 text-xs block max-w-[220px] overflow-hidden text-ellipsis whitespace-nowrap" title={c.image_url}>
                          {c.image_url}
                        </span>
                      </td>
                      <td>
                        <div className={styles.actions}>
                          <button 
                            className={`${styles.btnAction} ${styles.edit}`} 
                            title="Editar"
                            onClick={() => onEdit(c)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button 
                            className={`${styles.btnAction} ${styles.view}`} 
                            title="Ver"
                            onClick={() => onView(c)}
                          >
                            <Eye size={15} />
                          </button>
                          <button 
                            className={`${styles.btnAction} ${styles.delete}`} 
                            title="Eliminar"
                            onClick={() => onDelete(c)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr><td colSpan={4} className={styles.loadingCell}>No se encontraron categorías</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.tableFooter}>
          <span className={styles.tableInfo}>Mostrando {pageCategories.length} de {total} categorías</span>
          <div className={styles.pagination}>
            <button 
              className={styles.pageBtn} 
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => p - 1)}
            >
              ‹
            </button>
            <div className={styles.pageNumbers}>
              {pages.map((p) => (
                <button
                  key={p}
                  className={`${styles.pageNum} ${p === currentPage ? styles.active : ""}`}
                  onClick={() => setCurrentPage(p)}
                >
                  {p}
                </button>
              ))}
            </div>
            <button 
              className={styles.pageBtn} 
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => setCurrentPage(p => p + 1)}
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoriesTable;
