"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./brands-carousel.module.css";
import type { Brand } from "../../types/Brand";

interface BrandsCarouselProps {
  brands: Brand[];
}

const BrandsCarousel: React.FC<BrandsCarouselProps> = ({ brands }) => {
  const carouselRef = useRef<HTMLDivElement>(null);
  const autoScrollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const startAutoScroll = () => {
    if (autoScrollIntervalRef.current !== null) return;
    
    autoScrollIntervalRef.current = setInterval(() => {
      if (carouselRef.current) {
        const carousel = carouselRef.current;
        if (carousel.scrollLeft >= carousel.scrollWidth / 2) {
          carousel.scrollLeft = 0;
        } else {
          carousel.scrollLeft += 1;
        }
      }
    }, 30);
  };

  const stopAutoScroll = () => {
    if (autoScrollIntervalRef.current !== null) {
      clearInterval(autoScrollIntervalRef.current);
      autoScrollIntervalRef.current = null;
    }
  };

  useEffect(() => {
    startAutoScroll();
    return () => stopAutoScroll();
  }, []);

  const handleScroll = (direction: "left" | "right") => {
    if (carouselRef.current) {
      const scrollAmount = 200;
      carouselRef.current.scrollLeft += direction === "left" ? -scrollAmount : scrollAmount;
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.carouselWrapper}>
        <button 
          className={`${styles.arrow} ${styles.arrowLeft}`} 
          onClick={() => handleScroll("left")}
          aria-label="Anterior"
        >
          ‹
        </button>
        <button 
          className={`${styles.arrow} ${styles.arrowRight}`} 
          onClick={() => handleScroll("right")}
          aria-label="Siguiente"
        >
          ›
        </button>

        <div className={styles.carouselContainer}>
          <div 
            ref={carouselRef} 
            className={styles.carousel}
            onMouseEnter={stopAutoScroll}
            onMouseLeave={startAutoScroll}
          >
            {/* Double the brands for infinite loop effect */}
            {[...brands, ...brands].map((brand, index) => (
              <Link
                key={`${brand.id}-${index}`}
                className={styles.brandCard}
                href={`/productos?brand=${brand.id}`}
                aria-label={brand.name}
              >
                <Image
                  src={brand.image_url}
                  alt={brand.name}
                  title={brand.name}
                  width={100}
                  height={100}
                  className={styles.brandLogo}
                />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BrandsCarousel;
