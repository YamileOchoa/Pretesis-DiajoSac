import React from "react";
import Image from "next/image";
import Link from "next/link";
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
      <div className={styles.imageContainer}>
        <Image
          src={image_url || "/placeholder.svg"}
          alt={name}
          width={400}
          height={400}
          className={styles.productImage}
        />
      </div>

      <div className={styles.productContent}>
        <p className={styles.productBrand}>{brand.name}</p>
        <h3 className={styles.productName}>{name}</h3>

        <Button
          tag="a"
          href={`/productos/${id}`}
          color="primary"
          size="sm"
          fullWidth
          className="mt-auto"
        >
          Ver detalle
        </Button>
      </div>
    </article>
  );
};

export default ProductCard;
