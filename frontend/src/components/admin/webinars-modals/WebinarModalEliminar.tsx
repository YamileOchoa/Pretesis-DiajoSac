"use client";

import React from "react";
import { Trash2 } from "lucide-react";
import styles from "./modals.module.css";
import type { Webinar } from "@/types/Webinar";

interface WebinarModalEliminarProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  webinar: Webinar | null;
  isDeleting: boolean;
  deleteError: string;
}

const WebinarModalEliminar: React.FC<WebinarModalEliminarProps> = ({
  isOpen, onClose, onConfirm, webinar, isDeleting, deleteError,
}) => {
  if (!isOpen || !webinar) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={`${styles.modal} ${styles.modalSm}`} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} style={{ background: "#ef4444" }} />
            <h3>ELIMINAR WEBINAR</h3>
          </div>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>

        <div className={styles.deleteBody}>
          <div className={styles.deleteIcon}>
            <Trash2 size={32} color="#ef4444" />
          </div>
          <p className={styles.deleteQuestion}>¿Estás seguro de eliminar este webinar?</p>
          <p className={styles.deleteName}>{webinar.title}</p>
          <p className={styles.deleteWarning}>Esta acción no se puede deshacer y borrará también las inscripciones asociadas.</p>

          <div className={styles.deleteActions}>
            <button className={styles.btnCancelDel} onClick={onClose}>Cancelar</button>
            <button className={styles.btnDeleteConfirm} onClick={onConfirm} disabled={isDeleting}>
              {isDeleting ? "Eliminando..." : "Sí, eliminar"}
            </button>
          </div>

          {deleteError && (
            <div className={styles.modalError} style={{ marginTop: ".75rem", width: "100%" }}>
              {deleteError}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WebinarModalEliminar;
