import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import type { Guide } from "@/types/Guide";
import styles from "./guide-card.module.css";

interface GuideCardProps {
  guide: Guide;
}

export default function GuideCard({ guide }: GuideCardProps) {
  const { id, title, description, image_url } = guide;

  return (
    <article className={styles.guideCard}>
      <Link href={`/guias/${id}`} className={styles.cardLink}>
        <div className={styles.imageContainer}>
          <Image
            src={image_url || "/placeholder.svg"}
            alt={title}
            width={400}
            height={250}
            className={styles.guideImage}
          />
        </div>

        <div className={styles.content}>
          <h3 className={styles.title}>{title}</h3>
          <p className={styles.description}>{description}</p>
          <div className={styles.action}>
            <span className={styles.readMore}>
              Leer guía
              <ArrowRight size={16} />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
