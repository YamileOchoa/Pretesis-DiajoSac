"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { getDashboard } from "@/libs/api/admin/adminDashboardApi";
import styles from "./recent-videos.module.css";

const RecentVideos: React.FC = () => {
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadVideos() {
      try {
        const data = await getDashboard();
        setVideos(data.recent_videos || []);
      } catch (e) {
        console.error("Error cargando videos recientes:", e);
      } finally {
        setLoading(false);
      }
    }
    loadVideos();
  }, []);

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <div>
          <h2>Videos de capacitación</h2>
          <p>Últimos videos subidos</p>
        </div>
        <Link href="/admin/videos" className={styles.verTodos}>Ver todos</Link>
      </div>

      <div className={styles.videosGrid}>
        {loading ? (
          <div className={styles.loadingCell}>Cargando...</div>
        ) : videos.length > 0 ? (
          videos.map((v) => (
            <div key={v.id} className={styles.videoItem}>
              <div className={styles.thumbWrapper}>
                <img src={v.thumbnail_url} alt={v.title} className={styles.thumb} />
                <span className={styles.playIcon}>
                  <Play size={14} fill="white" color="white" />
                </span>
              </div>
              <div className={styles.videoInfo}>
                <p className={styles.videoTitle}>{v.title}</p>
                <span className={styles.videoDuration}>{v.duration}</span>
              </div>
            </div>
          ))
        ) : (
          <div className={styles.loadingCell}>No hay videos</div>
        )}
      </div>
    </div>
  );
};

export default RecentVideos;