import React from "react";
import type { Category } from "../../types/Category";
import CategoryCard from "../cards/category-card/CategoryCard";
import styles from "./categories-grid.module.css";

interface CategoriesGridProps {
  categories: Category[];
}

const CategoriesGrid: React.FC<CategoriesGridProps> = ({ categories }) => {
  return (
    <div className={styles.grid}>
      {categories?.length > 0 &&
        categories.map((category) => (
          <CategoryCard
            key={category.id}
            id={`${category.id}`}
            name={category.name}
            image={category.image_url || "/placeholder.svg"}
          />
        ))}
    </div>
  );
};

export default CategoriesGrid;
