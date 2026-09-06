"use client";

import React, { useState, useEffect } from "react";
import { X, Trash2 } from "lucide-react";
import { deleteBrand } from "@/libs/api/admin/adminBrandApi";
import styles from "./modal-eliminar.module.css";

const BrandModalEliminar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [brand, setBrand] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const openDelete = (e: any) => {
      setBrand(e.detail);
      setError("");
      setIsOpen(true);
    };

    window.addEventListener("openDeleteBrandModal", openDelete);
    return () => window.removeEventListener("openDeleteBrandModal", openDelete);
  }, []);

  const handleDelete = async () => {
    if (!brand) return;
    setLoading(true);
    setError("");

    try {
      await deleteBrand(brand.id);
      setIsOpen(false);
      window.dispatchEvent(new CustomEvent("refreshBrands"));
    } catch (e: any) {
      setError(e.message || "Error al eliminar la marca");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !brand) return null;

  return (
    <div className={styles.modalOverlay} onClick={() => setIsOpen(false)}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} style={{ background: "#ef4444" }}></span>
            <h3>ELIMINAR MARCA</h3>
          </div>
          <button className={styles.modalClose} onClick={() => setIsOpen(false)}><X size={20} /></button>
        </div>
        
        <div className={styles.deleteBody}>
          <div className={styles.deleteIcon}>
            <Trash2 size={32} color="#ef4444" />
          </div>
          <p className={styles.deleteQuestion}>¿Estás seguro de eliminar esta marca?</p>
          <p className={styles.deleteName}>{brand.name}</p>
          <p className={styles.deleteWarning}>Esta acción no se puede deshacer.</p>
          
          <div className={styles.deleteActions}>
            <button className={styles.btnCancelDel} onClick={() => setIsOpen(false)}>Cancelar</button>
            <button 
              className={styles.btnDeleteConfirm} 
              onClick={handleDelete}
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

export default BrandModalEliminar;
