"use client";

import React, { useState, useEffect } from "react";
import { X, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import type { AdminOrderStatus } from "@/types/AdminOrder";
import styles from "./order-status-modal.module.css";

const STATUS_LABELS: Record<AdminOrderStatus, string> = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  listo: "Listo para entrega",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

interface OrderStatusModalProps {
  isOpen: boolean;
  targetStatus: AdminOrderStatus | null;
  orderShortId: string;
  actionLoading: boolean;
  actionError: string;
  onClose: () => void;
  onConfirm: (
    status: AdminOrderStatus,
    adminNotes?: string,
    cancelReason?: string
  ) => void;
}

export const OrderStatusModal: React.FC<OrderStatusModalProps> = ({
  isOpen,
  targetStatus,
  orderShortId,
  actionLoading,
  actionError,
  onClose,
  onConfirm,
}) => {
  const [adminNotes, setAdminNotes] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [validationError, setValidationError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAdminNotes("");
      setCancelReason("");
      setValidationError("");
      setIsSubmitting(false);
    }
  }, [isOpen, targetStatus]);

  useEffect(() => {
    if (!actionLoading) {
      setIsSubmitting(false);
    }
  }, [actionLoading]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !actionLoading && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, actionLoading, isSubmitting, onClose]);

  if (!isOpen || !targetStatus) return null;

  const isCancelling = targetStatus === "cancelado";
  const targetLabel = STATUS_LABELS[targetStatus] || targetStatus;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (actionLoading || isSubmitting) return;
    setValidationError("");

    if (isCancelling) {
      const trimmedReason = cancelReason.trim();
      if (!trimmedReason) {
        setValidationError("El motivo de cancelación es obligatorio.");
        return;
      }
      setIsSubmitting(true);
      onConfirm(
        targetStatus,
        adminNotes.trim() || undefined,
        trimmedReason
      );
    } else {
      setIsSubmitting(true);
      onConfirm(
        targetStatus,
        adminNotes.trim() || undefined
      );
    }
  };

  return (
    <div
      className={styles.overlay}
      onClick={(e) => {
        if (e.target === e.currentTarget && !actionLoading) {
          onClose();
        }
      }}
    >
      <div className={styles.modal} role="dialog" aria-modal="true">
        {/* HEADER */}
        <div className={styles.header}>
          <h2 className={styles.title}>
            {isCancelling ? (
              <>
                <XCircle size={20} color="#dc2626" /> Cancelar Pedido
              </>
            ) : (
              <>
                <CheckCircle size={20} color="#01b051" /> Cambiar Estado del Pedido
              </>
            )}
          </h2>
          <button
            className={styles.btnClose}
            onClick={onClose}
            disabled={actionLoading}
            title="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <form onSubmit={handleFormSubmit}>
          <div className={styles.body}>
            <p className={styles.promptText}>
              ¿Confirmas el cambio de estado del pedido{" "}
              <strong>#{orderShortId}</strong> a{" "}
              <span
                className={
                  isCancelling ? styles.targetBadgeCancel : styles.targetBadge
                }
              >
                &ldquo;{targetLabel}&rdquo;
              </span>
              ?
            </p>

            {/* AVISO IMPORTANTE PARA CANCELACIÓN */}
            {isCancelling && (
              <div className={styles.warningBanner}>
                <AlertTriangle size={20} className={styles.warningIcon} />
                <div className={styles.warningContent}>
                  <p className={styles.warningTitle}>
                    Atención al cancelar el pedido
                  </p>
                  <p className={styles.warningText}>
                    Al cancelar el pedido, el stock reservado se devolverá al
                    inventario de forma automática. Si el pedido cuenta con un
                    pago aprobado, el reembolso NO es automático y debe gestionarse
                    manualmente desde la consola de Mercado Pago.
                  </p>
                </div>
              </div>
            )}

            {/* MOTIVO DE CANCELACIÓN (OBLIGATORIO SI ES CANCELADO) */}
            {isCancelling && (
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="cancel_reason_input">
                  Motivo de cancelación
                  <span className={styles.requiredAsterisk}>*</span>
                </label>
                <textarea
                  id="cancel_reason_input"
                  className={`${styles.textarea} ${
                    validationError ? styles.textareaError : ""
                  }`}
                  placeholder="Explica la razón de la cancelación (se notificará al cliente)..."
                  value={cancelReason}
                  onChange={(e) => {
                    setCancelReason(e.target.value);
                    if (validationError) setValidationError("");
                  }}
                  maxLength={500}
                  disabled={actionLoading}
                  required
                />
                <div className={styles.fieldHelper}>
                  {validationError && (
                    <p className={styles.errorMessage}>{validationError}</p>
                  )}
                  <span className={styles.charCount}>
                    {cancelReason.length}/500
                  </span>
                </div>
              </div>
            )}

            {/* NOTAS DEL ADMINISTRADOR (OPCIONAL) */}
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel} htmlFor="admin_notes_input">
                Notas internas del administrador (opcional)
              </label>
              <textarea
                id="admin_notes_input"
                className={styles.textarea}
                placeholder="Observaciones de uso interno entre administradores..."
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                maxLength={500}
                disabled={actionLoading}
              />
              <div className={styles.fieldHelper}>
                <span className={styles.charCount}>
                  {adminNotes.length}/500
                </span>
              </div>
            </div>

            {/* ERROR DE ACCIÓN DE API */}
            {actionError && (
              <div className={styles.errorBox}>{actionError}</div>
            )}
          </div>

          {/* FOOTER */}
          <div className={styles.footer}>
            <button
              type="button"
              className={styles.btnCancel}
              onClick={onClose}
              disabled={actionLoading || isSubmitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`${styles.btnConfirm} ${
                isCancelling ? styles.btnConfirmDanger : ""
              }`}
              disabled={actionLoading || isSubmitting}
            >
              {actionLoading || isSubmitting ? (
                "Guardando..."
              ) : isCancelling ? (
                <>
                  <XCircle size={16} /> Confirmar Cancelación
                </>
              ) : (
                <>
                  <CheckCircle size={16} /> Confirmar Cambio
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrderStatusModal;
