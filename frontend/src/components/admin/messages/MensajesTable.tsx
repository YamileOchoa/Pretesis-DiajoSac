"use client";

import React, { useState, useMemo } from "react";
import { Search, Eye, CheckCircle2, Circle, Trash2 } from "lucide-react";
import styles from "./MensajesTable.module.css";

interface MensajesTableProps {
  contacts: any[];
  registrations: any[];
  loading: boolean;
  onOpenDetail: (item: any, type: "contact" | "registration") => void;
  onOpenConfirm: (item: any, type: "contact" | "registration") => void;
  onOpenDelete: (item: any) => void;
  activeTab: "contacts" | "registrations";
  setActiveTab: (tab: "contacts" | "registrations") => void;
}

const PAGE_SIZE = 10;

// Helpers
const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
const formatTime = (d: string) =>
  new Date(d).toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
  });
const getInitials = (first: string, last: string) =>
  `${first?.[0] || ""}${last?.[0] || ""}`.toUpperCase();
const avatarColor = (name: string) => {
  const colors = [
    "#16a34a",
    "#0891b2",
    "#7c3aed",
    "#db2777",
    "#ea580c",
    "#ca8a04",
    "#0d9488",
  ];
  let h = 0;
  for (const c of name || "") h = (h + c.charCodeAt(0)) % colors.length;
  return colors[h];
};
const getContactFields = (item: any) => ({
  firstName: item.sender_first_name || "",
  lastName: item.sender_last_name || "",
  email: item.sender_email || "",
  phone: item.sender_phone || "",
  company: item.sender_company || "",
});
const getRegFields = (item: any) => ({
  firstName: item.first_name || "",
  lastName: item.last_name || "",
  email: item.email || "",
  phone: item.phone || "",
  company: item.company || "",
});

