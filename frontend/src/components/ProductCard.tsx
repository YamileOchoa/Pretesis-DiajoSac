import React from "react";
import Image from "next/image";
import Button from "./ui/Button";
import type { Product } from "../types/Product";
import styles from "./product-card.module.css";

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { id, name, image_url, brand } = product;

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
          <Button
            tag="a"
            href={`/productos/${product.id}`}
            color="primary"
            size="sm"
            fullWidth
          >
            Ver detalle
          </Button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;