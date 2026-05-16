"use client";

import React, { useState } from "react";
import type { TrainingVideo } from "@/types/TrainingVideo";
import styles from "./featured-video.module.css";

interface FeaturedVideoProps {
  video: TrainingVideo;
}

export default function FeaturedVideo({ video }: FeaturedVideoProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  function extractVideoId(url: string): string {
    const match = url.match(
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/
    );
    return match ? match[1] : "";
  }

  const videoId = extractVideoId(video.youtube_url);

  return (
    <div className={styles.featuredVideo}>
      <div className={styles.playerWrapper}>
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&enablejsapi=1`}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          onLoad={() => {
            // Simplified logic: we don't strictly need the API for basic hide/show
            // if we just want it to look like the original.
            // But we'll keep it simple for now.
          }}
        ></iframe>

        {video.duration && (
          <span
            className={styles.duration}
            style={{ 
              opacity: isPlaying ? 0 : 1,
              visibility: isPlaying ? "hidden" : "visible" 
            }}
          >
            {video.duration}
          </span>
        )}
      </div>
    </div>
  );
}
