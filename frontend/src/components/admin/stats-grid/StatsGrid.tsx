"use client";

import React, { useEffect, useState } from "react";
import { Package, SquarePlay, Calendar, MessagesSquare, Tag } from "lucide-react";
import { getDashboard } from "@/libs/api/admin/adminDashboardApi";
import styles from "./stats-grid.module.css";

const StatsGrid: React.FC = () => {
  const [stats, setStats] = useState({
    total_products: "--",
    total_videos: "--",
    total_registrations: "--",
    total_messages: "--",
    total_brands: "--",
  });

  useEffect(() => {
    async function loadStats() {
      try {
        const data = await getDashboard();
        const s = data.stats;
        setStats({
          total_products: s.total_products.toString(),
          total_videos: s.total_videos.toString(),
          total_registrations: s.total_registrations.toString(),
          total_messages: s.total_messages.toString(),
          total_brands: s.total_brands.toString(),
        });
      } catch (e) {
        console.error("Error cargando stats:", e);
      }
    }
    loadStats();
  }, []);

  const statItems = [
    { label: "Productos activos", value: stats.total_products, icon: <Package size={20} />, color: "#01b051", bg: "#e8f5ee" },
    { label: "Videos de capacitación", value: stats.total_videos, icon: <SquarePlay size={20} />, color: "#6c63ff", bg: "#e8f0ff" },
    { label: "Registros en webinars", value: stats.total_registrations, icon: <Calendar size={20} />, color: "#f59e0b", bg: "#fff5e8" },
    { label: "Mensajes pendientes", value: stats.total_messages, icon: <MessagesSquare size={20} />, color: "#a855f7", bg: "#f0e8ff" },
    { label: "Marcas disponibles", value: stats.total_brands, icon: <Tag size={20} />, color: "#ef4444", bg: "#ffe8e8" },
  ];

  return (
    <div className={styles.statsGrid}>
      {statItems.map((item, index) => (
        <div key={index} className={styles.statCard}>
          <div 
            className={styles.statIcon} 
            style={{ backgroundColor: item.bg, color: item.color }}
          >
            {item.icon}
          </div>
          <div className={styles.statNumber}>{item.value}</div>
          <div className={styles.statLabel}>{item.label}</div>
        </div>
      ))}
    </div>
  );
};

export default StatsGrid;
