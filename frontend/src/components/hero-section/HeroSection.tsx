"use client";

import React, { useEffect, useState } from "react";
import styles from "./hero-section.module.css";

interface HeroSectionProps {
  backgroundUrl: string;
  darkHero?: boolean;
  title?: React.ReactNode;
  paragraph?: React.ReactNode;
  slogan?: React.ReactNode;
  stats?: React.ReactNode;
  button?: React.ReactNode;
  children?: React.ReactNode;
}

const HeroSection: React.FC<HeroSectionProps> = ({
  backgroundUrl,
  darkHero = true,
  title,
  paragraph,
  slogan,
  stats,
  button,
}) => {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(true);
  }, []);

  return (
    <section
      className={`${styles.heroSection} ${darkHero ? styles.heroDark : styles.heroLight} ${loaded ? styles.loaded : ""}`}
      style={{ "--hero-bg": `url('${backgroundUrl}')` } as React.CSSProperties}
    >
      <div className={styles.container}>
        <div className={styles.content}>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.paragraph}>{paragraph}</p>
          <strong className={styles.slogan}>{slogan}</strong>
          {stats && (
            <div className={styles.statsContainer}>
              {stats}
            </div>
          )}
          <div className={styles.ctaWrapper}>
            {button}
            <div className={styles.ctaDecoration}></div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
