"use client";

import React, { useState, useEffect } from "react";
import { X, Trash2 } from "lucide-react";
import { deleteProduct } from "@/libs/api/admin/adminProductApi";
import styles from "./modal-eliminar.module.css";

const ModalEliminar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const openDelete = (e: any) => {
      setProduct(e.detail);
      setIsOpen(true);
      setError("");
    };
    window.addEventListener("openDeleteModal", openDelete);
    return () => window.removeEventListener("openDeleteModal", openDelete);
  }, []);

  const handleConfirm = async () => {
    if (!product) return;
    setLoading(true);
    setError("");
    try {
      await deleteProduct(product.id);
      setIsOpen(false);
      window.dispatchEvent(new CustomEvent("refreshProducts"));
    } catch (e: any) {
      setError(e.message || "Error al eliminar el producto");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !product) return null;

  return (
    <div className={styles.modalOverlay} onClick={() => setIsOpen(false)}>
      <div className={`${styles.modal} ${styles.modalSm}`} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} style={{ backgroundColor: "#ef4444" }}></span>
            <h3>ELIMINAR PRODUCTO</h3>
          </div>
          <button className={styles.modalClose} onClick={() => setIsOpen(false)}><X size={20} /></button>
        </div>
        
        <div className={styles.deleteBody}>
          <div className={styles.deleteIcon}>
            <Trash2 size={32} color="#ef4444" />
          </div>
          <p className={styles.deleteQuestion}>¿Estás seguro de eliminar este producto?</p>
          <p className={styles.deleteName}>{product.name}</p>
          <p className={styles.deleteWarning}>Esta acción no se puede deshacer.</p>
          
          <div className={styles.deleteActions}>
            <button className={styles.btnCancelDel} onClick={() => setIsOpen(false)}>Cancelar</button>
            <button 
              className={styles.btnDeleteConfirm} 
              onClick={handleConfirm} 
              disabled={loading}
            >
              {loading ? "Eliminando..." : "Sí, eliminar"}
            </button>
          </div>

          {error && <div className={styles.modalError}>{error}</div>}
        </div>
      </div>
    </div>
  );
};

export default ModalEliminar;
