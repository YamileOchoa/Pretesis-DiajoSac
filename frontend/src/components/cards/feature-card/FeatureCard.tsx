import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Award, Handshake, CheckCircle, ArrowRight } from "lucide-react";
import styles from "./feature-card.module.css";

export interface FeatureCardProps {
  title: string;
  description: string;
  icon?: string;
  image?: string;
  imageAlt?: string;
  variant?: "default" | "bordered" | "minimal" | "accent";
  color?: "primary" | "secondary" | "neutral";
  size?: "sm" | "md" | "lg";
  href?: string;
  className?: string;
  children?: React.ReactNode;
}

const iconMap: Record<string, React.ReactNode> = {
  award: <Award size={24} />,
  handshake: <Handshake size={24} />,
  "check-circle": <CheckCircle size={24} />,
};

const FeatureCard: React.FC<FeatureCardProps> = ({
  title,
  description,
  icon,
  image,
  imageAlt = "",
  variant = "default",
  color = "primary",
  size = "md",
  href,
  className = "",
  children,
}) => {
  const cardClasses = `${styles.card} ${styles[`card-${variant}`]} ${styles[`card-${color}`]} ${styles[`card-${size}`]} ${className}`;

  const content = (
    <div className={styles.cardInner}>
      <div className={styles.cardHeader}>
        {icon && (
          <div className={styles.iconWrapper}>
            <div className={styles.icon}>{iconMap[icon] || <Award size={24} />}</div>
            <div className={styles.iconBg} />
          </div>
        )}

        {image && (
          <div className={styles.imageWrapper}>
            <Image
              src={image || "/placeholder.svg"}
              alt={imageAlt}
              title={imageAlt || `${title} | DIAJO SAC`}
              width={400}
              height={300}
              className={styles.image}
            />
          </div>
        )}

        <h3 className={styles.title}>{title}</h3>
      </div>

      <div className={styles.cardBody}>
        <p className={styles.description}>{description}</p>
        {children}
      </div>

      {href && (
        <div className={styles.cardFooter}>
          <span className={styles.learnMore}>
            Ver Productos
            <ArrowRight className={styles.arrowIcon} size={16} />
          </span>
        </div>
      )}
      <div className={styles.cardDecoration}></div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className={cardClasses}>
        {content}
      </Link>
    );
  }

  return <article className={cardClasses}>{content}</article>;
};

export default FeatureCard;
