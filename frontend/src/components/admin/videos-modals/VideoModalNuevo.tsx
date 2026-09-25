"use client";

import React, { useState, useEffect } from "react";
import { Plus, X } from "lucide-react";
import styles from "./modals.module.css";
import type { TrainingVideo } from "@/types/TrainingVideo";
import type { VideoCategory } from "@/types/VideoCategory";

interface VideoModalNuevoProps {
  isOpen: boolean;
  onClose: () => void;
  video?: TrainingVideo | null;
  categories: VideoCategory[];
  onSave: (data: { youtubeUrl: string; categoryId: number; isFeatured: boolean }) => Promise<void>;
  onUpdate: (data: { categoryId: number; isFeatured: boolean; isNew: boolean; isActive: boolean }) => Promise<void>;
  onCreateCategory: (name: string) => Promise<void>;
  isSaving: boolean;
  saveError: string;
}

function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

const VideoModalNuevo: React.FC<VideoModalNuevoProps> = ({
  isOpen, onClose, video, categories,
  onSave, onUpdate, onCreateCategory,
  isSaving, saveError,
}) => {
  const isEditing = !!video;

  // New modal state
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [categoryId, setCategoryId] = useState<number>(0);
  const [isFeatured, setIsFeatured] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);

  // Edit modal state
  const [editCategoryId, setEditCategoryId] = useState<number>(0);
  const [editFeatured, setEditFeatured] = useState(false);
  const [editIsNew, setEditIsNew] = useState(false);
  const [editIsActive, setEditIsActive] = useState(false);

  // New category inline form
  const [showCatForm, setShowCatForm] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [isCreatingCat, setIsCreatingCat] = useState(false);

  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setLocalError("");
      if (!isEditing) {
        setYoutubeUrl(""); setCategoryId(0); setIsFeatured(false); setPreviewId(null);
        setShowCatForm(false); setNewCatName("");
      } else if (video) {
        setEditCategoryId(video.category_id);
        setEditFeatured(video.is_featured === 1);
        setEditIsNew(video.is_new === 1);
        setEditIsActive(video.is_active === 1);
      }
    }
  }, [isOpen, video, isEditing]);

  const handleUrlChange = (val: string) => {
    setYoutubeUrl(val);
    setPreviewId(extractYouTubeId(val));
  };

  const handleSave = async () => {
    if (!isEditing) {
      if (!youtubeUrl.trim()) { setLocalError("La URL de YouTube es requerida"); return; }
      if (!categoryId) { setLocalError("La categoría es requerida"); return; }
    }
    setLocalError("");
    if (!isEditing) {
      await onSave({ youtubeUrl, categoryId, isFeatured });
    } else {
      await onUpdate({ categoryId: editCategoryId, isFeatured: editFeatured, isNew: editIsNew, isActive: editIsActive });
    }
  };

  const handleCreateCat = async () => {
    if (!newCatName.trim()) return;
    setIsCreatingCat(true);
    try {
      await onCreateCategory(newCatName.trim());
      setNewCatName(""); setShowCatForm(false);
    } finally {
      setIsCreatingCat(false);
    }
  };

  const displayError = localError || saveError;
  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} />
            <h3>{isEditing ? "EDITAR VIDEO" : "NUEVO VIDEO"}</h3>
          </div>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>

        <div className={styles.modalBody}>
          <div className={styles.modalForm}>
            {/* URL (solo en creación) */}
            {!isEditing && (
              <div className={styles.formGroup}>
                <label>URL de YouTube <span className={styles.req}>*</span></label>
                <input
                  type="text"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={youtubeUrl}
                  onChange={(e) => handleUrlChange(e.target.value)}
                />
              </div>
            )}

            {/* Categoría */}
            <div className={styles.formGroup}>
              <label>Categoría {!isEditing && <span className={styles.req}>*</span>}</label>
              <div className={styles.categoryRow}>
                <select
                  value={isEditing ? editCategoryId : categoryId}
                  onChange={(e) => isEditing
                    ? setEditCategoryId(Number(e.target.value))
                    : setCategoryId(Number(e.target.value))
                  }
                >
                  {!isEditing && <option value={0}>Seleccionar categoría...</option>}
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {!isEditing && (
                  <button
                    className={styles.btnAddCat}
                    type="button"
                    title="Nueva categoría"
                    onClick={() => setShowCatForm(!showCatForm)}
                  >
                    <Plus size={18} />
                  </button>
                )}
              </div>
            </div>

            {/* Inline nueva categoría */}
            {showCatForm && (
              <div className={styles.newCatForm}>
                <input
                  type="text"
                  placeholder="Nombre de la categoría"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreateCat()}
                />
                <button className={styles.btnCatSave} type="button" onClick={handleCreateCat} disabled={isCreatingCat}>
                  {isCreatingCat ? "..." : "Agregar"}
                </button>
                <button className={styles.btnCatCancel} type="button" onClick={() => { setShowCatForm(false); setNewCatName(""); }}>
                  <X size={14} />
                </button>
              </div>
            )}

            {/* Destacado (checkbox en creación / toggle en edición) */}
            {!isEditing ? (
              <div className={styles.formGroup}>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  <span>Marcar como destacado</span>
                </label>
              </div>
            ) : (
              <div className={`${styles.formGroup} ${styles.togglesGroup}`}>
                {([
                  { label: "Destacado", value: editFeatured, setter: setEditFeatured },
                  { label: "Nuevo", value: editIsNew, setter: setEditIsNew },
                  { label: "Activo (visible en el sitio)", value: editIsActive, setter: setEditIsActive },
                ] as const).map(({ label, value, setter }) => (
                  <label key={label} className={styles.toggleItem}>
                    <span>{label}</span>
                    <label className={styles.switch}>
                      <input type="checkbox" checked={value} onChange={(e) => setter(e.target.checked)} />
                      <span className={styles.slider} />
                    </label>
                  </label>
                ))}
              </div>
            )}

            {displayError && <div className={styles.modalError}>{displayError}</div>}

            <button className={styles.btnSave} onClick={handleSave} disabled={isSaving}>
              {isSaving ? "Guardando..." : isEditing ? "Guardar cambios" : "Guardar"}
            </button>
          </div>

          {/* Preview */}
          <div className={styles.modalPreview}>
            {isEditing && video ? (
              <div className={styles.videoCardPreview}>
                <div className={styles.vcpThumb}>
                  <img src={video.thumbnail_url} alt={video.title} />
                </div>
                <div className={styles.vcpBody}>
                  <p className={styles.vcpTitle}>{video.title}</p>
                  {video.description && <p className={styles.vcpDesc}>{video.description}</p>}
                </div>
              </div>
            ) : previewId ? (
              <div className={styles.videoCardPreview}>
                <div className={styles.vcpThumb}>
                  <img src={`https://img.youtube.com/vi/${previewId}/hqdefault.jpg`} alt="Preview" />
                </div>
              </div>
            ) : (
              <div className={`${styles.videoCardPreview} ${styles.emptyState}`}>
                <div className={styles.emptyPlaceholder}>
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="1.5">
                    <rect x="2" y="3" width="20" height="14" rx="2" />
                    <polygon points="10 8 16 11 10 14 10 8" fill="#ccc" stroke="none" />
                  </svg>
                  <span>La vista previa aparecerá al pegar la URL</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoModalNuevo;
