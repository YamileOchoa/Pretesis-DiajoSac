import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import styles from "./category-card.module.css";

interface CategoryCardProps {
  id: string;
  name: string;
  image: string;
  description?: string;
}

const CategoryCard: React.FC<CategoryCardProps> = ({ id, name, image, description }) => {
  return (
    <Link
      className={styles.card}
      href={`/productos?category=${encodeURIComponent(id)}`}
      aria-label={`Ver productos de la categoría ${name}`}
    >
      <div className={styles.imageContainer}>
        <Image
          src={image || "/placeholder.svg"}
          alt={name}
          className={styles.image}
          title={name}
          width={400}
          height={400}
        />
        <div className={styles.overlay}></div>
      </div>
      <div className={styles.content}>
        <h3 className={styles.title}>{name}</h3>
        {description && <p className={styles.description}>{description}</p>}
        <div className={styles.actionContainer}>
          <span className={styles.actionButton}>
            <span className={styles.actionText}>Ver Productos</span>
            <ChevronRight className={styles.icon} size={16} />
          </span>
        </div>
      </div>
    </Link>
  );
};

export default CategoryCard;
