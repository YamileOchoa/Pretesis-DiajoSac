"use client";

import React, { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "./ProductCard";
import type { Product } from "../types/Product";
import styles from "./related-products.module.css";

interface RelatedProductsProps {
  products: Product[];
  currentProductId: number;
}

const RelatedProducts: React.FC<RelatedProductsProps> = ({ products, currentProductId }) => {
  const relatedProducts = products
    .filter((product) => product.id !== currentProductId)
    .slice(0, 8);

  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = () => {
    if (carouselRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 5);
    }
  };

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, []);

  const scroll = (direction: "left" | "right") => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({
        left: direction === "left" ? -300 : 300,
        behavior: "smooth",
      });
    }
  };

  if (relatedProducts.length === 0) return null;

  return (
    <section className={styles.relatedProducts}>
      <h2 className={styles.sectionTitle}>También podría interesarte</h2>
      <div className={styles.carouselWrapper}>
        <div className={styles.carouselControls}>
          <button
            className={`${styles.carouselButton} ${styles.prevButton} ${!canScrollLeft ? styles.disabled : ""}`}
            onClick={() => scroll("left")}
            disabled={!canScrollLeft}
            aria-label="Ver productos anteriores"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            className={`${styles.carouselButton} ${styles.nextButton} ${!canScrollRight ? styles.disabled : ""}`}
            onClick={() => scroll("right")}
            disabled={!canScrollRight}
            aria-label="Ver más productos"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className={styles.carouselContainer}>
          <button
            className={`${styles.carouselButton} ${styles.prevButton} ${styles.desktopOnly} ${!canScrollLeft ? styles.disabled : ""}`}
            onClick={() => scroll("left")}
            disabled={!canScrollLeft}
            aria-label="Ver productos anteriores"
          >
            <ChevronLeft size={24} />
          </button>

          <div
            className={styles.carouselTrack}
            ref={carouselRef}
            onScroll={updateScrollButtons}
          >
            {relatedProducts.map((product) => (
              <div key={product.id} className={styles.productCard}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>

          <button
            className={`${styles.carouselButton} ${styles.nextButton} ${styles.desktopOnly} ${!canScrollRight ? styles.disabled : ""}`}
            onClick={() => scroll("right")}
            disabled={!canScrollRight}
            aria-label="Ver más productos"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      </div>
    </section>
  );
};

export default RelatedProducts;
