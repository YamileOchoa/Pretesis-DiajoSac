"use client";

import React, { useState, useEffect } from "react";
import styles from "./modals.module.css";
import type { Webinar } from "@/types/Webinar";

interface WebinarModalNuevoProps {
  isOpen: boolean;
  onClose: () => void;
  webinar?: Webinar | null;
  onSave: (data: { title: string; description: string; event_date: string; start_time: string; end_time: string }) => Promise<void>;
  isSaving: boolean;
  saveError: string;
}

const generateTimeOptions = () => {
  const opts = [];
  for (let h = 0; h < 24; h++) {
    for (const m of ["00", "30"]) {
      const hh = h.toString().padStart(2, "0");
      opts.push(`${hh}:${m}`);
    }
  }
  return opts;
};

const TIME_OPTIONS = generateTimeOptions();

const WebinarModalNuevo: React.FC<WebinarModalNuevoProps> = ({
  isOpen, onClose, webinar, onSave, isSaving, saveError,
}) => {
  const isEditing = !!webinar;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setLocalError("");
      if (webinar) {
        setTitle(webinar.title);
        setDescription(webinar.description ?? "");
        setStartTime(webinar.start_time.substring(0, 5));
        setEndTime(webinar.end_time.substring(0, 5));
        setEventDate(webinar.event_date);
      } else {
        setTitle("");
        setDescription("");
        setStartTime("");
        setEndTime("");
        setEventDate("");
      }
    }
  }, [isOpen, webinar]);

  const handleSave = async () => {
    if (!title.trim()) { setLocalError("El título es requerido"); return; }
    if (!startTime) { setLocalError("La hora de inicio es requerida"); return; }
    if (!endTime) { setLocalError("La hora de término es requerida"); return; }
    if (!eventDate) { setLocalError("La fecha del evento es requerida"); return; }
    
    // Validar orden de horas
    if (startTime >= endTime) { setLocalError("La hora de inicio debe ser anterior a la hora de término"); return; }

    setLocalError("");
    await onSave({
      title: title.trim(),
      description: description.trim(),
      start_time: startTime + ":00",
      end_time: endTime + ":00",
      event_date: eventDate,
    });
  };

  const displayError = localError || saveError;

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={`${styles.modal} ${styles.modalMd}`} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.modalTitleRow}>
            <span className={styles.modalDot} style={{ background: isEditing ? "#01b051" : "#01b051" }} />
            <h3>{isEditing ? "EDITAR WEBINAR" : "NUEVO WEBINAR"}</h3>
          </div>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>

        <div className={styles.modalBodySingle}>
          <div className={styles.formGroup}>
            <label>Título <span className={styles.req}>*</span></label>
            <input
              type="text"
              placeholder="Protección Respiratoria en Entornos Industriales"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className={styles.formGroup}>
            <label>Descripción</label>
            <textarea
              rows={3}
              placeholder="Descripción del webinar..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Hora de Inicio <span className={styles.req}>*</span></label>
              <select value={startTime} onChange={(e) => setStartTime(e.target.value)}>
                <option value="">Seleccionar...</option>
                {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className={styles.formGroup}>
              <label>Hora de Término <span className={styles.req}>*</span></label>
              <select value={endTime} onChange={(e) => setEndTime(e.target.value)}>
                <option value="">Seleccionar...</option>
                {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div className={styles.formGroup}>
            <label>Fecha del evento <span className={styles.req}>*</span></label>
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
            />
          </div>

          {displayError && <div className={styles.modalError}>{displayError}</div>}

          <div className={styles.modalActions}>
            <button className={styles.btnCancelAction} onClick={onClose}>Cancelar</button>
            <button className={`${styles.btnSave} ${isEditing ? styles.btnAmber : ""}`} onClick={handleSave} disabled={isSaving}>
              {isSaving ? "Guardando..." : (isEditing ? "Guardar cambios" : "Crear webinar")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WebinarModalNuevo;
