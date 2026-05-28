"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, ChevronRight, Clock, Globe, Users } from "lucide-react";
import { getDashboard } from "@/libs/api/admin/adminDashboardApi";
import styles from "./upcoming-webinars.module.css";

const UpcomingWebinars: React.FC = () => {
  const [webinars, setWebinars] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const meses = ["ENE","FEB","MAR","ABR","MAY","JUN","JUL","AGO","SEP","OCT","NOV","DIC"];

  useEffect(() => {
    async function loadUpcomingWebinars() {
      try {
        const data = await getDashboard();
        setWebinars(data.upcoming_webinars || []);
      } catch (e) {
        console.error("Error cargando webinars:", e);
      } finally {
        setLoading(false);
      }
    }
    loadUpcomingWebinars();
  }, []);

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <div className={styles.headerLeft}>
          <div className={styles.headerIcon}>
            <Calendar size={16} />
          </div>
          <div>
            <h2>Próximos webinars</h2>
            <p>Eventos programados</p>
          </div>
        </div>
        <Link href="/admin/webinars" className={styles.btnGestionar}>
          Gestionar
          <ChevronRight size={13} strokeWidth={2.5} />
        </Link>
      </div>

      <div className={styles.webinarsList}>
        {loading ? (
          <p className={styles.loadingCell}>Cargando...</p>
        ) : webinars.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>
              <Calendar size={28} color="#ccc" strokeWidth={1.5} />
            </div>
            <span>No hay webinars próximos</span>
          </div>
        ) : (
          webinars.map((w, index) => {
            const date = new Date(w.event_date);
            const day = date.getDate();
            const month = meses[date.getMonth()];
            const regs = w.registration_count ?? 0;
            const start = w.start_time?.slice(0, 5) ?? "";
            const end = w.end_time?.slice(0, 5) ?? "";

            return (
              <div key={index} className={styles.webinarItem}>
                <div className={styles.webinarDate}>
                  <span className={styles.webinarDay}>{day}</span>
                  <span className={styles.webinarMonth}>{month}</span>
                </div>
                <div className={styles.webinarInfo}>
                  <p className={styles.webinarTitle}>{w.title}</p>
                  <div className={styles.webinarMeta}>
                    <span className={styles.metaChip}>
                      <Clock size={11} />
                      {start} – {end}
                    </span>
                    <span className={styles.metaChip}>
                      <Globe size={11} />
                      Online
                    </span>
                  </div>
                </div>
                <div className={styles.webinarRight}>
                  <span className={`${styles.regsBadge} ${regs > 0 ? styles.hasRegs : ""}`}>
                    <Users size={11} />
                    {regs} inscritos
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default UpcomingWebinars;
