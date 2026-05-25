"use client";

import styles from "@/app/(public)/carrito/checkout.module.css";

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

      <div className={styles.summaryCard}>
        <h2 className={styles.summaryTitle}>Resumen de compra</h2>

        {/* Mini item list */}
        {cartItems.length > 0 && (
          <div className={styles.summaryItemList}>
            {cartItems.slice(0, 4).map((item) => {
              const price =
                item.variant?.price !== null &&
                item.variant?.price !== undefined
                  ? Number(item.variant.price)
                  : Number(item.product.price || 0);

              return (
                <div key={item.id} className={styles.summaryItem}>
                  <span className={styles.summaryItemName}>
                    {item.product.name} ×{item.quantity}
                  </span>

                  <span
                    style={{
                      fontWeight: 600,
                      color: "var(--black-color)",
                    }}
                  >
                    S/ {(price * item.quantity).toFixed(2)}
                  </span>
                </div>
              );
            })}

            {cartItems.length > 4 && (
              <p style={{ fontSize: "0.75rem", color: "#aaa" }}>
                +{cartItems.length - 4} producto
                {cartItems.length - 4 > 1 ? "s" : ""} más
              </p>
            )}
          </div>
        )}

        <div className={styles.summaryRow}>
          <span>Subtotal ({cartCount} prod.)</span>
          <span>S/ {cartTotal.toFixed(2)}</span>
        </div>

        <div className={styles.summaryRow}>
          <span>Envío</span>
          <span className={styles.summaryFreeTag}>Gratis</span>
        </div>

        <div className={styles.summaryTotal}>
          <span>Total</span>

          <span className={styles.summaryTotalAmount}>
            S/ {cartTotal.toFixed(2)}
          </span>
        </div>

        <div className={styles.summaryNote}>
          <span className={styles.summaryNoteTitle}>
            Información importante
          </span>

          Los precios no incluyen IGV. Tu pedido puede recogerse en tienda una
          vez confirmado el pago. Te notificaremos cuando esté listo.
        </div>
      </div>
    </div>
  );
}