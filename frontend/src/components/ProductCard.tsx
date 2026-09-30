"use client";

import React from "react";
import Image from "next/image";
import { ClipboardList } from "lucide-react";
import Button from "./ui/Button";
import type { Product } from "../types/Product";
import { useAuth } from "@/context/AuthContext";
import { useQuoteCart } from "@/context/QuoteCartContext";
import { useToast } from "@/context/ToastContext";
import styles from "./product-card.module.css";

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { isAuthenticated } = useAuth();
  const { addToQuote } = useQuoteCart();
  const { showToast } = useToast();

  const isOutOfStock = product.stock === 0;

  const handleAddToQuote = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      addToQuote(product, 1);
      showToast(`"${product.name}" añadido a la cotización`, "success");
    } catch (err: any) {
      showToast(err.message || "Error al agregar a la cotización", "error");
    }
  };

  return (
    <article className={styles.productCard}>
      <div className={styles.innerCard}>

        <div className={styles.imageContainer}>
          <Image
            src={product.image_url || "/placeholder.svg"}
            alt={product.name}
            width={300}
            height={300}
            className={styles.productImage}
          />

          {/* SOLO USUARIO LOGUEADO */}
          {isAuthenticated && (
            <div
              className={styles.stockBadgeTop}
              data-stock={isOutOfStock ? "out" : "ok"}
            >
              {isOutOfStock ? "Agotado" : "Disponible"}
            </div>
          )}
        </div>

        <div className={styles.productContent}>
          <p className={styles.productBrand}>
            {product.brand?.name ?? "Sin marca"}
          </p>
          <h3 className={styles.productName}>{product.name}</h3>

          {isAuthenticated && product.price != null && (
            <p className={styles.productPrice}>
              S/ {Number(product.price).toFixed(2)}
            </p>
          )}

          {/* BOTONES DE ACCIÓN */}
          {isAuthenticated ? (
            <Button
              tag="a"
              href={`/productos/${product.id}`}
              color="primary"
              size="sm"
              fullWidth
              className={styles.detailsBtn}
            >
              Ver detalles
            </Button>
          ) : (
            <div className={styles.cardActions}>
              <Button
                tag="a"
                href={`/productos/${product.id}`}
                variant="outline"
                color="primary"
                size="sm"
                fullWidth
                className={styles.detailsBtn}
              >
                Ver detalles
              </Button>
              <button
                type="button"
                className={styles.quoteCardBtn}
                onClick={handleAddToQuote}
                title="Agregar a cotización"
              >
                <ClipboardList size={16} />
                <span>Cotizar</span>
              </button>
            </div>
          )}
        </div>

      </div>
    </article>
  );
};

export default ProductCard;