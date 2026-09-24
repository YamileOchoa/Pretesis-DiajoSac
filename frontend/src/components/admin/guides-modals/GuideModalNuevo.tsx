"use client";

import React, { useRef, useState, useEffect } from "react";
import { X, Upload } from "lucide-react";
import styles from "./modals.module.css";
import type { GuideResponse } from "@/types/Guide";

interface GuideModalNuevoProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  guide?: GuideResponse | null; // null = crear, objeto = editar
  // Cloudinary + API se pasan como callbacks desde page.tsx
  onSave: (params: {
    title: string;
    description: string;
    imgFile: File | null;
    docxFile: File | null;
    currentImageUrl: string;
    currentFileName: string;
  }) => Promise<void>;
  isSaving: boolean;
  saveError: string;
}

const GuideModalNuevo: React.FC<GuideModalNuevoProps> = ({
  isOpen,
  onClose,
  onSuccess,
  guide,
  onSave,
  isSaving,
  saveError,
}) => {
  const isEditing = !!guide;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imgLabel, setImgLabel] = useState("");
  const [fileLabel, setFileLabel] = useState("");
  const [localError, setLocalError] = useState("");

  const imgRef = useRef<HTMLInputElement>(null);
  const docxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(guide?.title ?? "");
      setDescription(guide?.description ?? "");
      setImgLabel("");
      setFileLabel("");
      setLocalError("");
      if (imgRef.current) imgRef.current.value = "";
      if (docxRef.current) docxRef.current.value = "";
    }
  }, [isOpen, guide]);

  const handleSave = async () => {
    if (!title.trim()) { setLocalError("El nombre es requerido"); return; }
    if (!description.trim()) { setLocalError("La descripción es requerida"); return; }
    const imgFile = imgRef.current?.files?.[0] ?? null;
    const docxFile = docxRef.current?.files?.[0] ?? null;
    if (!isEditing && !imgFile) { setLocalError("La imagen es requerida"); return; }
    if (!isEditing && !docxFile) { setLocalError("El archivo Word es requerido"); return; }

    setLocalError("");
    await onSave({
      title: title.trim(),
      description: description.trim(),
      imgFile,
      docxFile,
      currentImageUrl: guide?.image_url ?? "",
      currentFileName: guide?.file_name ?? "",
    });
  };

  const displayError = localError || saveError;

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} />
            <h3>{isEditing ? "EDITAR BLOG DE SEGURIDAD" : "NUEVO BLOG DE SEGURIDAD"}</h3>
          </div>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>

        <div className={styles.modalBody}>
          <div className={styles.modalForm}>
            <div className={styles.formGroup}>
              <label>Nombre <span className={styles.req}>*</span></label>
              <input
                type="text"
                placeholder="Protección de la Piel ante Agentes Químicos"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className={styles.formGroup}>
              <label>Descripción <span className={styles.req}>*</span></label>
              <textarea
                rows={4}
                placeholder="Descripción del blog de seguridad..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className={styles.formGroup}>
              <label>
                Imagen <span className={styles.req}>*</span>
                {isEditing && <span className={styles.optional}> (opcional — reemplaza la actual)</span>}
              </label>
              <label className={styles.uploadField} htmlFor="guide-img-file">
                <span>{imgLabel || (isEditing ? "Subir nueva imagen" : "Subir imagen del blog")}</span>
                <Upload size={18} />
              </label>
              <input
                id="guide-img-file"
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                ref={imgRef}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setImgLabel(f.name);
                }}
              />
            </div>

            <div className={styles.formGroup}>
              <label>
                Archivo Word (.docx) <span className={styles.req}>*</span>
                {isEditing && <span className={styles.optional}> (opcional — regenera el PDF)</span>}
              </label>
              <label className={styles.uploadField} htmlFor="guide-docx-file">
                <span>{fileLabel || (isEditing ? "Subir nuevo Word (.docx)" : "Subir archivo Word (.docx)")}</span>
                <Upload size={18} />
              </label>
              <input
                id="guide-docx-file"
                type="file"
                accept=".doc,.docx,application/msword"
                style={{ display: "none" }}
                ref={docxRef}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setFileLabel(f.name);
                }}
              />
            </div>

            {displayError && <div className={styles.modalError}>{displayError}</div>}

            <button
              className={styles.btnSave}
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? "Guardando..." : isEditing ? "Guardar cambios" : "Guardar"}
            </button>
          </div>

          <div className={styles.modalPreview}>
            <div className={styles.previewBox}>
              <img
                src={guide?.image_url || "/assets/nuevaguia.png"}
                alt="Preview"
                onError={(e) => { (e.target as HTMLImageElement).src = "/assets/nuevaguia.png"; }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuideModalNuevo;
