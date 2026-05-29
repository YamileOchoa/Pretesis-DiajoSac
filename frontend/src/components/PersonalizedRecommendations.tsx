"use client";

import React, { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "./ProductCard";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useRecommendations } from "@/hooks/useRecommendations";
import styles from "./related-products.module.css";
import SectionContainer from "@/components/section-container/SectionContainer";

const PersonalizedRecommendations: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { profile, loading: profileLoading } = useProfile();

  const userId = isAuthenticated && profile ? profile.id : null;
  const { data, loading: recsLoading, error } = useRecommendations(userId);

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
    if (!recsLoading && data?.productos?.length) {
      updateScrollButtons();
      window.addEventListener("resize", updateScrollButtons);
      return () => window.removeEventListener("resize", updateScrollButtons);
    }
  }, [recsLoading, data]);

  const scroll = (direction: "left" | "right") => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({
        left: direction === "left" ? -300 : 300,
        behavior: "smooth",
      });
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  if (profileLoading || recsLoading) {
    return (
      <SectionContainer
        title="CARGANDO RECOMENDACIONES..."
        subtitle="Preparando algo especial"
        description="Buscando los mejores productos para ti."
        align="left"
      >
        <div className={styles.carouselWrapper}>
          <div className={styles.carouselContainer} style={{ display: 'flex', gap: '1rem', overflow: 'hidden' }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} className={styles.productCard} style={{ height: '380px', backgroundColor: '#f0f0f0', borderRadius: '12px', animation: 'pulse 1.5s infinite' }}></div>
            ))}
          </div>
        </div>
      </SectionContainer>
    );
  }

  const items = data?.productos ?? [];

  if (error || !items.length) {
    return null;
  }

  const title = data?.source === "fallback" ? "PRODUCTOS POPULARES" : "RECOMENDADO PARA TI";
  const subtitle = data?.source === "fallback" ? "Lo más vendido" : "Especialmente seleccionado";
  const description = data?.source === "fallback"
    ? "Descubre los productos favoritos de nuestros clientes."
    : "Basado en tus preferencias y navegación reciente.";

  return (
    <SectionContainer
      title={title}
      subtitle={subtitle}
      description={description}
      align="left"
    >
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
            {items.map((product) => (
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
    </SectionContainer>
  );
};

export default PersonalizedRecommendations;
