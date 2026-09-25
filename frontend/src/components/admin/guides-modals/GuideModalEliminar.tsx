"use client";

import React from "react";
import { Trash2 } from "lucide-react";
import styles from "./modals.module.css";
import type { GuideResponse } from "@/types/Guide";

interface GuideModalEliminarProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  guide: GuideResponse | null;
  isDeleting: boolean;
  deleteError: string;
}

const GuideModalEliminar: React.FC<GuideModalEliminarProps> = ({
  isOpen, onClose, onConfirm, guide, isDeleting, deleteError,
}) => {
  if (!isOpen || !guide) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={`${styles.modal} ${styles.modalSm}`} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} style={{ background: "#ef4444" }} />
            <h3>ELIMINAR BLOG DE SEGURIDAD</h3>
          </div>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>

        <div className={styles.deleteBody}>
          <div className={styles.deleteIcon}>
            <Trash2 size={32} color="#ef4444" />
          </div>
          <p className={styles.deleteQuestion}>¿Estás seguro de eliminar este blog?</p>
          <p className={styles.deleteName}>{guide.title}</p>
          <p className={styles.deleteWarning}>Esta acción no se puede deshacer.</p>

          <div className={styles.deleteActions}>
            <button className={styles.btnCancelDel} onClick={onClose}>Cancelar</button>
            <button
              className={styles.btnDeleteConfirm}
              onClick={onConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? "Eliminando..." : "Sí, eliminar"}
            </button>
          </div>

          {deleteError && <div className={styles.modalError} style={{ marginTop: ".75rem", width: "100%" }}>{deleteError}</div>}
        </div>
      </div>
    </div>
  );
};

export default GuideModalEliminar;
