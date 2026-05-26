"use client";

import { MapPin } from "lucide-react";

import styles from "./OrderSummary.module.css";

interface Props {
  cartItems: any[];
  cartCount: number;
  cartTotal: number;
}

export default function OrderSummary({
  cartItems,
  cartCount,
  cartTotal,
}: Props) {
  return (
    <div className={styles.sideCol}>
      {/* RESUMEN */}
      <div className={styles.summaryCard}>
        <h2 className={styles.summaryTitle}>
          Resumen de compra
        </h2>

        {/* ITEMS */}
        {cartItems.length > 0 && (
          <div className={styles.summaryItemList}>
            {cartItems.map((item) => {
              const price =
                item.variant?.price ??
                item.product.price ??
                0;

              return (
                <div
                  key={item.id}
                  className={styles.summaryItem}
                >
                  <span className={styles.summaryItemName}>
                    {item.product.name} ×{item.quantity}
                  </span>

                  <span className={styles.summaryItemPrice}>
                    S/ {(price * item.quantity).toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* TOTALS */}
        <div className={styles.summaryRow}>
          <span>Subtotal ({cartCount})</span>
          <span>S/ {cartTotal.toFixed(2)}</span>
        </div>

        <div className={styles.summaryRow}>
          <span>Envío</span>
          <span className={styles.summaryFreeTag}>
            Gratis
          </span>
        </div>

        <div className={styles.summaryTotal}>
          <span>Total</span>

          <span className={styles.summaryTotalAmount}>
            S/ {cartTotal.toFixed(2)}
          </span>
        </div>
      </div>

      {/* PICKUP CARD */}
      <div className={styles.pickupCard}>
        <div className={styles.pickupCardHeader}>
          <MapPin size={18} />
          <span>Recojo en tienda</span>
        </div>

        <p className={styles.pickupCardText}>
          Av. Nicolás de Piérola 123,
          Oficina 402, Lima, Perú
        </p>

        <span className={styles.pickupCardHours}>
          Lun–Vie 8am–6pm
        </span>

        <div className={styles.pickupCardBadge}>
          Envío gratis
        </div>
      </div>
    </div>
  );
}