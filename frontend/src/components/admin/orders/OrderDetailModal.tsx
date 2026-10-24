"use client";

import React, { useEffect } from "react";
import {
  X,
  User,
  Package,
  CreditCard,
  FileText,
  Clock,
  CheckCircle,
  PackageCheck,
  Truck,
  XCircle,
  Download,
  AlertTriangle,
} from "lucide-react";
import type { AdminOrderDetail, AdminOrderStatus } from "@/types/AdminOrder";
import { VALID_TRANSITIONS } from "@/types/AdminOrder";
import { OrderStatusBadge, PaymentStatusBadge } from "./OrderStatusBadge";
import styles from "./order-detail-modal.module.css";

interface OrderDetailModalProps {
  isOpen: boolean;
  order: AdminOrderDetail | null;
  loading: boolean;
  actionLoading: boolean;
  actionError?: string;
  onClose: () => void;
  onOpenStatusModal: (targetStatus: AdminOrderStatus) => void;
  onDownloadReceipt: (orderId: string) => void;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  isOpen,
  order,
  loading,
  actionLoading,
  actionError,
  onClose,
  onOpenStatusModal,
  onDownloadReceipt,
}) => {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !actionLoading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, actionLoading, onClose]);

  if (!isOpen) return null;

  const validTransitions = order ? VALID_TRANSITIONS[order.status] || [] : [];
  const isFinalState =
    order?.status === "entregado" || order?.status === "cancelado";

  const customerName = order
    ? [order.customer.first_name, order.customer.last_name]
        .filter(Boolean)
        .join(" ") || "No registrado"
    : "—";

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
          <div className={styles.headerTitleWrapper}>
            <h2 className={styles.title}>
              Detalle de Pedido{" "}
              {order && <span className={styles.orderId}>#{order.short_id}</span>}
            </h2>
            {order && <OrderStatusBadge status={order.status} />}
          </div>
          <button
            className={styles.btnClose}
            onClick={onClose}
            disabled={actionLoading}
            title="Cerrar modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* BODY */}
        <div className={styles.body}>
          {loading || !order ? (
            <div style={{ textAlign: "center", padding: "2rem", color: "#6b7280" }}>
              Cargando información del pedido...
            </div>
          ) : (
            <>
              {/* DATOS DEL CLIENTE */}
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>
                  <User size={16} /> Datos del Cliente
                </h3>
                <div className={styles.infoGrid}>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Nombre completo</span>
                    <span className={styles.infoValue}>{customerName}</span>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Correo electrónico</span>
                    <span className={styles.infoValue}>
                      {order.customer.email}
                    </span>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Teléfono</span>
                    <span className={styles.infoValue}>
                      {order.customer.phone || "No especificado"}
                    </span>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>DNI</span>
                    <span className={styles.infoValue}>
                      {order.customer.dni || "No registrado"}
                    </span>
                  </div>
                </div>
              </div>

              {/* PRODUCTOS */}
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>
                  <Package size={16} /> Productos ({order.items.length})
                </h3>
                <div className={styles.itemsList}>
                  {order.items.map((item, index) => (
                    <div key={index} className={styles.itemCard}>
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.product_name}
                          className={styles.itemImage}
                        />
                      ) : (
                        <div className={styles.itemImagePlaceholder}>
                          <Package size={22} />
                        </div>
                      )}
                      <div className={styles.itemInfo}>
                        <p className={styles.itemName}>{item.product_name}</p>
                        <div className={styles.itemVariants}>
                          {item.sku && <span>SKU: {item.sku}</span>}
                          {item.size && <span>Talla: {item.size}</span>}
                          {item.color && <span>Color: {item.color}</span>}
                          <span>Cant: {item.quantity}</span>
                        </div>
                      </div>
                      <div className={styles.itemPricing}>
                        <p className={styles.itemSubtotal}>
                          S/ {Number(item.subtotal || 0).toFixed(2)}
                        </p>
                        <p className={styles.itemUnitPrice}>
                          S/ {Number(item.unit_price || 0).toFixed(2)} c/u
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* PAGO Y TOTAL */}
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>
                  <CreditCard size={16} /> Información de Pago
                </h3>
                <div className={styles.infoGrid}>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Total del pedido</span>
                    <span className={styles.infoValue} style={{ color: "#01b051" }}>
                      S/ {Number(order.total_amount || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Método de pago</span>
                    <span className={styles.infoValue}>
                      {order.payment?.payment_method || "Mercado Pago"}
                    </span>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Estado del pago</span>
                    <div>
                      <PaymentStatusBadge status={order.payment?.status} />
                    </div>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Fecha de pago</span>
                    <span className={styles.infoValue}>
                      {formatDate(order.payment?.paid_at)}
                    </span>
                  </div>
                </div>
              </div>

              {/* NOTAS */}
              {(order.notes || order.admin_notes) && (
                <div className={styles.section}>
                  <h3 className={styles.sectionTitle}>
                    <FileText size={16} /> Notas y Observaciones
                  </h3>
                  {order.notes && (
                    <div className={styles.noteBox}>
                      <p className={styles.noteTitle}>Nota del cliente:</p>
                      <p className={styles.noteContent}>{order.notes}</p>
                    </div>
                  )}
                  {order.admin_notes && (
                    <div className={styles.adminNoteBox}>
                      <p className={styles.adminNoteTitle}>Notas del administrador:</p>
                      <p className={styles.adminNoteContent}>{order.admin_notes}</p>
                    </div>
                  )}
                </div>
              )}

              {/* TIMELINE */}
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>
                  <Clock size={16} /> Línea de Tiempo del Pedido
                </h3>
                <div className={styles.timeline}>
                  {/* Creado */}
                  <div className={styles.timelineEvent}>
                    <span className={styles.timelineDot} />
                    <p className={styles.timelineEventTitle}>Pedido Creado</p>
                    <p className={styles.timelineEventDate}>
                      {formatDate(order.created_at)}
                    </p>
                  </div>

                  {/* Confirmado */}
                  {order.confirmed_at && (
                    <div className={styles.timelineEvent}>
                      <span className={styles.timelineDot} />
                      <p className={styles.timelineEventTitle}>Pedido Confirmado</p>
                      <p className={styles.timelineEventDate}>
                        {formatDate(order.confirmed_at)}
                      </p>
                    </div>
                  )}

                  {/* Listo */}
                  {order.ready_at && (
                    <div className={styles.timelineEvent}>
                      <span className={styles.timelineDot} />
                      <p className={styles.timelineEventTitle}>
                        Listo para Entrega
                      </p>
                      <p className={styles.timelineEventDate}>
                        {formatDate(order.ready_at)}
                      </p>
                    </div>
                  )}

                  {/* Entregado */}
                  {order.delivered_at && (
                    <div className={styles.timelineEvent}>
                      <span className={styles.timelineDot} />
                      <p className={styles.timelineEventTitle}>Pedido Entregado</p>
                      <p className={styles.timelineEventDate}>
                        {formatDate(order.delivered_at)}
                      </p>
                    </div>
                  )}

                  {/* Cancelado */}
                  {order.cancelled_at && (
                    <div className={styles.timelineEvent}>
                      <span className={styles.timelineDotRed} />
                      <p className={styles.timelineEventTitle} style={{ color: "#dc2626" }}>
                        Pedido Cancelado
                      </p>
                      <p className={styles.timelineEventDate}>
                        {formatDate(order.cancelled_at)}
                      </p>
                      {order.cancel_reason && (
                        <div className={styles.cancelReasonText}>
                          <strong>Motivo de cancelación:</strong>{" "}
                          {order.cancel_reason}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* FOOTER & ACCIONES */}
        <div className={styles.footer}>
          {actionError && (
            <div className={styles.errorAlert} role="alert">
              <AlertTriangle size={15} />
              <span>{actionError}</span>
            </div>
          )}
          <div>
            {order && (
              <button
                className={styles.btnReceipt}
                onClick={() => onDownloadReceipt(order.id)}
                disabled={actionLoading}
                title="Descargar comprobante en PDF"
              >
                <Download size={15} />
                <span>Descargar Comprobante</span>
              </button>
            )}
          </div>

          <div className={styles.actionGroup}>
            {order && !loading && (
              <>
                {validTransitions.includes("confirmado") && (
                  <button
                    className={styles.btnPrimary}
                    onClick={() => onOpenStatusModal("confirmado")}
                    disabled={actionLoading}
                  >
                    <CheckCircle size={15} />
                    <span>Confirmar Pedido</span>
                  </button>
                )}

                {validTransitions.includes("listo") && (
                  <button
                    className={styles.btnPrimary}
                    onClick={() => onOpenStatusModal("listo")}
                    disabled={actionLoading}
                  >
                    <PackageCheck size={15} />
                    <span>Marcar como Listo</span>
                  </button>
                )}

                {validTransitions.includes("entregado") && (
                  <button
                    className={styles.btnPrimary}
                    onClick={() => onOpenStatusModal("entregado")}
                    disabled={actionLoading}
                  >
                    <Truck size={15} />
                    <span>Marcar como Entregado</span>
                  </button>
                )}

                {validTransitions.includes("cancelado") && (
                  <button
                    className={styles.btnCancel}
                    onClick={() => onOpenStatusModal("cancelado")}
                    disabled={actionLoading}
                  >
                    <XCircle size={15} />
                    <span>Cancelar Pedido</span>
                  </button>
                )}

                {isFinalState && (
                  <span className={styles.finalNotice}>
                    Pedido en estado final ({order.status})
                  </span>
                )}
              </>
            )}

            <button
              className={styles.btnSecondary}
              onClick={onClose}
              disabled={actionLoading}
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailModal;
