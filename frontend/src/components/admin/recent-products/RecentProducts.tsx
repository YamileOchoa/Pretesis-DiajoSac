"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { getAdminProducts } from "@/libs/api/admin/adminProductApi";
import styles from "./recent-products.module.css";

const RecentProducts: React.FC = () => {
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const perPage = 6;

  useEffect(() => {
    async function loadProducts() {
      try {
        const products = await getAdminProducts();
        setAllProducts(products);
      } catch (e) {
        console.error("Error cargando productos:", e);
      } finally {
        setLoading(false);
      }
    }
    loadProducts();
  }, []);

  const total = allProducts.length;
  const totalPages = Math.ceil(total / perPage);
  const start = (currentPage - 1) * perPage;
  const pageProducts = allProducts.slice(start, start + perPage);

  const pages = [];
  if (currentPage > 1) pages.push(currentPage - 1);
  pages.push(currentPage);
  if (currentPage < totalPages) pages.push(currentPage + 1);

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h2>Productos recientes</h2>
          <p>Últimos productos registrados</p>
        </div>
        <Link href="/admin/productos" className={styles.verTodos}>Ver todos</Link>
      </div>
      <div className={styles.tableResponsive}>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              <th>PRODUCTO</th>
              <th>CATEGORÍA</th>
              <th>MARCA</th>
              <th>FICHA TÉCNICA</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className={styles.loadingCell}>Cargando...</td></tr>
            ) : pageProducts.length > 0 ? (
              pageProducts.map((p) => (
                <tr key={p.id}>
                  <td className={styles.productName}>{p.name}</td>
                  <td>{p.category?.name || "--"}</td>
                  <td>{p.brand?.name || "--"}</td>
                  <td className={styles.ficha}>{p.technical_sheet_name || "--"}</td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={4} className={styles.loadingCell}>No hay productos</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className={styles.tableFooter}>
        <span className={styles.tableInfo}>
          Mostrando {Math.min(perPage, total - start)} de {total} productos
        </span>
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
  );
};

export default RecentProducts;
