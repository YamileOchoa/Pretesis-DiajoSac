"use client";

import React, { useState, useEffect } from "react";
import { X, Eye } from "lucide-react";
import styles from "./modal-ver.module.css";

const BrandModalVer: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [brand, setBrand] = useState<any>(null);

  useEffect(() => {
    const openView = (e: any) => {
      setBrand(e.detail);
      setIsOpen(true);
    };

    window.addEventListener("openViewBrandModal", openView);
    return () => window.removeEventListener("openViewBrandModal", openView);
  }, []);

  if (!isOpen || !brand) return null;

  return (
    <div className={styles.modalOverlay} onClick={() => setIsOpen(false)}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} style={{ background: "#3b82f6" }}></span>
            <h3>VER MARCA</h3>
          </div>
          <button className={styles.modalClose} onClick={() => setIsOpen(false)}><X size={20} /></button>
        </div>

        <div className={styles.modalBody}>
          <div className={styles.modalForm}>
            <div className={styles.formGroup}>
              <label>Nombre:</label>
              <input type="text" readOnly className={styles.readonlyField} value={brand.name || ""} />
            </div>

            <div className={styles.formGroup}>
              <label>URL de Imagen:</label>
              <input type="text" readOnly className={styles.readonlyField} style={{ fontSize: ".8rem" }} value={brand.image_url || ""} />
            </div>

            <div className={styles.formGroup}>
              <label>Productos asociados:</label>
              <input 
                type="text" 
                readOnly 
                className={styles.readonlyField} 
                value={brand.products?.length ? `${brand.products.length} productos` : "Sin productos"} 
              />
            </div>

            <a href={brand.image_url} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 16px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '0.5rem', color: '#3b82f6', fontSize: '0.875rem', fontWeight: '600', textDecoration: 'none', transition: 'background 0.2s', width: 'fit-content', marginTop: '0.25rem' }}>
              <Eye size={16} /> Ver imagen completa
            </a>
          </div>

          <div className={styles.modalPreview}>
            <div style={{ background: 'white', borderRadius: '1rem', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)', overflow: 'hidden', display: 'flex', flexDirection: 'column', width: '100%' }}>
              <div style={{ width: '100%', height: '240px', overflow: 'hidden', background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img src={brand.image_url} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
              </div>
              <div style={{ padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', borderTop: '1px solid #f0f0f0' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: 700, color: '#111', margin: 0, textAlign: 'center' }}>{brand.name}</h4>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BrandModalVer;
