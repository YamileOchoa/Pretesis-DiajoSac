"use client";

import React from "react";
import {
  Phone,
  Building,
  Calendar,
  Trash2,
  CheckCircle2,
  Clock,
} from "lucide-react";
import styles from "./MensajesModals.module.css";

interface ModalsProps {
  // Detail Modal
  isDetailOpen: boolean;
  onCloseDetail: () => void;
  // Confirm Modal
  isConfirmOpen: boolean;
  onCloseConfirm: () => void;
  onConfirmRespond: () => void;
  isConfirming: boolean;
  confirmError: string;
  // Delete Modal
  isDeleteOpen: boolean;
  onCloseDelete: () => void;
  onConfirmDelete: () => void;
  isDeleting: boolean;
  deleteError: string;

  // Shared state
  currentItem: any;
  currentType: "contact" | "registration";
  onOpenConfirmFromDetail: () => void;
  onOpenDeleteFromDetail: () => void;
  onOpenQuote: () => void;
}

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

const MensajesModals: React.FC<ModalsProps> = ({
  isDetailOpen,
  onCloseDetail,
  isConfirmOpen,
  onCloseConfirm,
  onConfirmRespond,
  isConfirming,
  confirmError,
  isDeleteOpen,
  onCloseDelete,
  onConfirmDelete,
  isDeleting,
  deleteError,
  currentItem,
  currentType,
  onOpenConfirmFromDetail,
  onOpenDeleteFromDetail,
  onOpenQuote,
}) => {
  const renderDetailModal = () => {
    if (!isDetailOpen || !currentItem) return null;

    const isContact = currentType === "contact";
    const firstName = isContact
      ? currentItem.sender_first_name
      : currentItem.first_name;
    const lastName = isContact
      ? currentItem.sender_last_name
      : currentItem.last_name;
    const email = isContact ? currentItem.sender_email : currentItem.email;
    const phone = isContact ? currentItem.sender_phone : currentItem.phone;
    const company = isContact
      ? currentItem.sender_company
      : currentItem.company;
    const bg = avatarColor(firstName + lastName);

    return (
      <div className={styles.modalOverlay} onClick={onCloseDetail}>
        <div
          className={styles.modalDetailBox}
          onClick={(e) => e.stopPropagation()}
        >
          <div className={styles.modalHeaderGreen}>
            <button className={styles.modalCloseBtn} onClick={onCloseDetail}>
              ✕
            </button>
            <div className={styles.detailSender}>
              <div className={styles.detailAvatar} style={{ background: bg }}>
                {getInitials(firstName, lastName)}
              </div>
              <div>
                <div className={styles.detailNameRow}>
                  <p className={styles.detailName}>
                    {firstName} {lastName}
                  </p>
                  {currentItem.is_responded ? (
                    <span
                      className={`${styles.detailStatusBadge} ${styles.badgeResponded}`}
                    >
                      ✓ Respondido
                    </span>
                  ) : (
                    <span
                      className={`${styles.detailStatusBadge} ${styles.badgePending}`}
                    >
                      Pendiente
                    </span>
                  )}
                </div>
                <p className={styles.detailEmail}>{email}</p>
              </div>
            </div>
            {!isContact && currentItem.webinar_title && (
              <div className={styles.detailWebinarRow}>
                <span className={styles.detailWebinarLabel}>WEBINAR</span>
                <span className={styles.detailWebinarSep}></span>
                <span className={styles.detailWebinarTitle}>
                  {currentItem.webinar_title}
                </span>
              </div>
            )}
          </div>

          <div className={styles.modalBody}>
            <div className={styles.detailFieldsGrid}>
              <div className={styles.detailField}>
                <p className={styles.fieldLabel}>
                  <Phone size={13} className="mr-1 inline-block" /> Teléfono
                </p>
                <p className={styles.fieldValue}>{phone}</p>
              </div>
              <div className={styles.detailField}>
                <p className={styles.fieldLabel}>
                  <Building size={13} className="mr-1 inline-block" /> Empresa
                </p>
                <p className={styles.fieldValue}>{company}</p>
              </div>
              <div className={styles.detailField}>
                <p className={styles.fieldLabel}>
                  <Calendar size={13} className="mr-1 inline-block" /> Fecha
                </p>
                <p className={styles.fieldValue}>
                  {formatDate(currentItem.created_at)}
                </p>
              </div>
              <div className={styles.detailField}>
                <p className={styles.fieldLabel}>Hora</p>
                <p className={styles.fieldValue}>
                  {formatTime(currentItem.created_at)}
                </p>
              </div>
            </div>

            {currentItem.message && (
              <div style={{ marginBottom: 18 }}>
                <p className={styles.sectionLabel}>Mensaje recibido</p>
                <div className={styles.detailMessageBox}>
                  {currentItem.message}
                </div>
              </div>
            )}

            {isContact && currentItem.quote_id && (
              <div
                className={styles.respondBlock}
                style={{
                  background: "#eff6ff",
                  borderColor: "#93c5fd",
                  marginBottom: 12,
                }}
              >
                <div>
                  <p
                    className={styles.respondTitle}
                    style={{ color: "#1e40af" }}
                  >
                    Solicitud de cotización
                  </p>
                  <p
                    className={styles.respondSubtitle}
                    style={{ color: "#2563eb" }}
                  >
                    La IA arma la cotización con los precios del catálogo y
                    genera el PDF para enviarlo al cliente.
                  </p>
                </div>
                <button
                  className={styles.respondBtn}
                  style={{ background: "#1d4ed8", color: "#fff" }}
                  onClick={() => {
                    onCloseDetail();
                    onOpenQuote();
                  }}
                >
                  Cotizar con IA
                </button>
              </div>
            )}

            <div
              className={styles.respondBlock}
              style={{
                background: currentItem.is_responded ? "#f0fdf4" : "#fffbeb",
                borderColor: currentItem.is_responded ? "#86efac" : "#fcd34d",
              }}
            >
              <div>
                <p
                  className={styles.respondTitle}
                  style={{
                    color: currentItem.is_responded ? "#15803d" : "#92400e",
                  }}
                >
                  {currentItem.is_responded
                    ? "✓ Correo de respuesta enviado"
                    : "Pendiente de respuesta"}
                </p>
                <p
                  className={styles.respondSubtitle}
                  style={{
                    color: currentItem.is_responded ? "#16a34a" : "#b45309",
                  }}
                >
                  {currentItem.is_responded
                    ? "Ya se registró el envío de respuesta a este contacto."
                    : `Recuerda enviar un correo a ${email} y marcarlo aquí.`}
                </p>
              </div>
              <button
                className={styles.respondBtn}
                style={{
                  background: currentItem.is_responded ? "#fef08a" : "#16a34a",
                  color: currentItem.is_responded ? "#854d0e" : "#fff",
                }}
                onClick={() => {
                  onCloseDetail();
                  onOpenConfirmFromDetail();
                }}
              >
                {currentItem.is_responded
                  ? "⏳ Desmarcar"
                  : "✉ Marcar respondido"}
              </button>
            </div>
          </div>

          <div className={styles.modalFooter}>
            {isContact && (
              <button
                className={styles.btnDeleteModal}
                onClick={() => {
                  onCloseDetail();
                  onOpenDeleteFromDetail();
                }}
              >
                <Trash2 size={14} className="mr-1" /> Eliminar
              </button>
            )}
            <button className={styles.btnCloseModal} onClick={onCloseDetail}>
              Cerrar
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderConfirmModal = () => {
    if (!isConfirmOpen || !currentItem) return null;

    const isContact = currentType === "contact";
    const email = isContact ? currentItem.sender_email : currentItem.email;

    return (
      <div className={styles.modalOverlay} onClick={onCloseConfirm}>
        <div
          className={styles.modalConfirmBox}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className={styles.confirmIconWrap}
            style={{
              background: currentItem.is_responded ? "#fef9c3" : "#dcfce7",
            }}
          >
            {currentItem.is_responded ? (
              <Clock size={26} className="text-yellow-600" />
            ) : (
              <CheckCircle2 size={26} className="text-green-600" />
            )}
          </div>
          <h3 className={styles.confirmTitle}>
            {currentItem.is_responded
              ? "¿Deshacer respuesta?"
              : "¿Confirmar respuesta enviada?"}
          </h3>
          <p className={styles.confirmSubtitle}>
            {currentItem.is_responded ? (
              "Esto volverá a marcarlo como pendiente de respuesta."
            ) : (
              <>
                Confirma que ya enviaste un correo a<br />
                <strong>{email}</strong>
              </>
            )}
          </p>
          <div className={styles.confirmActions}>
            <button
              className={styles.btnCancelConfirm}
              onClick={onCloseConfirm}
            >
              Cancelar
            </button>
            <button
              className={styles.btnOkConfirm}
              style={{
                background: currentItem.is_responded ? "#fde68a" : "#16a34a",
                color: currentItem.is_responded ? "#a16207" : "#fff",
              }}
              onClick={onConfirmRespond}
              disabled={isConfirming}
            >
              {isConfirming ? "Guardando..." : "Confirmar"}
            </button>
          </div>
          {confirmError && (
            <div className={styles.confirmError}>{confirmError}</div>
          )}
        </div>
      </div>
    );
  };

  const renderDeleteModal = () => {
    if (!isDeleteOpen || !currentItem) return null;

    const firstName = currentItem.sender_first_name;
    const lastName = currentItem.sender_last_name;

    return (
      <div className={styles.modalOverlay} onClick={onCloseDelete}>
        <div
          className={styles.modalConfirmBox}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className={styles.confirmIconWrap}
            style={{ background: "#fef2f2" }}
          >
            <Trash2 size={26} color="#ef4444" />
          </div>
          <h3 className={styles.confirmTitle}>¿Eliminar mensaje?</h3>
          <p className={styles.confirmSubtitle}>
            Vas a eliminar el mensaje de{" "}
            <strong>
              {firstName} {lastName}
            </strong>
            .<br />
            Esta acción no se puede deshacer.
          </p>
          <div className={styles.confirmActions}>
            <button className={styles.btnCancelConfirm} onClick={onCloseDelete}>
              Cancelar
            </button>
            <button
              className={styles.btnDeleteConfirm}
              onClick={onConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Eliminando..." : "Sí, eliminar"}
            </button>
          </div>
          {deleteError && (
            <div className={styles.confirmError}>{deleteError}</div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {renderDetailModal()}
      {renderConfirmModal()}
      {renderDeleteModal()}
    </>
  );
};

export default MensajesModals;