const MensajesTable: React.FC<MensajesTableProps> = ({
  contacts,
  registrations,
  loading,
  onOpenDetail,
  onOpenConfirm,
  onOpenDelete,
  activeTab,
  setActiveTab,
}) => {
  const [searchValue, setSearchValue] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const isContact = activeTab === "contacts";
  const data = isContact ? contacts : registrations;

  const pendingCount = data.filter((item: any) => !item.is_responded).length;
  const contactsPending = contacts.filter((c: any) => !c.is_responded).length;
  const regsPending = registrations.filter((r: any) => !r.is_responded).length;

  const filtered = useMemo(() => {
    return data.filter((item: any) => {
      const fields = isContact ? getContactFields(item) : getRegFields(item);
      const webinarTitle = !isContact ? (item.webinar_title ?? "") : "";
      const text =
        `${fields.firstName} ${fields.lastName} ${fields.email} ${fields.company} ${webinarTitle}`.toLowerCase();
      return text.includes(searchValue.toLowerCase());
    });
  }, [data, searchValue, isContact]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const start = (currentPage - 1) * PAGE_SIZE;
  const paginated = filtered.slice(start, start + PAGE_SIZE);

  const pages = [];
  const delta = 1;
  const startPage = Math.max(1, currentPage - delta);
  const endPage = Math.min(totalPages, currentPage + delta);

  if (startPage > 1) {
    pages.push(1);
    if (startPage > 2) pages.push("...");
  }
  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }
  if (endPage < totalPages) {
    if (endPage < totalPages - 1) pages.push("...");
    pages.push(totalPages);
  }

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value);
    setCurrentPage(1);
  };

  const handleTabChange = (tab: "contacts" | "registrations") => {
    setActiveTab(tab);
    setSearchValue("");
    setCurrentPage(1);
  };

  return (
    <div className={styles.mainCard}>
      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.tabs}>
          <button
            className={`${styles.tabBtn} ${activeTab === "contacts" ? styles.active : ""}`}
            onClick={() => handleTabChange("contacts")}
          >
            Contactos
            <span className={styles.tabCount}>{contacts.length}</span>
            {contactsPending > 0 && (
              <span className={styles.tabPending}>{contactsPending} pend.</span>
            )}
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === "registrations" ? styles.active : ""}`}
            onClick={() => handleTabChange("registrations")}
          >
            Inscripciones
            <span className={styles.tabCount}>{registrations.length}</span>
            {regsPending > 0 && (
              <span className={styles.tabPending}>{regsPending} pend.</span>
            )}
          </button>
        </div>

        <div className={styles.searchWrap}>
          <Search className={styles.searchIcon} size={16} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder={
              activeTab === "contacts"
                ? "Buscar por nombre, empresa..."
                : "Buscar por nombre, webinar..."
            }
            value={searchValue}
            onChange={handleSearch}
          />
        </div>
      </div>

      {/* Table Area */}
      {loading ? (
        <div className={styles.tableLoading}>
          <div className={styles.spinner}></div>
          <p>Cargando mensajes...</p>
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className={styles.msgTable}>
            <thead>
              <tr>
                <th>Remitente</th>
                {!isContact && <th>Webinar</th>}
                <th>Empresa</th>
                <th>Contacto</th>
                <th>Mensaje</th>
                <th>Estado</th>
                <th>Fecha</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={isContact ? 7 : 8} className={styles.emptyRow}>
                    No se encontraron resultados
                  </td>
                </tr>
              ) : (
                paginated.map((item: any) => {
                  const fields = isContact
                    ? getContactFields(item)
                    : getRegFields(item);
                  const bg = avatarColor(fields.firstName + fields.lastName);
                  const typeLabel = isContact ? "contact" : "registration";
                  const rowBg = !item.is_responded ? "#fffef5" : "#fff";

                  return (
                    <tr
                      key={item.id}
                      className={styles.msgRow}
                      style={{ background: rowBg }}
                    >
                      <td>
                        <div className={styles.senderCell}>
                          <div
                            className={styles.avatar}
                            style={{ background: bg }}
                          >
                            {getInitials(fields.firstName, fields.lastName)}
                            {!item.is_responded && (
                              <span className={styles.avatarDot}></span>
                            )}
                          </div>
                          <div>
                            <p className={styles.senderName}>
                              {fields.firstName} {fields.lastName}
                              {isContact && item.quote_id && (
                                <span
                                  title={`Cotización: ${item.quote_status}`}
                                  style={{
                                    marginLeft: 8,
                                    fontSize: 11,
                                    padding: "1px 8px",
                                    borderRadius: 999,
                                    background: "#dbeafe",
                                    color: "#1e40af",
                                    fontWeight: 600,
                                  }}
                                >
                                  Cotización
                                </span>
                              )}
                            </p>
                            <p className={styles.senderEmail}>{fields.email}</p>
                          </div>
                        </div>
                      </td>
                      {!isContact && (
                        <td>
                          <span className={styles.webinarBadge}>
                            {item.webinar_title ??
                              `Webinar #${item.webinar_id}`}
                          </span>
                        </td>
                      )}
                      <td>
                        <p className={styles.cellCompany}>{fields.company}</p>
                      </td>
                      <td>
                        <p className={styles.cellPhone}>{fields.phone}</p>
                      </td>
                      <td className={styles.cellMessage}>
                        {item.message ? (
                          <p className={styles.messagePreview}>
                            {item.message}
                          </p>
                        ) : (
                          <span className={styles.noMessage}>Sin mensaje</span>
                        )}
                      </td>
                      <td>
                        {item.is_responded ? (
                          <span
                            className={`${styles.badge} ${styles.badgeResponded}`}
                          >
                            <CheckCircle2 size={11} className="mr-1" />{" "}
                            Respondido
                          </span>
                        ) : (
                          <span
                            className={`${styles.badge} ${styles.badgePending}`}
                          >
                            <Circle size={11} className="mr-1" /> Pendiente
                          </span>
                        )}
                      </td>
                      <td>
                        <p className={styles.cellDate}>
                          {formatDate(item.created_at)}
                        </p>
                        <p className={styles.cellTime}>
                          {formatTime(item.created_at)}
                        </p>
                      </td>
                      <td>
                        <div className={styles.actionBtns}>
                          <button
                            className={`${styles.actionBtn} ${styles.btnEye}`}
                            title="Ver detalle"
                            onClick={() => onOpenDetail(item, typeLabel)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            className={`${styles.actionBtn} ${item.is_responded ? styles.btnCheckDone : styles.btnCheckPending}`}
                            title={
                              item.is_responded
                                ? "Desmarcar"
                                : "Marcar respondido"
                            }
                            onClick={() => onOpenConfirm(item, typeLabel)}
                          >
                            <CheckCircle2 size={13} />
                          </button>
                          {isContact && (
                            <button
                              className={`${styles.actionBtn} ${styles.btnTrash}`}
                              title="Eliminar"
                              onClick={() => onOpenDelete(item)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer */}
      {!loading && (
        <div className={styles.tableFooter}>
          <p className={styles.footerText}>
            Mostrando{" "}
            <strong>
              {start + 1 > filtered.length ? 0 : start + 1}–
              {Math.min(start + PAGE_SIZE, filtered.length)}
            </strong>{" "}
            de <strong>{filtered.length}</strong> registros
            {pendingCount > 0 && (
              <span>
                {" "}
                ·{" "}
                <span className={styles.footerPending}>
                  {pendingCount} pendientes de respuesta
                </span>
              </span>
            )}
          </p>

          <div className={styles.pagination}>
            {totalPages > 1 && (
              <>
                <button
                  className={styles.pageBtn}
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                >
                  ‹
                </button>
                {pages.map((p, idx) => (
                  <button
                    key={idx}
                    className={`${styles.pageBtn} ${p === currentPage ? styles.active : ""}`}
                    disabled={p === "..."}
                    onClick={() => p !== "..." && setCurrentPage(Number(p))}
                  >
                    {p}
                  </button>
                ))}
                <button
                  className={styles.pageBtn}
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                >
                  ›
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MensajesTable;
