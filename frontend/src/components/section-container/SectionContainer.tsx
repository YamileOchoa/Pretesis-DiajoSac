import React from "react";
import styles from "./section-container.module.css";

export interface SectionContainerProps {
  id?: string;
  title: string;
  subtitle: string;
  description?: string;
  align?: "left" | "center" | "right";
  titleColor?: string;
  subtitleColor?: string;
  className?: string;
  children?: React.ReactNode;
}

const SectionContainer: React.FC<SectionContainerProps> = ({
  id,
  title,
  subtitle,
  description,
  align = "left",
  titleColor,
  subtitleColor,
  className = "",
  children,
}) => {
  const sectionClasses = `${styles.section} ${styles[`align-${align}`]} ${className}`;

  const titleStyle = titleColor ? { color: titleColor } : {};
  const subtitleStyle = subtitleColor ? { color: subtitleColor } : {};

  return (
    <section className={sectionClasses} id={id}>
      {(title || subtitle || description) && (
        <div className={styles.header}>
          {title && (
            <h2 className={styles.title} style={titleStyle}>
              {title}
            </h2>
          )}

          {subtitle && (
            <h3 className={styles.subtitle} style={subtitleStyle}>
              {subtitle}
            </h3>
          )}

          {description && <p className={styles.description}>{description}</p>}
        </div>
      )}

      <div className={styles.content}>
        {children}
      </div>
    </section>
  );
};

export default SectionContainer;
