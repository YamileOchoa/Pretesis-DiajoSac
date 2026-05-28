import React from "react";
import type { TrainingVideo } from "@/types/TrainingVideo";
import styles from "./video-card.module.css";

interface VideoCardProps {
  video: TrainingVideo;
}

export default function VideoCard({ video }: VideoCardProps) {
  function truncateDescription(
    desc: string | undefined,
    maxLength: number = 100
  ): string {
    if (!desc) return "";
    if (desc.length <= maxLength) return desc;
    const truncated = desc.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(" ");
    return (
      (lastSpace > 0 ? truncated.substring(0, lastSpace) : truncated) + "..."
    );
  }

  const shortDescription = truncateDescription(video.description, 100);

  return (
    <a
      href={video.youtube_url}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.videoCard}
      data-video-category={video.category_id}
    >
      <div className={styles.thumbnail}>
        {video.is_new === 1 && <span className={styles.badgeNew}>NUEVO</span>}
        <div className={styles.playOverlay}>
          <div className={styles.playButton}>▶</div>
        </div>
        <img src={video.thumbnail_url} alt={video.title} loading="lazy" />
        <span className={styles.duration}>{video.duration}</span>
      </div>
      <div className={styles.content}>
        <h4>{video.title}</h4>
        {shortDescription && <p>{shortDescription}</p>}

        <div className={styles.divider}></div>

        <div className={styles.meta}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <span>{video.duration}</span>
        </div>
      </div>
    </a>
  );
}
