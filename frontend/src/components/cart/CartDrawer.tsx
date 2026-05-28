"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { X, Minus, Plus, Trash2, ShoppingCart as CartIcon, ArrowRight } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { ArrowLeft } from "lucide-react";
import styles from "./CartDrawer.module.css";

const CartDrawer: React.FC = () => {
  const {
    cartItems,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeItem,
    cartTotal,
    cartCount,
  } = useCart();

  const { showToast } = useToast();
  const drawerRef = useRef<HTMLDivElement>(null);

  // Prevent background scrolling when drawer is open
  useEffect(() => {
    if (isCartOpen) {
      document.body.classList.add("no-scroll");
    } else {
      document.body.classList.remove("no-scroll");
    }
    return () => {
      document.body.classList.remove("no-scroll");
    };
  }, [isCartOpen]);

  // Close drawer on escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCartOpen) {
        closeCart();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCartOpen, closeCart]);

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      closeCart();
    }
  };

  const handleUpdateQty = async (itemId: number, currentQty: number, delta: number) => {
    try {
      await updateQuantity(itemId, currentQty + delta);
    } catch (error: any) {
      showToast(error.message || "Error al actualizar la cantidad", "error");
    }
  };

  return (
    <div
      className={`${styles.drawerOverlay} ${isCartOpen ? styles.open : ""}`}
      onClick={handleOverlayClick}
    >
      <div ref={drawerRef} className={styles.drawerContent}>
        {/* Header */}
        <div className={styles.drawerHeader}>
          <div className={styles.drawerTitle}>
            <span>Mi carrito</span>
            {cartCount > 0 && (
              <span className={styles.itemCountBadge}>{cartCount}</span>
            )}
          </div>
          <button
            className={styles.closeButton}
            onClick={closeCart}
            aria-label="Cerrar carrito"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        {cartItems.length === 0 ? (
          /* Empty State */
          <div className={styles.emptyState}>
            <div className={styles.emptyIconWrapper}>
              <CartIcon size={40} />
            </div>
            <div>
              <h3 className={styles.emptyTitle}>Tu carrito está vacío</h3>
              <p className={styles.emptyText}>
                Parece que aún no has agregado ningún producto a tu carrito de compras.
              </p>
            </div>
            <Link href="/productos" className={styles.exploreButton} onClick={closeCart}>
              Explorar productos
            </Link>
          </div>
        ) : (
          /* Items List */
          <>
            <div className={styles.itemsList}>
              {cartItems.map((item) => {
                const unitPrice =
                  item.variant?.price !== null && item.variant?.price !== undefined
                    ? Number(item.variant.price)
                    : Number(item.product.price || 0);
                const subtotal = unitPrice * item.quantity;
                const maxStock = (item.variant ? item.variant.stock : item.product.stock) || 0;

                return (
                  <div key={item.id} className={styles.cartItem}>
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
                        {item.variant && (
                          <span className={styles.itemVariant}>
                            {item.variant.size && `Talla: ${item.variant.size}`}
                            {item.variant.size && item.variant.color && " · "}
                            {item.variant.color && `Color: ${item.variant.color}`}
                          </span>
                        )}
                      </div>

                      {/* Quantity & Price */}
                      <div className={styles.itemRow}>
                        <div className={styles.quantityControls}>
                          <button
                            className={styles.qtyBtn}
                            onClick={() => handleUpdateQty(item.id, item.quantity, -1)}
                            disabled={item.quantity <= 1}
                            aria-label="Disminuir cantidad"
                          >
                            <Minus size={14} />
                          </button>
                          <span className={styles.qtyValue}>{item.quantity}</span>
                          <button
                            className={styles.qtyBtn}
                            onClick={() => handleUpdateQty(item.id, item.quantity, 1)}
                            disabled={item.quantity >= maxStock}
                            aria-label="Aumentar cantidad"
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <div className={styles.priceGroup}>
                          <span className={styles.subtotalPrice}>
                            S/ {subtotal.toFixed(2)}
                          </span>
                          <span className={styles.unitPrice}>
                            S/ {unitPrice.toFixed(2)} c/u
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Delete button */}
                    <button
                      className={styles.deleteButton}
                      onClick={() => removeItem(item.id)}
                      aria-label="Eliminar producto"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className={styles.drawerFooter}>
              <div className={styles.totalRow}>
                <span className={styles.totalLabel}>Subtotal</span>
                <span className={styles.totalValue}>S/ {cartTotal.toFixed(2)}</span>
              </div>
              <p style={{ fontSize: "var(--font-size-xs)", color: "var(--gray-color)", margin: 0 }}>
                Recojo en tienda disponible — Envío gratis
              </p>
              <Link
                href="/carrito"
                className={styles.checkoutButton}
                onClick={closeCart}
              >
                <span>Continuar Compra</span>
                <ArrowRight size={18} />
              </Link>
              <Link href="/productos" className={styles.continueShoppingBtn} onClick={closeCart}>
                <ArrowLeft size={16} /> Regresar a la tienda
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CartDrawer;
