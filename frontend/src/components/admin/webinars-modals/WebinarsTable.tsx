"use client";

import React, { useMemo, useState } from "react";
import { Search, Pencil, Eye, Trash2, Plus, Calendar, CheckCircle, Clock } from "lucide-react";
import styles from "./table.module.css";
import type { Webinar } from "@/types/Webinar";

interface WebinarsTableProps {
  webinars: Webinar[];
  loading: boolean;
  onNew: () => void;
  onEdit: (webinar: Webinar) => void;
  onView: (webinar: Webinar) => void;
  onDelete: (webinar: Webinar) => void;
}

const PAGE_SIZE = 6;
const trunc = (s: string, n = 35) => s?.length > n ? s.substring(0, n) + "…" : (s ?? "—");

const formatDate = (d: string) => {
  const parts = d.split("-");
  if (parts.length === 3) {
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).toLocaleDateString("es-PE", {
      day: "numeric", month: "short", year: "numeric",
    });
  }
  return new Date(d).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" });
};

const formatTime = (t: string) => t.substring(0, 5);

const WebinarsTable: React.FC<WebinarsTableProps> = ({
  webinars, loading, onNew, onEdit, onView, onDelete,
}) => {
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return q
      ? webinars.filter((w) =>
          (w.title ?? "").toLowerCase().includes(q) ||
          (w.description ?? "").toLowerCase().includes(q)
        )
      : webinars;
  }, [webinars, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(currentPage, totalPages);
  const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const pages: (number | "...")[] = [];
  if (totalPages > 1) {
    let prev = 0;
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
        if (prev && i - prev > 1) pages.push("...");
        pages.push(i);
        prev = i;
      }
    }
  }

  // Stats
  const total = webinars.length;
  const pending = webinars.filter(w => new Date(w.event_date) >= new Date()).length;
  const done = total - pending;

  return (
    <div>
      {/* STATS */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.iconTotal}`}>
            <Calendar size={22} />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Total de webinars</span>
            <span className={styles.statValue}>{loading ? "—" : total}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.iconPending}`}>
            <Clock size={22} />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Pendientes</span>
            <span className={styles.statValue}>{loading ? "—" : pending}</span>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={`${styles.statIcon} ${styles.iconDone}`}>
            <CheckCircle size={22} />
          </div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Realizados</span>
            <span className={styles.statValue}>{loading ? "—" : done}</span>
          </div>
        </div>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} size={16} />
          <input
            type="text"
            placeholder="Buscar webinar..."
            className={styles.searchInput}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
          />
        </div>
        <button className={styles.btnNew} onClick={onNew}>
          <Plus size={18} /> Agregar webinar
        </button>
      </div>

      <div className={styles.tableCard}>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              <th>TÍTULO DEL WEBINAR</th>
              <th>DESCRIPCIÓN</th>
              <th>HORA INICIO</th>
              <th>HORA TÉRMINO</th>
              <th>FECHA</th>
              <th>ESTADO</th>
              <th>ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className={styles.loadingCell}>Cargando...</td></tr>
            ) : slice.length === 0 ? (
              <tr><td colSpan={7} className={styles.loadingCell}>No se encontraron webinars</td></tr>
            ) : (
              slice.map((w) => {
                const isDone = new Date(w.event_date) < new Date();
                return (
                  <tr key={w.id}>
                    <td className={styles.tdTitle} title={w.title}>{trunc(w.title, 35)}</td>
                    <td className={styles.tdDesc} title={w.description}>{trunc(w.description ?? "", 40)}</td>
                    <td className={styles.tdTime}>{formatTime(w.start_time)}</td>
                    <td className={styles.tdTime}>{formatTime(w.end_time)}</td>
                    <td className={styles.tdDate}>{formatDate(w.event_date)}</td>
                    <td>
                      {isDone ? (
                        <span className={`${styles.badge} ${styles.badgeDone}`}>Realizado</span>
                      ) : w.is_active === 1 ? (
                        <span className={`${styles.badge} ${styles.badgeActive}`}>Pendiente</span>
                      ) : (
                        <span className={`${styles.badge} ${styles.badgeInactive}`}>Cancelado</span>
                      )}
                    </td>
                    <td>
                      <div className={styles.actions}>
                        <button className={`${styles.btnAction} ${styles.edit}`} title="Editar" onClick={() => onEdit(w)}>
                          <Pencil size={15} />
                        </button>
                        <button className={`${styles.btnAction} ${styles.view}`} title="Ver" onClick={() => onView(w)}>
                          <Eye size={15} />
                        </button>
                        <button className={`${styles.btnAction} ${styles.delete}`} title="Eliminar" onClick={() => onDelete(w)}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <div className={styles.tableFooter}>
          <span className={styles.countLabel}>
            Mostrando {slice.length} de {filtered.length} webinars
          </span>
          {totalPages > 1 && (
            <div className={styles.pagination}>
              <button className={styles.pageBtn} disabled={page === 1} onClick={() => setCurrentPage(page - 1)}>‹</button>
              {pages.map((p, idx) =>
                p === "..." ? (
                  <span key={`d-${idx}`} className={styles.pageDots}>···</span>
                ) : (
                  <button
                    key={p}
                    className={`${styles.pageBtn} ${p === page ? styles.active : ""}`}
                    onClick={() => setCurrentPage(Number(p))}
                  >
                    {p}
                  </button>
                )
              )}
              <button className={styles.pageBtn} disabled={page === totalPages} onClick={() => setCurrentPage(page + 1)}>›</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WebinarsTable;
