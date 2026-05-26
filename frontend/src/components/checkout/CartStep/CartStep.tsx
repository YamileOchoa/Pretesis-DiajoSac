"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Trash2,
  Minus,
  Plus,
  ArrowRight,
  ShoppingBag,
} from "lucide-react";

import styles from "./CartStep.module.css";
import shared from "../checkoutShared.module.css";
interface Props {
  cartItems: any[];
  handleUpdateQty: (
    itemId: number,
    currentQty: number,
    delta: number
  ) => void;
  removeItem: (itemId: number) => void;
  setStep: (step: 2) => void;
}

export default function CartStep({
  cartItems,
  handleUpdateQty,
  removeItem,
  setStep,
}: Props) {
  return (
    <div className={shared.card}>
      <h2 className={shared.cardTitle}>
        <span className={shared.cardTitleIcon}>
          <ShoppingBag size={16} />
        </span>

        Artículos en tu carrito
      </h2>

      {cartItems.length === 0 ? (
        <div className={styles.emptyCart}>
          <div className={styles.emptyCartIcon}>
            <ShoppingBag size={36} />
          </div>

          <p
            style={{
              fontWeight: 700,
              fontSize: "1rem",
              color: "var(--black-color)",
            }}
          >
            Tu carrito está vacío
          </p>

          <p
            style={{
              fontSize: "0.875rem",
              color: "#888",
            }}
          >
            Agrega productos antes de continuar con la compra.
          </p>

          <Link
            href="/productos"
            className={styles.btnPrimary}
            style={{
              textDecoration: "none",
              marginTop: "0.5rem",
              flex: "0 0 auto",
            }}
          >
            Ver productos
          </Link>
        </div>
      ) : (
        <>
          <div className={styles.cartList}>
            {cartItems.map((item) => {
              const unitPrice =
                item.variant?.price !== null &&
                item.variant?.price !== undefined
                  ? Number(item.variant.price)
                  : Number(item.product.price || 0);

              const subtotal = unitPrice * item.quantity;

              const maxStock =
                (item.variant
                  ? item.variant.stock
                  : item.product.stock) || 0;

              return (
                <div
                  key={item.id}
                  className={styles.checkoutItem}
                >
                  {/* Image */}
                  <div className={styles.itemImg}>
                    <Image
                      src={
                        item.product.image_url ||
                        "/placeholder.svg"
                      }
                      alt={item.product.name}
                      fill
                      sizes="96px"
                      style={{ objectFit: "contain" }}
                    />
                  </div>

                  {/* Info */}
                  <div className={styles.itemInfo}>
                    <div className={styles.itemHeader}>
                      {item.product.brand && (
                        <span className={styles.itemBrand}>
                          {item.product.brand.name}
                        </span>
                      )}

                      <h3 className={styles.itemName}>
                        {item.product.name}
                      </h3>

                      {item.variant && (
                        <span className={styles.itemVariant}>
                          {item.variant.size &&
                            `Talla: ${item.variant.size}`}

                          {item.variant.size &&
                            item.variant.color &&
                            " · "}

                          {item.variant.color &&
                            `Color: ${item.variant.color}`}
                        </span>
                      )}
                    </div>

                    <div className={styles.itemFooter}>
                      {/* Qty */}
                      <div
                        className={styles.quantityControls}
                      >
                        <button
                          className={styles.qtyBtn}
                          onClick={() =>
                            handleUpdateQty(
                              item.id,
                              item.quantity,
                              -1
                            )
                          }
                          disabled={item.quantity <= 1}
                        >
                          <Minus size={14} />
                        </button>

                        <span className={styles.qtyValue}>
                          {item.quantity}
                        </span>

                        <button
                          className={styles.qtyBtn}
                          onClick={() =>
                            handleUpdateQty(
                              item.id,
                              item.quantity,
                              1
                            )
                          }
                          disabled={
                            item.quantity >= maxStock
                          }
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      {/* Prices */}
                      <div className={styles.itemPrices}>
                        <span
                          className={
                            styles.subtotalPrice
                          }
                        >
                          S/ {subtotal.toFixed(2)}
                        </span>

                        <span
                          className={styles.unitPrice}
                        >
                          S/ {unitPrice.toFixed(2)} c/u
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Delete */}
                  <button
                    className={styles.itemDelete}
                    onClick={() => removeItem(item.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className={shared.btnRow}>
            <button
              className={shared.btnPrimary}
              onClick={() => setStep(2)}
            >
              <span>Continuar con mis datos</span>

              <ArrowRight size={18} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}