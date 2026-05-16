"use client";

import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import styles from "./modal-ver.module.css";

const ModalVer: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [product, setProduct] = useState<any>(null);

  useEffect(() => {
    const openView = (e: any) => {
      setProduct(e.detail);
      setIsOpen(true);
    };
    window.addEventListener("openViewModal", openView);
    return () => window.removeEventListener("openViewModal", openView);
  }, []);

  if (!isOpen || !product) return null;

  return (
    <div className={styles.modalOverlay} onClick={() => setIsOpen(false)}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} style={{ backgroundColor: "#3b82f6" }}></span>
            <h3>VER PRODUCTO</h3>
          </div>
          <button className={styles.modalClose} onClick={() => setIsOpen(false)}><X size={20} /></button>
        </div>

        <div className={styles.modalBody}>
          <div className={styles.modalForm}>
            <div className={styles.fieldRow}>
              <div className={styles.formGroup}>
                <label>Marca:</label>
                <input type="text" readOnly className={styles.readonlyField} value={product.brand?.name || "--"} />
              </div>
              <div className={styles.formGroup}>
                <label>Categoría:</label>
                <input type="text" readOnly className={styles.readonlyField} value={product.category?.name || "--"} />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label>Nombre:</label>
              <input type="text" readOnly className={styles.readonlyField} value={product.name} />
            </div>

            <div className={styles.formGroup}>
              <label>Descripción:</label>
              <textarea rows={3} readOnly className={styles.readonlyField} value={product.description} />
            </div>

            <div className={styles.formGroup}>
              <label>Características:</label>
              <div className={styles.characteristicsList}>
                {Array.isArray(product.characteristics) && product.characteristics.length > 0 ? (
                  product.characteristics.map((c: string, i: number) => (
                    <input key={i} type="text" readOnly className={`${styles.readonlyField} ${styles.charItem}`} value={c} />
                  ))
                ) : (
                  <input type="text" readOnly className={styles.readonlyField} value="Sin características" />
                )}
              </div>
            </div>

            <div className={styles.formGroup}>
              <label>Ficha Técnica:</label>
              <input type="text" readOnly className={styles.readonlyField} value={product.technical_sheet_name || "Sin PDF"} />
            </div>
          </div>

          <div className={styles.modalPreview}>
            <div className={styles.previewImgWrap}>
              <img src={product.image_url || "/images/placeholder.png"} alt={product.name} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModalVer;
