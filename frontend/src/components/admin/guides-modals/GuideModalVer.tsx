"use client";

import React from "react";
import { Eye } from "lucide-react";
import styles from "./modals.module.css";
import type { GuideResponse } from "@/types/Guide";

interface GuideModalVerProps {
  isOpen: boolean;
  onClose: () => void;
  guide: GuideResponse | null;
}

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" });

const GuideModalVer: React.FC<GuideModalVerProps> = ({ isOpen, onClose, guide }) => {
  if (!isOpen || !guide) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} style={{ background: "#3b82f6" }} />
            <h3>VER BLOG DE SEGURIDAD</h3>
          </div>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>

        <div className={styles.modalBody}>
          {/* Columna izquierda: datos */}
          <div className={styles.modalForm}>
            <div className={styles.formGroup}>
              <label>Nombre:</label>
              <input type="text" readOnly className={styles.readonlyField} value={guide.title} />
            </div>
            <div className={styles.formGroup}>
              <label>Descripción:</label>
              <textarea rows={4} readOnly className={styles.readonlyField} style={{ resize: "none" }} value={guide.description} />
            </div>
            <div className={styles.formGroup}>
              <label>URL de Imagen:</label>
              <input type="text" readOnly className={styles.readonlyField} style={{ fontSize: ".8rem" }} value={guide.image_url} />
            </div>
            <div className={styles.formGroup}>
              <label>Fecha de creación:</label>
              <input type="text" readOnly className={styles.readonlyField} value={formatDate(guide.created_at)} />
            </div>
            <div className={styles.formGroup}>
              <a
                href={`/guias/${guide.id}`}
                target="_blank"
                rel="noreferrer"
                className={styles.btnViewGuide}
              >
                <Eye size={16} />
                Ver blog completo
              </a>
            </div>
          </div>

          {/* Columna derecha: card preview */}
          <div className={styles.modalPreview}>
            <div className={styles.guideCardPreview}>
              <div className={styles.gcpImage}>
                <img src={guide.image_url} alt={guide.title} />
              </div>
              <div className={styles.gcpBody}>
                <h4>{guide.title}</h4>
                <p>{guide.description}</p>
                <span className={styles.gcpLink}>Leer blog →</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuideModalVer;
