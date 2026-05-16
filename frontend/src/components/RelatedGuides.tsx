"use client";

import React, { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import GuideCard from "./guide-card/GuideCard";
import type { Guide } from "@/types/Guide";
import styles from "./related-guides.module.css";

interface RelatedGuidesProps {
  guides: Guide[];
}

export default function RelatedGuides({ guides }: RelatedGuidesProps) {
  const carouselTrackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollButtons = () => {
    if (carouselTrackRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = carouselTrackRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 5);
    }
  };

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, [guides]);

  const scroll = (direction: "left" | "right") => {
    if (carouselTrackRef.current) {
      const card = carouselTrackRef.current.querySelector('[class*="guideCard"]') as HTMLElement;
      if (card) {
        const cardWidth = card.offsetWidth;
        const gap = 24;
        const scrollAmount = direction === "left" ? -(cardWidth + gap) : (cardWidth + gap);
        carouselTrackRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
      }
    }
  };

  if (guides.length === 0) return null;

  return (
    <section className={styles.relatedGuides}>
      <h2 className={styles.sectionTitle}>Otras guías que podrían interesarte</h2>

      <div className={styles.carouselContainer}>
        <button
          className={`${styles.carouselButton} ${styles.prevButton} ${!canScrollLeft ? styles.disabled : ""}`}
          onClick={() => scroll("left")}
          disabled={!canScrollLeft}
          aria-label="Ver guías anteriores"
        >
          <ChevronLeft />
        </button>

        <div 
          className={styles.carouselTrack} 
          ref={carouselTrackRef}
          onScroll={updateScrollButtons}
        >
          {guides.map((guide) => (
            <div key={guide.id} className={styles.guideCardItem}>
              <GuideCard guide={guide} />
            </div>
          ))}
        </div>

        <button
          className={`${styles.carouselButton} ${styles.nextButton} ${!canScrollRight ? styles.disabled : ""}`}
          onClick={() => scroll("right")}
          disabled={!canScrollRight}
          aria-label="Ver más guías"
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}
