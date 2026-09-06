"use client";

import React, { useState } from "react";
import { X, Trash2 } from "lucide-react";
import { deleteCategory } from "@/libs/api/admin/adminCategoryApi";
import styles from "./modal-eliminar.module.css";

interface CategoryModalEliminarProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  category: any;
}

const CategoryModalEliminar: React.FC<CategoryModalEliminarProps> = ({ isOpen, onClose, onSuccess, category }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    if (!category) return;
    setLoading(true);
    setError("");

    try {
      await deleteCategory(category.id);
      onSuccess();
      onClose();
    } catch (e: any) {
      setError(e.message || "Error al eliminar la categoría");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !category) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} style={{ background: "#ef4444" }}></span>
            <h3>ELIMINAR CATEGORÍA</h3>
          </div>
          <button className={styles.modalClose} onClick={onClose}><X size={20} /></button>
        </div>
        
        <div className={styles.deleteBody}>
          <div className={styles.deleteIcon}>
            <Trash2 size={32} color="#ef4444" />
          </div>
          <p className={styles.deleteQuestion}>¿Estás seguro de eliminar esta categoría?</p>
          <p className={styles.deleteName}>{category.name}</p>
          <p className={styles.deleteWarning}>Esta acción no se puede deshacer.</p>
          
          <div className={styles.deleteActions}>
            <button className={styles.btnCancelDel} onClick={onClose}>Cancelar</button>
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

export default CategoryModalEliminar;
