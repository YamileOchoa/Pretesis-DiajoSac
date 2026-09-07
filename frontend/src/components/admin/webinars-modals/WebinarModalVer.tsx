"use client";

import React from "react";
import styles from "./modals.module.css";
import type { Webinar } from "@/types/Webinar";
import type { WebinarRegistration } from "@/types/WebinarRegistration";

interface WebinarModalVerProps {
  isOpen: boolean;
  onClose: () => void;
  webinar: Webinar | null;
  registrations: WebinarRegistration[];
  loadingRegistrations: boolean;
}

const formatDate = (d: string) => {
  const parts = d.split("-");
  if (parts.length === 3) {
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).toLocaleDateString("es-PE", {
      day: "numeric", month: "long", year: "numeric",
    });
  }
  return new Date(d).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" });
};

const formatTime = (t: string) => t.substring(0, 5);
const formatDateTime = (d: string) => new Date(d).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

const WebinarModalVer: React.FC<WebinarModalVerProps> = ({
  isOpen, onClose, webinar, registrations, loadingRegistrations
}) => {
  if (!isOpen || !webinar) return null;

  const isDone = new Date(webinar.event_date) < new Date();
  const statusText = isDone ? "Realizado" : (webinar.is_active === 1 ? "Pendiente" : "Cancelado");

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={`${styles.modal} ${styles.modalLg}`} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} style={{ background: "#3b82f6" }} />
            <h3>VER WEBINAR</h3>
          </div>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>

        <div className={styles.modalBodySingle}>
          <div className={styles.formGroup}>
            <label>Título:</label>
            <input type="text" readOnly className={styles.readonlyField} value={webinar.title} />
          </div>
          <div className={styles.formGroup}>
            <label>Descripción:</label>
            <textarea rows={3} readOnly className={styles.readonlyField} style={{ resize: "none" }} value={webinar.description ?? ""} />
          </div>
          
          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Hora de Inicio:</label>
              <input type="text" readOnly className={styles.readonlyField} value={formatTime(webinar.start_time)} />
            </div>
            <div className={styles.formGroup}>
              <label>Hora de Término:</label>
              <input type="text" readOnly className={styles.readonlyField} value={formatTime(webinar.end_time)} />
            </div>
          </div>
          
          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Fecha del evento:</label>
              <input type="text" readOnly className={styles.readonlyField} value={formatDate(webinar.event_date)} />
            </div>
            <div className={styles.formGroup}>
              <label>Estado:</label>
              <input type="text" readOnly className={styles.readonlyField} value={statusText} />
            </div>
          </div>

          {/* Inscripciones */}
          <div className={styles.registrationsSection}>
            <div className={styles.regHeader}>
              <span className={styles.regTitle}>Inscripciones</span>
              <span className={styles.regBadge}>{registrations.length}</span>
            </div>
            <div className={styles.regTableWrap}>
              <table className={styles.regTable}>
                <thead>
                  <tr>
                    <th>NOMBRE</th>
                    <th>EMAIL</th>
                    <th>TELÉFONO</th>
                    <th>EMPRESA</th>
                    <th>FECHA</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingRegistrations ? (
                    <tr><td colSpan={5} className={styles.regEmpty}>Cargando...</td></tr>
                  ) : registrations.length === 0 ? (
                    <tr><td colSpan={5} className={styles.regEmpty}>No hay inscritos en este webinar</td></tr>
                  ) : (
                    registrations.map(r => (
                      <tr key={r.id}>
                        <td>{r.first_name} {r.last_name}</td>
                        <td>{r.email}</td>
                        <td>{r.phone}</td>
                        <td>{r.company}</td>
                        <td>{formatDateTime(r.created_at)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className={styles.modalActions} style={{ marginTop: "1.5rem" }}>
            <button className={styles.btnCancelAction} onClick={onClose}>Cerrar</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WebinarModalVer;
