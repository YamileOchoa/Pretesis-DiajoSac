"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, FileText } from "lucide-react";
import styles from "./page.module.css";
import {
  getAdminGuideById,
  createGuide,
  updateGuide,
} from "@/libs/api/admin/adminGuideApi";

export default function AdminGuiaDetallePage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const isNew = id === "nueva";

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [showFilePreview, setShowFilePreview] = useState(false);
  const [error, setError] = useState("");

  const goBack = () => router.push("/admin/guias");

  useEffect(() => {
    if (isNew) return;
    (async () => {
      try {
        const guide = await getAdminGuideById(Number(id));
        setTitle(guide.title ?? "");
        setDescription(guide.description ?? "");
        setImageUrl(guide.image_url ?? "");
        setFileName(guide.file_name ?? "");
        setShowImagePreview(!!guide.image_url);
        setShowFilePreview(!!guide.file_name);
      } catch {
        setError("Error al cargar la guía");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isNew]);

  const validate = (): boolean => {
    if (!title.trim()) { setError("El título es requerido"); return false; }
    if (!description.trim()) { setError("La descripción es requerida"); return false; }
    if (!imageUrl.trim()) { setError("La URL de imagen es requerida"); return false; }
    if (!fileName.trim()) { setError("La URL del archivo es requerida"); return false; }
    return true;
  };

  const handleSave = async () => {
    setError("");
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        image_url: imageUrl.trim(),
        file_name: fileName.trim(),
      };
      if (isNew) {
        await createGuide(payload);
      } else {
        await updateGuide(Number(id), payload);
      }
      router.push("/admin/guias");
    } catch (e: any) {
      setError(e.message ?? "Error al guardar la guía");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white p-6 shadow-sm rounded-lg border border-gray-100">
        <div className={styles.pageHeader}>
          <button className={styles.btnBack} onClick={goBack}>
            <ChevronLeft size={16} />
            Volver
          </button>
          <div>
            <h2>{isNew ? "Nueva Guía" : "Editar Guía"}</h2>
            <p>Bienvenido de vuelta, Admin</p>
          </div>
        </div>
      </div>

      <div className={styles.formCard}>
        {loading ? (
          <p className={styles.loading}>Cargando...</p>
        ) : (
          <>
            <div className={styles.formGrid}>
              <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                <label htmlFor="guide-title">
                  Título <span className={styles.required}>*</span>
                </label>
                <input
                  id="guide-title"
                  type="text"
                  placeholder="Nombre de la guía"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className={`${styles.formGroup} ${styles.formGroupFull}`}>
                <label htmlFor="guide-desc">
                  Descripción <span className={styles.required}>*</span>
                </label>
                <textarea
                  id="guide-desc"
                  rows={4}
                  placeholder="Descripción de la guía..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="guide-img">
                  URL de Imagen <span className={styles.required}>*</span>
                </label>
                <input
                  id="guide-img"
                  type="text"
                  placeholder="https://res.cloudinary.com/..."
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setShowImagePreview(!!e.target.value.trim());
                  }}
                />
                {showImagePreview && imageUrl && (
                  <div className={styles.previewWrap}>
                    <img src={imageUrl} alt="Preview" />
                  </div>
                )}
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="guide-file">
                  URL del Archivo (PDF) <span className={styles.required}>*</span>
                </label>
                <input
                  id="guide-file"
                  type="text"
                  placeholder="https://res.cloudinary.com/..."
                  value={fileName}
                  onChange={(e) => {
                    setFileName(e.target.value);
                    setShowFilePreview(!!e.target.value.trim());
                  }}
                />
                {showFilePreview && fileName && (
                  <div className={styles.filePreview}>
                    <FileText size={20} />
                    <a href={fileName} target="_blank" rel="noreferrer">
                      Ver archivo PDF
                    </a>
                  </div>
                )}
              </div>
            </div>

            {error && <div className={styles.errorMsg}>{error}</div>}

            <div className={styles.formActions}>
              <button className={styles.btnCancel} onClick={goBack}>Cancelar</button>
              <button className={styles.btnSave} onClick={handleSave} disabled={saving}>
                {saving ? (isNew ? "Guardando..." : "Actualizando...") : "Guardar Guía"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
