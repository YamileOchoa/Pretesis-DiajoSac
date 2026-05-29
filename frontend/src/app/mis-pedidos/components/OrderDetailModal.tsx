import React, { useState, useEffect } from "react";
import Image from "next/image";
import { X, Download, Package } from "lucide-react";
import { getOrderDetailApi, downloadOrderReceiptApi, type OrderDetail } from "@/libs/api/ordersApi";
import { StatusChip } from "./OrderCard";
import styles from "../mis-pedidos.module.css";

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatOrderId(id: string): string {
  const short = id.replace(/-/g, "").toUpperCase().slice(0, 10);
  return `# ${short}`;
}

interface DetailModalProps {
  orderId: string;
  onClose: () => void;
}

export function OrderDetailModal({ orderId, onClose }: DetailModalProps) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleDownloadReceipt = async () => {
    if (!order?.id) return;
    try {
      await downloadOrderReceiptApi(order.id);
    } catch (err) {
      console.error("Error descargando comprobante:", err);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getOrderDetailApi(orderId)
      .then((data) => {
        if (!cancelled) setOrder(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Error al cargar el detalle");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  // Cerrar con Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  // Bloquear scroll del body
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const items = order?.items ?? [];

  return (
    <div
      className={styles.modalOverlay}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Detalle del pedido"
    >
      <div className={styles.modalBox}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div>
            <h2 className={styles.modalTitle}>
              {order ? formatOrderId(order.id) : "Detalle del pedido"}
            </h2>
            {order && (
              <p className={styles.modalSubtitle}>{formatDate(order.created_at)}</p>
            )}
          </div>
          <button className={styles.modalClose} onClick={onClose} aria-label="Cerrar">
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className={styles.modalBody}>
          {loading && (
            <>
              <div className={styles.skeletonCard}>
                <div className={`${styles.skeletonLine} ${styles.skeletonFull}`} />
                <div className={`${styles.skeletonLine} ${styles.skeletonMed}`} />
              </div>
              <div className={styles.skeletonCard}>
                <div className={`${styles.skeletonLine} ${styles.skeletonFull}`} />
                <div className={`${styles.skeletonLine} ${styles.skeletonFull}`} />
                <div className={`${styles.skeletonLine} ${styles.skeletonShort}`} />
              </div>
            </>
          )}

          {error && (
            <div className={styles.stateBox}>
              <p style={{ color: "#ef4444", fontWeight: 600 }}>{error}</p>
            </div>
          )}

          {order && !loading && (
            <>
              {/* Info grid */}
              <div className={styles.modalInfoGrid}>
                <div className={styles.modalInfoItem}>
                  <span className={styles.modalInfoLabel}>Estado</span>
                  <StatusChip status={order.status} />
                </div>
                <div className={styles.modalInfoItem}>
                  <span className={styles.modalInfoLabel}>Método de pago</span>
                  <span className={styles.modalInfoValue}>
                    {order.payment?.payment_method || "—"}
                  </span>
                </div>
                <div className={styles.modalInfoItem}>
                  <span className={styles.modalInfoLabel}>Fecha</span>
                  <span className={styles.modalInfoValue}>
                    {formatDate(order.created_at)}
                  </span>
                </div>
                <div className={styles.modalInfoItem}>
                  <span className={styles.modalInfoLabel}>N° de productos</span>
                  <span className={styles.modalInfoValue}>
                    {items.reduce((acc, i) => acc + (Number(i.quantity) || 0), 0)} unid.
                  </span>
                </div>
              </div>

              {/* Items */}
              <div>
                <p className={styles.modalSectionTitle}>Productos</p>
                {items.map((item) => {
                  const qty = Number(item.quantity) || 0;
                  const price = Number(item.unit_price) || 0;
                  const subtotal = qty * price;
                  const productName = item.product?.name ?? "Producto desconocido";
                  const productImage = item.product?.image_url;
                  
                  // Construct variant string
                  const variantParts = [];
                  if (item.variant?.color) variantParts.push(`Color: ${item.variant.color}`);
                  if (item.variant?.size) variantParts.push(`Talla: ${item.variant.size}`);
                  const variantString = variantParts.join(" - ");

                  return (
                    <div key={item.id} className={styles.modalItemRow}>
                      <div className={styles.modalItemThumb}>
                        {productImage ? (
                          <Image
                            src={productImage}
                            alt={productName}
                            width={48}
                            height={48}
                            style={{ objectFit: "contain" }}
                          />
                        ) : (
                          <Package size={20} />
                        )}
                      </div>
                      <div className={styles.modalItemDetails}>
                        <p className={styles.modalItemName}>{productName}</p>
                        <p className={styles.modalItemMeta}>
                          {variantString && `${variantString} · `}
                          {qty} unid.
                        </p>
                      </div>
                      <div className={styles.modalItemPrices}>
                        <p className={styles.modalItemSubtotal}>
                          S/ {subtotal.toFixed(2)}
                        </p>
                        <p className={styles.modalItemUnit}>
                          S/ {price.toFixed(2)} c/u
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Total */}
              <div className={styles.modalTotalRow}>
                <span className={styles.modalTotalLabel}>Total del pedido</span>
                <span className={styles.modalTotalAmount}>
                  S/ {Number(order.total_amount ?? 0).toFixed(2)}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className={styles.modalFooter}>
          <button
            className={styles.btnReceipt}
            onClick={handleDownloadReceipt}
            aria-label="Descargar comprobante"
          >
            <Download size={14} />
            Descargar comprobante
          </button>
          <button className={styles.btnDetail} onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
