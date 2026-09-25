"use client";

import React from "react";
import styles from "./modals.module.css";
import type { TrainingVideo } from "@/types/TrainingVideo";

interface VideoModalVerProps {
  isOpen: boolean;
  onClose: () => void;
  video: TrainingVideo | null;
  categoryName: string;
}

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" });

const VideoModalVer: React.FC<VideoModalVerProps> = ({ isOpen, onClose, video, categoryName }) => {
  if (!isOpen || !video) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} style={{ background: "#3b82f6" }} />
            <h3>VER VIDEO</h3>
          </div>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>

        <div className={styles.modalBody}>
          <div className={styles.modalForm}>
            <div className={styles.formGroup}>
              <label>Título:</label>
              <input type="text" readOnly className={styles.readonlyField} value={video.title ?? ""} />
            </div>
            <div className={styles.formGroup}>
              <label>Descripción:</label>
              <textarea rows={4} readOnly className={styles.readonlyField} style={{ resize: "none" }} value={video.description ?? ""} />
            </div>
            <div className={styles.formGroup}>
              <label>URL de YouTube:</label>
              <input type="text" readOnly className={styles.readonlyField} style={{ fontSize: ".8rem" }} value={video.youtube_url} />
            </div>
            <div className={styles.formGroup}>
              <label>Duración:</label>
              <input type="text" readOnly className={styles.readonlyField} value={video.duration ?? ""} />
            </div>
            <div className={styles.formGroup}>
              <label>Categoría:</label>
              <input type="text" readOnly className={styles.readonlyField} value={categoryName} />
            </div>
            <div className={styles.formGroup}>
              <label>Fecha de creación:</label>
              <input type="text" readOnly className={styles.readonlyField} value={formatDate(video.created_at)} />
            </div>
            <a href={video.youtube_url} target="_blank" rel="noreferrer" className={styles.btnViewYt}>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.54 3.5 12 3.5 12 3.5s-7.54 0-9.38.55A3.02 3.02 0 0 0 .5 6.19C0 8.04 0 12 0 12s0 3.96.5 5.81a3.02 3.02 0 0 0 2.12 2.14C4.46 20.5 12 20.5 12 20.5s7.54 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14C24 15.96 24 12 24 12s0-3.96-.5-5.81zM9.75 15.5v-7l6.5 3.5-6.5 3.5z" />
              </svg>
              Ver en YouTube
            </a>
          </div>

          {/* Card preview */}
          <div className={styles.modalPreview}>
            <div className={styles.videoCardPreview}>
              <div className={styles.vcpThumb}>
                <img src={video.thumbnail_url} alt={video.title} />
              </div>
              <div className={styles.vcpBody}>
                <p className={styles.vcpTitle}>{video.title}</p>
                {video.description && <p className={styles.vcpDesc}>{video.description}</p>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoModalVer;
