"use client";

import React from "react";
import Image from "next/image";
import Button from "./ui/Button";
import type { Product } from "../types/Product";
import { useAuth } from "@/context/AuthContext";
import styles from "./product-card.module.css";

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { isAuthenticated } = useAuth();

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
        </div>
        <div className={styles.productContent}>
          <p className={styles.productBrand}>{product.brand.name}</p>
          <h3 className={styles.productName}>{product.name}</h3>

          {isAuthenticated && product.price != null && (
            <p className={styles.productPrice}>
              S/ {Number(product.price).toFixed(2)}
            </p>
          )}

          <Button
            tag="a"
            href={`/productos/${product.id}`}
            color="primary"
            size="sm"
            fullWidth
          >
            Ver Detalles
          </Button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;