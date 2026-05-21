"use client";

import React, { useEffect, useState, useMemo } from "react";
import { Search, Pencil, Eye, Trash2, Plus } from "lucide-react";
import { getAdminProducts } from "@/libs/api/admin/adminProductApi";
import { getAdminCategories } from "@/libs/api/admin/adminCategoryApi";
import { getAdminBrands } from "@/libs/api/admin/adminBrandApi";
import styles from "./productos-table.module.css";

const ProductosTable: React.FC = () => {
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 8;

  useEffect(() => {
    async function init() {
      try {
        const [products, cats, brs] = await Promise.all([
          getAdminProducts(),
          getAdminCategories(),
          getAdminBrands(),
        ]);
        setAllProducts(products);
        setCategories(cats);
        setBrands(brs);
      } catch (e) {
        console.error("Error cargando productos:", e);
      } finally {
        setLoading(false);
      }
    }
    init();

    // Event listener for refresh
    const handleRefresh = () => {
      setLoading(true);
      init();
    };
    window.addEventListener("refreshProducts", handleRefresh);
    return () => window.removeEventListener("refreshProducts", handleRefresh);
  }, []);

  const filtered = useMemo(() => {
    return allProducts.filter((p: any) => {
      const matchSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCategory = selectedCategory ? p.category?.id.toString() === selectedCategory : true;
      const matchBrand = selectedBrand ? p.brand?.id.toString() === selectedBrand : true;
      return matchSearch && matchCategory && matchBrand;
    });
  }, [allProducts, searchTerm, selectedCategory, selectedBrand]);

  const total = filtered.length;
  const totalPages = Math.ceil(total / perPage);
  const start = (currentPage - 1) * perPage;
  const pageProducts = filtered.slice(start, start + perPage);

  const pages = [];
  if (currentPage > 1) pages.push(currentPage - 1);
  pages.push(currentPage);
  if (currentPage < totalPages) pages.push(currentPage + 1);

  const openNewModal = () => window.dispatchEvent(new CustomEvent("openNewModal"));
  const openEditModal = (product: any) => window.dispatchEvent(new CustomEvent("openEditModal", { detail: product }));
  const openViewModal = (product: any) => window.dispatchEvent(new CustomEvent("openViewModal", { detail: product }));
  const openDeleteModal = (product: any) => window.dispatchEvent(new CustomEvent("openDeleteModal", { detail: product }));

  return (
    <div className="flex flex-col gap-6">
      <div className={styles.toolbar}>
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} size={16} />
          <input 
            type="text" 
            placeholder="Buscar producto..." 
            className={styles.searchInput}
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
          />
        </div>
        <select 
          className={styles.filterSelect}
          value={selectedCategory}
          onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
        >
          <option value="">Todas las categorías</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select 
          className={styles.filterSelect}
          value={selectedBrand}
          onChange={(e) => { setSelectedBrand(e.target.value); setCurrentPage(1); }}
        >
          <option value="">Todas las marcas</option>
          {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <button className={styles.btnNuevo} onClick={openNewModal}>
          <Plus size={18} /> Nuevo producto
        </button>
      </div>

      <div className={styles.card}>
        <div className={styles.tableWrapper}>
          <table className={styles.dataTable}>
            <thead>
              <tr>
                <th>PRODUCTO</th>
                <th>CATEGORÍA</th>
                <th>MARCA</th>
                <th>FICHA TÉCNICA</th>
                <th>IMAGEN</th>
                <th>ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className={styles.loadingCell}>Cargando...</td></tr>
              ) : pageProducts.length > 0 ? (
                pageProducts.map((p) => {
                  const hasPDF = p.technical_sheet_name && p.technical_sheet_name !== "" && p.technical_sheet_name !== "NA";
                  const hasImage = p.image_url && p.image_url !== "";
                  return (
                    <tr key={p.id}>
                      <td className={styles.productName}>{p.name}</td>
                      <td><span className={styles.badgeCategory}>{p.category?.name || "--"}</span></td>
                      <td>{p.brand?.name || "--"}</td>
                      <td>
                        <span className={`${styles.badgePdf} ${hasPDF ? styles.pdfOk : styles.pdfNo}`}>
                          {hasPDF ? "PDF Disponible" : "Sin PDF"}
                        </span>
                      </td>
                      <td>
                        {hasImage ? (
                          <img src={p.image_url} alt={p.name} className={styles.productThumb} />
                        ) : (
                          <span className={styles.noImage}>Sin imagen</span>
                        )}
                      </td>
                      <td>
                        <div className={styles.actions}>
                          <button 
                            className={`${styles.btnAction} ${styles.edit}`} 
                            title="Editar"
                            onClick={() => openEditModal(p)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button 
                            className={`${styles.btnAction} ${styles.view}`} 
                            title="Ver"
                            onClick={() => openViewModal(p)}
                          >
                            <Eye size={15} />
                          </button>
                          <button 
                            className={`${styles.btnAction} ${styles.delete}`} 
                            title="Eliminar"
                            onClick={() => openDeleteModal(p)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr><td colSpan={6} className={styles.loadingCell}>No se encontraron productos</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.tableFooter}>
          <span className={styles.tableInfo}>Mostrando {pageProducts.length} de {total} productos</span>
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

export default ProductosTable;
