"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { X, Minus, Plus, Trash2, ClipboardList, ArrowRight, ArrowLeft } from "lucide-react";
import { useQuoteCart } from "@/context/QuoteCartContext";
import { useToast } from "@/context/ToastContext";
import QuoteCheckoutModal from "./QuoteCheckoutModal";
import styles from "./QuoteCartDrawer.module.css";

export const QuoteCartDrawer: React.FC = () => {
  const {
    items,
    isQuoteCartOpen,
    closeQuoteCart,
    updateQuoteQuantity,
    removeFromQuote,
    quoteCount,
  } = useQuoteCart();

  const { showToast } = useToast();
  const drawerRef = useRef<HTMLDivElement>(null);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState<boolean>(false);

  // Prevent background scrolling when drawer is open
  useEffect(() => {
    if (isQuoteCartOpen) {
      document.body.classList.add("no-scroll");
    } else {
      document.body.classList.remove("no-scroll");
    }
    return () => {
      document.body.classList.remove("no-scroll");
    };
  }, [isQuoteCartOpen]);

  // Close drawer on escape key press (only if checkout modal isn't open)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isQuoteCartOpen && !isCheckoutModalOpen) {
        closeQuoteCart();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isQuoteCartOpen, isCheckoutModalOpen, closeQuoteCart]);

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      closeQuoteCart();
    }
  };

  const handleUpdateQty = (productId: number, currentQty: number, delta: number) => {
    const nextQty = currentQty + delta;
    if (nextQty < 1) return;
    try {
      updateQuoteQuantity(productId, nextQty);
    } catch (error: any) {
      showToast(error.message || "Error al actualizar la cantidad", "error");
    }
  };

  const handleRemove = (productId: number, productName: string) => {
    removeFromQuote(productId);
    showToast(`"${productName}" eliminado de la cotización`, "info");
  };

  return (
    <>
      <div
        className={`${styles.drawerOverlay} ${isQuoteCartOpen ? styles.open : ""}`}
        onClick={handleOverlayClick}
      >
        <div ref={drawerRef} className={styles.drawerContent}>
          {/* Header */}
          <div className={styles.drawerHeader}>
            <div className={styles.drawerTitle}>
              <span>Mi cotización</span>
              {quoteCount > 0 && (
                <span className={styles.itemCountBadge}>{quoteCount} unid.</span>
              )}
            </div>
            <button
              className={styles.closeButton}
              onClick={closeQuoteCart}
              aria-label="Cerrar cotización"
            >
              <X size={24} />
            </button>
          </div>

          {/* Content */}
          {items.length === 0 ? (
            /* Empty State */
            <div className={styles.emptyState}>
              <div className={styles.emptyIconWrapper}>
                <ClipboardList size={40} />
              </div>
              <div>
                <h3 className={styles.emptyTitle}>Tu cotización está vacía</h3>
                <p className={styles.emptyText}>
                  Aún no has agregado productos a tu cotización corporativa. Explora nuestro catálogo y añade los artículos que necesitas.
                </p>
              </div>
              <Link href="/productos" className={styles.exploreButton} onClick={closeQuoteCart}>
                Explorar catálogo
              </Link>
            </div>
          ) : (
            /* Items List */
            <>
              <div className={styles.itemsList}>
                {items.map((item) => (
                  <div key={item.product_id} className={styles.cartItem}>
                    {/* Image */}
                    <div className={styles.itemImageWrapper}>
                      <Image
                        src={item.product.image_url || "/placeholder.svg"}
                        alt={item.product.name}
                        fill
                        sizes="80px"
                        style={{ objectFit: "contain" }}
                      />
                    </div>

                    {/* Details */}
                    <div className={styles.itemDetails}>
                      <div className={styles.itemMeta}>
                        {item.product.brand && (
                          <span className={styles.itemBrand}>
                            {item.product.brand.name}
                          </span>
                        )}
                        <h4 className={styles.itemName}>{item.product.name}</h4>
                      </div>

                      {/* Quantity row */}
                      <div className={styles.itemRow}>
                        <div className={styles.quantityControls}>
                          <button
                            className={styles.qtyBtn}
                            onClick={() => handleUpdateQty(item.product_id, item.quantity, -1)}
                            disabled={item.quantity <= 1}
                            aria-label="Disminuir cantidad"
                          >
                            <Minus size={14} />
                          </button>
                          <span className={styles.qtyValue}>{item.quantity}</span>
                          <button
                            className={styles.qtyBtn}
                            onClick={() => handleUpdateQty(item.product_id, item.quantity, 1)}
                            disabled={item.quantity >= 100000}
                            aria-label="Aumentar cantidad"
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                        <span className={styles.unitsNotice}>
                          {item.quantity === 1 ? "1 unidad" : `${item.quantity} unidades`}
                        </span>
                      </div>
                    </div>

                    {/* Delete button */}
                    <button
                      className={styles.deleteButton}
                      onClick={() => handleRemove(item.product_id, item.product.name)}
                      aria-label="Eliminar producto"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div className={styles.drawerFooter}>
                <div className={styles.quoteSummaryInfo}>
                  <span className={styles.summaryLabel}>Total de productos</span>
                  <span className={styles.summaryCount}>
                    {quoteCount} {quoteCount === 1 ? "unidad" : "unidades"} ({items.length} {items.length === 1 ? "ítem" : "ítems"})
                  </span>
                </div>
                <p className={styles.b2bNotice}>
                  Precios personalizados y descuentos por volumen serán calculados por nuestro equipo comercial.
                </p>
                <button
                  type="button"
                  className={styles.checkoutButton}
                  onClick={() => setIsCheckoutModalOpen(true)}
                >
                  <span>Solicitar cotización</span>
                  <ArrowRight size={18} />
                </button>
                <Link
                  href="/productos"
                  className={styles.continueShoppingBtn}
                  onClick={closeQuoteCart}
                >
                  <ArrowLeft size={16} /> Seguir explorando catálogo
                </Link>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Checkout Modal */}
      <QuoteCheckoutModal
        isOpen={isCheckoutModalOpen}
        onClose={() => setIsCheckoutModalOpen(false)}
      />
    </>
  );
};

export default QuoteCartDrawer;
