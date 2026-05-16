"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Package, SquarePlay, CalendarHeart, BookText, Layers, Tag } from "lucide-react";
import { getDashboard } from "@/libs/api/admin/adminDashboardApi";
import styles from "./quick-access.module.css";

const QuickAccess: React.FC = () => {
  const [stats, setStats] = useState({
    total_products: "--",
    total_videos: "--",
    total_webinars: "--",
    total_guides: "--",
    total_brands: "--",
    total_categories: "--",
  });

  useEffect(() => {
    async function loadQuickAccess() {
      try {
        const data = await getDashboard();
        const s = data.stats;
        setStats({
          total_products: s.total_products.toString(),
          total_videos: s.total_videos.toString(),
          total_webinars: s.total_webinars.toString(),
          total_guides: s.total_guides.toString(),
          total_brands: s.total_brands.toString(),
          total_categories: s.total_categories.toString(),
        });
      } catch (e) {
        console.error("Error cargando acceso rápido:", e);
      }
    }
    loadQuickAccess();
  }, []);

  const items = [
    { href: "/admin/productos", icon: <Package size={20} />, label: "Nuevo producto", count: `${stats.total_products} productos`, bgColor: "#e8f5ee", iconColor: "#01b051" },
    { href: "/admin/videos", icon: <SquarePlay size={20} />, label: "Nuevo video", count: `${stats.total_videos} videos`, bgColor: "#e8f0ff", iconColor: "#6c63ff" },
    { href: "/admin/webinars", icon: <CalendarHeart size={20} />, label: "Nuevo webinar", count: `${stats.total_webinars} webinars`, bgColor: "#fff5e8", iconColor: "#f59e0b" },
    { href: "/admin/guias", icon: <BookText size={20} />, label: "Nuevo blog", count: `${stats.total_guides} guías`, bgColor: "#f0e8ff", iconColor: "#a855f7" },
    { href: "/admin/marcas", icon: <Layers size={20} />, label: "Nueva marca", count: `${stats.total_brands} marcas`, bgColor: "#ffe8e8", iconColor: "#ef4444" },
    { href: "/admin/categorias", icon: <Tag size={20} />, label: "Nueva categoría", count: `${stats.total_categories} categorías`, bgColor: "#e8f0ff", iconColor: "#3b82f6" },
  ];

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <h2>Acceso rápido</h2>
      </div>
      <div className={styles.quickGrid}>
        {items.map((item, index) => (
          <Link key={index} href={item.href} className={styles.quickItem}>
            <div
              className={styles.quickIconWrapper}
              style={{ backgroundColor: item.bgColor, color: item.iconColor }}
            >
              {item.icon}
            </div>
            <p>{item.label}</p>
            <span className={styles.quickSub}>{item.count}</span>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default QuickAccess;
