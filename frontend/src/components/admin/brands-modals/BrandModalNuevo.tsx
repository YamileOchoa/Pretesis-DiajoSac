"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, Upload } from "lucide-react";
import { createBrand, updateBrand } from "@/libs/api/admin/adminBrandApi";
import styles from "./modal-nuevo.module.css";

const BrandModalNuevo: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [currentImageUrl, setCurrentImageUrl] = useState("");
  const imgFileRef = useRef<HTMLInputElement>(null);
  const [selectedImgName, setSelectedImgName] = useState("");

  useEffect(() => {
    const openNew = () => {
      setIsEditing(false);
      setEditingId(null);
      resetForm();
      setIsOpen(true);
    };

    const openEdit = (e: any) => {
      const b = e.detail;
      setIsEditing(true);
      setEditingId(b.id);
      setName(b.name);
      setCurrentImageUrl(b.image_url || "");
      setSelectedImgName("");
      setError("");
      setIsOpen(true);
    };

    window.addEventListener("openNewBrandModal", openNew);
    window.addEventListener("openEditBrandModal", openEdit);
    return () => {
      window.removeEventListener("openNewBrandModal", openNew);
      window.removeEventListener("openEditBrandModal", openEdit);
    };
  }, []);

  const resetForm = () => {
    setName("");
    setCurrentImageUrl("");
    setSelectedImgName("");
    setError("");
    if (imgFileRef.current) imgFileRef.current.value = "";
  };

  const uploadImage = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("upload_preset", "diajosac");
    fd.append("folder", "diajosac/brands");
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
    if (!isEditing && !file) {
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

      if (isEditing && editingId) {
        await updateBrand(editingId, { name, image_url });
      } else {
        await createBrand({ name, image_url });
      }

      setIsOpen(false);
      window.dispatchEvent(new CustomEvent("refreshBrands"));
    } catch (e: any) {
      setError(e.message || "Error al guardar la marca");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={() => setIsOpen(false)}>
      <div 
        className={`${styles.modal} ${isEditing ? styles.editing : ""}`} 
        style={!isEditing ? { maxWidth: "500px" } : {}}
        onClick={e => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot}></span>
            <h3>{isEditing ? "EDITAR MARCA" : "NUEVA MARCA"}</h3>
          </div>
          <button className={styles.modalClose} onClick={() => setIsOpen(false)}><X size={20} /></button>
        </div>

        <div className={styles.modalBody} style={!isEditing ? { gridTemplateColumns: "1fr" } : {}}>
          <div className={styles.modalForm}>
            <div className={styles.formGroup}>
              <label>Nombre <span className={styles.req}>*</span></label>
              <input
                type="text"
                placeholder="3M, Honeywell, MSA..."
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>

            <div className={styles.formGroup}>
              <label>
                Imagen <span className={styles.req}>*</span>
                {isEditing && <span className="text-gray-400 font-normal text-xs ml-1">(opcional — reemplaza la actual)</span>}
              </label>
              <label className={styles.uploadField} htmlFor="brandImageFile">
                <span>{selectedImgName || (isEditing ? "Subir nueva imagen (opcional)" : "Subir imagen de la marca")}</span>
                <Upload size={18} />
              </label>
              <input
                id="brandImageFile"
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

export default BrandModalNuevo;
