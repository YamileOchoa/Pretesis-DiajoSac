"use client";

import React, { useEffect, useState, useMemo } from "react";
import { Search, Pencil, Eye, Trash2, Plus } from "lucide-react";
import { getAdminBrands } from "@/libs/api/admin/adminBrandApi";
import styles from "./brands-table.module.css";

const BrandsTable: React.FC = () => {
  const [allBrands, setAllBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 6;

  useEffect(() => {
    async function init() {
      try {
        const brs = await getAdminBrands();
        setAllBrands(brs);
      } catch (e) {
        console.error("Error cargando marcas:", e);
      } finally {
        setLoading(false);
      }
    }
    init();

    const handleRefresh = () => {
      setLoading(true);
      init();
    };
    window.addEventListener("refreshBrands", handleRefresh);
    return () => window.removeEventListener("refreshBrands", handleRefresh);
  }, []);

  const filtered = useMemo(() => {
    return allBrands.filter((b: any) => {
      return b.name.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [allBrands, searchTerm]);

  const total = filtered.length;
  const totalPages = Math.ceil(total / perPage);
  const start = (currentPage - 1) * perPage;
  const pageBrands = filtered.slice(start, start + perPage);

  const pages = [];
  if (currentPage > 1) pages.push(currentPage - 1);
  pages.push(currentPage);
  if (currentPage < totalPages) pages.push(currentPage + 1);

  const openNewModal = () => window.dispatchEvent(new CustomEvent("openNewBrandModal"));
  const openEditModal = (brand: any) => window.dispatchEvent(new CustomEvent("openEditBrandModal", { detail: brand }));
  const openViewModal = (brand: any) => window.dispatchEvent(new CustomEvent("openViewBrandModal", { detail: brand }));
  const openDeleteModal = (brand: any) => window.dispatchEvent(new CustomEvent("openDeleteBrandModal", { detail: brand }));

  return (
    <div className="flex flex-col gap-6">
      <div className={styles.toolbar}>
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} size={16} />
          <input 
            type="text" 
            placeholder="Buscar marca..." 
            className={styles.searchInput}
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
          />
        </div>
        <button className={styles.btnNuevo} onClick={openNewModal}>
          <Plus size={18} /> Nueva Marca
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
              ) : pageBrands.length > 0 ? (
                pageBrands.map((b) => {
                  return (
                    <tr key={b.id}>
                      <td>
                        <img src={b.image_url} alt={b.name} className={styles.productThumb} />
                      </td>
                      <td className={styles.productName}>{b.name}</td>
                      <td>
                        <span className="text-gray-500 text-xs block max-w-[220px] overflow-hidden text-ellipsis whitespace-nowrap" title={b.image_url}>
                          {b.image_url}
                        </span>
                      </td>
                      <td>
                        <div className={styles.actions}>
                          <button 
                            className={`${styles.btnAction} ${styles.edit}`} 
                            title="Editar"
                            onClick={() => openEditModal(b)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button 
                            className={`${styles.btnAction} ${styles.view}`} 
                            title="Ver"
                            onClick={() => openViewModal(b)}
                          >
                            <Eye size={15} />
                          </button>
                          <button 
                            className={`${styles.btnAction} ${styles.delete}`} 
                            title="Eliminar"
                            onClick={() => openDeleteModal(b)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr><td colSpan={4} className={styles.loadingCell}>No se encontraron marcas</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.tableFooter}>
          <span className={styles.tableInfo}>Mostrando {pageBrands.length} de {total} marcas</span>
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

export default BrandsTable;
