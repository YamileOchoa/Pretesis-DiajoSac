"use client";

import React, { useMemo, useState } from "react";
import { Search, Pencil, Eye, Trash2, Plus } from "lucide-react";
import styles from "./table.module.css";
import type { TrainingVideo } from "@/types/TrainingVideo";
import type { VideoCategory } from "@/types/VideoCategory";

interface VideosTableProps {
  videos: TrainingVideo[];
  categories: VideoCategory[];
  loading: boolean;
  onNew: () => void;
  onEdit: (video: TrainingVideo) => void;
  onView: (video: TrainingVideo) => void;
  onDelete: (video: TrainingVideo) => void;
}

const PAGE_SIZE = 6;
const trunc = (s: string, n = 30) => s?.length > n ? s.substring(0, n) + "…" : (s ?? "—");
const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" });

const VideosTable: React.FC<VideosTableProps> = ({
  videos, categories, loading, onNew, onEdit, onView, onDelete,
}) => {
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const catMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return q
      ? videos.filter((v) =>
          (v.title ?? "").toLowerCase().includes(q) ||
          (v.description ?? "").toLowerCase().includes(q)
        )
      : videos;
  }, [videos, search]);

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

  const handleSearch = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };

  return (
    <div>
      <div className={styles.toolbar}>
        <div className={styles.searchWrapper}>
          <Search className={styles.searchIcon} size={16} />
          <input
            type="text"
            placeholder="Buscar video..."
            className={styles.searchInput}
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <button className={styles.btnNew} onClick={onNew}>
          <Plus size={18} /> Nuevo Video
        </button>
      </div>

      <div className={styles.tableCard}>
        <table className={styles.dataTable}>
          <thead>
            <tr>
              <th>TÍTULO DEL VIDEO</th>
              <th>DESCRIPCIÓN</th>
              <th>PORTADA</th>
              <th>VIDEO URL</th>
              <th>CATEGORÍA</th>
              <th>VISIBILIDAD</th>
              <th>CREADO</th>
              <th>ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className={styles.loadingCell}>Cargando...</td></tr>
            ) : slice.length === 0 ? (
              <tr><td colSpan={8} className={styles.loadingCell}>No se encontraron videos</td></tr>
            ) : (
              slice.map((v) => (
                <tr key={v.id}>
                  <td className={styles.tdTitle} title={v.title}>{trunc(v.title, 28)}</td>
                  <td className={styles.tdDesc} title={v.description}>{trunc(v.description ?? "", 38)}</td>
                  <td className={styles.thumbWrap}>
                    <img src={v.thumbnail_url} alt={v.title} />
                  </td>
                  <td className={styles.tdUrl}>
                    <a href={v.youtube_url} target="_blank" rel="noreferrer" className={styles.ytLink}>
                      {trunc(v.youtube_url, 24)}
                    </a>
                  </td>
                  <td>{catMap[v.category_id] ?? `Cat. ${v.category_id}`}</td>
                  <td>
                    {v.is_active === 1 ? (
                      <span className={`${styles.badge} ${styles.badgeActive}`}>Activo</span>
                    ) : (
                      <span className={`${styles.badge} ${styles.badgeInactive}`}>Inactivo</span>
                    )}
                    {v.is_featured === 1 && (
                      <span className={`${styles.badge} ${styles.badgeFeatured}`}>★</span>
                    )}
                  </td>
                  <td className={styles.tdDate}>{formatDate(v.created_at)}</td>
                  <td>
                    <div className={styles.actions}>
                      <button className={`${styles.btnAction} ${styles.edit}`} title="Editar" onClick={() => onEdit(v)}>
                        <Pencil size={15} />
                      </button>
                      <button className={`${styles.btnAction} ${styles.view}`} title="Ver" onClick={() => onView(v)}>
                        <Eye size={15} />
                      </button>
                      <button className={`${styles.btnAction} ${styles.delete}`} title="Eliminar" onClick={() => onDelete(v)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className={styles.tableFooter}>
          <span className={styles.countLabel}>
            Mostrando {slice.length} de {filtered.length} videos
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

export default VideosTable;
