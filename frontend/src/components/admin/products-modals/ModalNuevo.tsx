"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, Upload } from "lucide-react";
import { getAdminCategories } from "@/libs/api/admin/adminCategoryApi";
import { getAdminBrands } from "@/libs/api/admin/adminBrandApi";
import { createProduct, updateProduct } from "@/libs/api/admin/adminProductApi";
import axiosAdminInstance from "@/libs/axiosAdminInstance";
import styles from "./modal-nuevo.module.css";

const ModalNuevo: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);

  // Form fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [brandId, setBrandId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [characteristics, setCharacteristics] = useState<string[]>([""]);
  const [currentImageUrl, setCurrentImageUrl] = useState("");
  const [currentPdfName, setCurrentPdfName] = useState("");

  const imgFileRef = useRef<HTMLInputElement>(null);
  const pdfFileRef = useRef<HTMLInputElement>(null);
  const [selectedImgName, setSelectedImgName] = useState("");
  const [selectedPdfName, setSelectedPdfName] = useState("");

  useEffect(() => {
    async function loadSelects() {
      try {
        const [cats, brs] = await Promise.all([getAdminCategories(), getAdminBrands()]);
        setCategories(cats);
        setBrands(brs);
      } catch (e) {
        console.error("Error loading selects:", e);
      }
    }
    loadSelects();

    const openNew = () => {
      setIsEditing(false);
      setEditingId(null);
      resetForm();
      setIsOpen(true);
    };

    const openEdit = (e: any) => {
      const p = e.detail;
      setIsEditing(true);
      setEditingId(p.id);
      setName(p.name);
      setDescription(p.description);
      setBrandId(p.brand?.id?.toString() || p.brand_id?.toString() || "");
      setCategoryId(p.category?.id?.toString() || p.category_id?.toString() || "");
      setCharacteristics(Array.isArray(p.characteristics) ? (p.characteristics.length > 0 ? p.characteristics : [""]) : [""]);
      setCurrentImageUrl(p.image_url || "");
      setCurrentPdfName(p.technical_sheet_name || "");
      setSelectedPdfName(p.technical_sheet_name || "");
      setSelectedImgName("");
      setError("");
      setIsOpen(true);
    };

    window.addEventListener("openNewModal", openNew);
    window.addEventListener("openEditModal", openEdit);
    return () => {
      window.removeEventListener("openNewModal", openNew);
      window.removeEventListener("openEditModal", openEdit);
    };
  }, []);

  const resetForm = () => {
    setName("");
    setDescription("");
    setBrandId("");
    setCategoryId("");
    setCharacteristics([""]);
    setCurrentImageUrl("");
    setCurrentPdfName("");
    setSelectedImgName("");
    setSelectedPdfName("");
    setError("");
  };

  const handleAddChar = () => setCharacteristics([...characteristics, ""]);
  const handleCharChange = (index: number, value: string) => {
    const newChars = [...characteristics];
    newChars[index] = value;
    setCharacteristics(newChars);
  };
  const handleRemoveChar = (index: number) => {
    if (characteristics.length > 1) {
      setCharacteristics(characteristics.filter((_, i) => i !== index));
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("upload_preset", "diajosac");
    fd.append("folder", "diajosac/products");
    const res = await fetch("https://api.cloudinary.com/v1_1/diajosac/image/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!data.secure_url) throw new Error("Error al subir imagen");
    return data.secure_url;
  };

  const uploadPdf = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append("pdf", file);
    const res = await axiosAdminInstance.post("/admin/products/upload-pdf", fd, {
      headers: { "Content-Type": "multipart/form-data" }
    });
    return res.data.file_name;
  };

  const handleSave = async () => {
    if (!name || !description || !brandId || !categoryId) {
      setError("Por favor completa todos los campos requeridos");
      return;
    }

    setLoading(true);
    setError("");

    try {
      let image_url = currentImageUrl;
      if (imgFileRef.current?.files?.[0]) {
        image_url = await uploadImage(imgFileRef.current.files[0]);
      } else if (!isEditing) {
        setError("La imagen es requerida para nuevos productos");
        setLoading(false);
        return;
      }

      let technical_sheet_name = currentPdfName;
      if (pdfFileRef.current?.files?.[0]) {
        technical_sheet_name = await uploadPdf(pdfFileRef.current.files[0]);
      }

      const payload = {
        name,
        description,
        technical_sheet_name,
        image_url,
        brand_id: Number(brandId),
        category_id: Number(categoryId),
        characteristics: characteristics.filter(Boolean),
      };

      if (isEditing && editingId) {
        await updateProduct(editingId, payload);
      } else {
        await createProduct(payload);
      }

      setIsOpen(false);
      window.dispatchEvent(new CustomEvent("refreshProducts"));
    } catch (e: any) {
      setError(e.message || "Error al guardar el producto");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={() => setIsOpen(false)}>
      <div className={`${styles.modal} ${isEditing ? styles.editing : ""}`} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot}></span>
            <h3>{isEditing ? "EDITAR PRODUCTO" : "NUEVO PRODUCTO"}</h3>
          </div>
          <button className={styles.modalClose} onClick={() => setIsOpen(false)}><X size={20} /></button>
        </div>

        <div className={styles.modalBody}>
          <div className={styles.modalForm}>
            <div className={styles.fieldRow}>
              <div className={styles.formGroup}>
                <label>Marca <span className={styles.req}>*</span></label>
                <select className={styles.formSelect} value={brandId} onChange={e => setBrandId(e.target.value)}>
                  <option value="">Seleccionar</option>
                  {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>Categoría <span className={styles.req}>*</span></label>
                <select className={styles.formSelect} value={categoryId} onChange={e => setCategoryId(e.target.value)}>
                  <option value="">Seleccionar</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>

            <div className={styles.formGroup}>
              <label>Nombre <span className={styles.req}>*</span></label>
              <input
                type="text"
                placeholder="Nombre del producto"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>

            <div className={styles.formGroup}>
              <label>Descripción <span className={styles.req}>*</span></label>
              <textarea
                rows={3}
                placeholder="Descripción detallada"
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>

            <div className={styles.formGroup}>
              <label>Características <span className={styles.req}>*</span></label>
              <div className={styles.characteristicsList}>
                {characteristics.map((char, index) => (
                  <div key={index} className={styles.charRow}>
                    <input
                      type="text"
                      className={styles.charInput}
                      placeholder="Característica"
                      value={char}
                      onChange={e => handleCharChange(index, e.target.value)}
                    />
                    <button className={styles.btnRemoveChar} onClick={() => handleRemoveChar(index)}><X size={14} /></button>
                  </div>
                ))}
              </div>
              <button className={styles.btnAddChar} onClick={handleAddChar}>+ Agregar característica</button>
            </div>

            <div className={styles.formGroup}>
              <label>Ficha Técnica (PDF)</label>
              <label className={styles.uploadField} htmlFor="formPdfFile">
                <span>{selectedPdfName || currentPdfName || "Subir archivo PDF"}</span>
                <Upload size={18} />
              </label>
              <input
                id="formPdfFile"
                type="file"
                accept=".pdf"
                className="hidden"
                ref={pdfFileRef}
                onChange={e => setSelectedPdfName(e.target.files?.[0]?.name || "")}
              />
            </div>

            <div className={styles.formGroup}>
              <label>Imagen del producto <span className={styles.req}>*</span></label>
              <label className={styles.uploadField} htmlFor="formImageFile">
                <span>{selectedImgName || (isEditing ? "Cambiar imagen" : "Subir imagen")}</span>
                <Upload size={18} />
              </label>
              <input
                id="formImageFile"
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
              {loading ? "Guardando..." : "Guardar"}
            </button>
          </div>

          <div className={styles.modalPreview}>
            <div className={styles.previewBox}>
              <img src={currentImageUrl || "/assets/nuevoproducto.png"} alt="Preview" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModalNuevo;
