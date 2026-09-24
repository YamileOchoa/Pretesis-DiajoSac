"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, Upload } from "lucide-react";
import { createCategory, updateCategory } from "@/libs/api/admin/adminCategoryApi";
import styles from "./modal-nuevo.module.css";

interface CategoryModalNuevoProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  category?: any; // Si existe, estamos en modo edición
}

const CategoryModalNuevo: React.FC<CategoryModalNuevoProps> = ({ 
  isOpen, 
  onClose, 
  onSuccess, 
  category 
}) => {
  const isEditing = !!category;
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [currentImageUrl, setCurrentImageUrl] = useState("");
  const imgFileRef = useRef<HTMLInputElement>(null);
  const [selectedImgName, setSelectedImgName] = useState("");

  // Inicializar el formulario cuando el modal se abre o cambia la prop category
  useEffect(() => {
    if (isOpen) {
      if (category) {
        setName(category.name);
        setCurrentImageUrl(category.image_url || "");
      } else {
        setName("");
        setCurrentImageUrl("");
      }
      setSelectedImgName("");
      setError("");
      if (imgFileRef.current) imgFileRef.current.value = "";
    }
  }, [isOpen, category]);

  const uploadImage = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("upload_preset", "diajosac");
    fd.append("folder", "diajosac/categories");
    const res = await fetch("https://api.cloudinary.com/v1_1/diajosac/image/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!data.secure_url) throw new Error("Error al subir imagen");
    return data.secure_url;
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError("El nombre es requerido");
      return;
    }
    
    const file = imgFileRef.current?.files?.[0];
    if (!isEditing && !file && !currentImageUrl) {
      setError("La imagen es requerida");
      return;
    }

    setLoading(true);
    setError("");

    try {
      let image_url = currentImageUrl;
      if (file) {
        image_url = await uploadImage(file);
      }

      if (isEditing && category) {
        await updateCategory(category.id, { name, image_url });
      } else {
        await createCategory({ name, image_url });
      }

      onSuccess();
      onClose();
    } catch (e: any) {
      setError(e.message || "Error al guardar la categoría");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div 
        className={`${styles.modal} ${isEditing ? styles.editing : ""}`} 
        style={!isEditing ? { maxWidth: "500px" } : {}}
        onClick={e => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot}></span>
            <h3>{isEditing ? "EDITAR CATEGORÍA" : "NUEVA CATEGORÍA"}</h3>
          </div>
          <button className={styles.modalClose} onClick={onClose}><X size={20} /></button>
        </div>

        <div className={styles.modalBody} style={!isEditing ? { gridTemplateColumns: "1fr" } : {}}>
          <div className={styles.modalForm}>
            <div className={styles.formGroup}>
              <label>Nombre <span className={styles.req}>*</span></label>
              <input
                type="text"
                placeholder="Ej. Protección Auditiva"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>

            <div className={styles.formGroup}>
              <label>
                Imagen <span className={styles.req}>*</span>
                {isEditing && <span className="text-gray-400 font-normal text-xs ml-1">(opcional — reemplaza la actual)</span>}
              </label>
              <label className={styles.uploadField} htmlFor="catImageFile">
                <span>{selectedImgName || (isEditing ? "Subir nueva imagen (opcional)" : "Subir imagen de la categoría")}</span>
                <Upload size={18} />
              </label>
              <input
                id="catImageFile"
                type="file"
                accept="image/*"
                className="hidden"
                ref={imgFileRef}
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setSelectedImgName(file.name);
                    const reader = new FileReader();
                    reader.onload = (ev) => setCurrentImageUrl(ev.target?.result as string);
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </div>

            {error && <div className={styles.modalError}>{error}</div>}
            <button className={styles.btnSave} onClick={handleSave} disabled={loading}>
              {loading ? "Guardando..." : (isEditing ? "Guardar cambios" : "Guardar")}
            </button>
          </div>

          {isEditing && (
            <div className={styles.modalPreview}>
              <div className={styles.previewBox}>
                <img src={currentImageUrl || "/assets/nuevoproducto.png"} alt="Preview" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CategoryModalNuevo;
