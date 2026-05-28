"use client";

import Link from "next/link";
import {
  Check, Phone, CreditCard, MapPin,
  Bell, Store, Clock3, Package, Download,
} from "lucide-react";
import styles from "./ConfirmationStep.module.css";
import shared from "../checkoutShared.module.css";
import { generateReceipt } from "@/libs/utils/generateReceipt";

interface Props {
  completedOrder: any;
  STORE_ADDRESS: string;
  STORE_HOURS: string;
  handleDownloadReceipt: () => void;
}

export default function ConfirmationStep({
  completedOrder,
  STORE_ADDRESS,
  STORE_HOURS,
}: Props) {

  const handleDownload = () => {
    if (!completedOrder) return;

    // Mapear cartItems al formato del recibo
    const items = (completedOrder.items ?? []).map((item: any) => ({
      name: item.product?.name ?? item.name ?? "Producto",
      quantity: item.quantity ?? 1,
      price: Number(item.variant?.price ?? item.product?.price ?? item.price ?? 0),
      variant: item.variant?.size || item.variant?.color
        ? `${item.variant?.size ?? ""} ${item.variant?.color ?? ""}`.trim()
        : null,
    }));

    generateReceipt({
      orderId: completedOrder.id ?? "000000",
      date: new Date(),
      customerName: completedOrder.customerName ?? "—",
      email: completedOrder.email ?? "",
      phone: completedOrder.phone ?? "",
      paymentLabel: completedOrder.paymentLabel ?? "Tarjeta",
      items,
      total: Number(completedOrder.total ?? 0),
      storeAddress: STORE_ADDRESS,
      storeHours: STORE_HOURS,
    });
  };

  return (
    <div className={styles.confirmScreen}>

      {/* ── HERO ── */}
      <div className={styles.confirmHero}>
        <div className={styles.confirmCheckIcon}>
          <Check size={42} />
        </div>
        <h1 className={styles.confirmTitle}>¡Pedido confirmado!</h1>
        <p className={styles.confirmSubtitle}>
          {completedOrder?.customerName
            ? `Gracias ${completedOrder.customerName}, tu pedido fue recibido correctamente.`
            : "Tu pedido fue recibido correctamente."}
        </p>
        <div className={styles.confirmOrderBadge}>
          Pedido #{completedOrder?.id?.toString().slice(0, 8).toUpperCase()}
        </div>
      </div>

      {/* ── TOP INFO ── */}
      <div className={styles.confirmTopGrid}>
        <div className={styles.confirmTopCard}>
          <Phone size={20} />
          <h3>Te contactamos</h3>
          <p>Un asesor confirma tu pedido en máximo 24h hábiles.</p>
        </div>
        <div className={styles.confirmTopCard}>
          <CreditCard size={20} />
          <h3>Pago confirmado</h3>
          <p>Tu pago fue procesado correctamente por Mercado Pago.</p>
        </div>
        <div className={styles.confirmTopCard}>
          <MapPin size={20} />
          <h3>Listo para recoger</h3>
          <p>Te avisaremos cuando esté listo en tienda.</p>
        </div>
      </div>

      {/* ── NOTIF BANNER ── */}
      <div className={styles.confirmNotifBanner}>
        <Bell size={18} />
        <div>
          <strong>Te notificamos cuando tu pedido esté listo</strong>
          <p>
            Recibirás una notificación en tu cuenta cuando puedas venir a recogerlo.
          </p>
        </div>
      </div>

      {/* ── DETALLE DEL PEDIDO ── */}
      <div className={styles.confirmDetailCard}>
        <div className={styles.confirmDetailHeader}>
          <Package size={14} />
          <h3>DETALLE DEL PEDIDO</h3>
        </div>

        <div className={styles.confirmItems}>
          {completedOrder?.items?.map((item: any, index: number) => {
            const name = item.product?.name ?? item.name ?? "Producto";
            const price = Number(item.variant?.price ?? item.product?.price ?? item.price ?? 0);
            const quantity = item.quantity ?? 1;
            const variant = item.variant?.size || item.variant?.color
              ? `${item.variant?.size ?? ""} ${item.variant?.color ?? ""}`.trim()
              : null;

            return (
              <div key={item.id ?? index} className={styles.confirmItemRow}>
                <div>
                  <p className={styles.confirmItemName}>{name}</p>
                  <span className={styles.confirmItemMeta}>
                    x{quantity}{variant && ` • ${variant}`}
                  </span>
                </div>
                <strong>S/ {(price * quantity).toFixed(2)}</strong>
              </div>
            );
          })}
        </div>

        <div className={styles.confirmTotalRow}>
          <span>Total pagado</span>
          <strong>S/ {completedOrder?.total?.toFixed(2)}</strong>
        </div>
      </div>

      {/* ── BOTTOM GRID ── */}
      <div className={styles.confirmBottomGrid}>
        <div className={styles.confirmInfoCard}>
          <div className={styles.confirmInfoTitle}>
            <Store size={14} /> PUNTO DE RECOJO
          </div>
          <strong>Tienda Diajo SAC</strong>
          <p>{STORE_ADDRESS}</p>
          <span>{STORE_HOURS}</span>
        </div>

        <div className={styles.confirmInfoCard}>
          <div className={styles.confirmInfoTitle}>
            <CreditCard size={14} /> MÉTODO DE PAGO
          </div>
          <strong>{completedOrder?.paymentLabel ?? "Tarjeta"}</strong>
          <span>Procesado correctamente</span>
        </div>

        <div className={styles.confirmInfoCard}>
          <div className={styles.confirmInfoTitle}>
            <Phone size={14} /> CLIENTE
          </div>
          <strong>{completedOrder?.customerName ?? "—"}</strong>
          {completedOrder?.email && <p>{completedOrder.email}</p>}
          {completedOrder?.phone && <span>{completedOrder.phone}</span>}
        </div>

        <div className={styles.confirmInfoCard}>
          <div className={styles.confirmInfoTitle}>
            <Clock3 size={14} /> ESTADO DEL PEDIDO
          </div>
          <strong>En preparación</strong>
          <span>Notificación automática cuando esté listo</span>
        </div>
      </div>

      {/* ── ACTIONS ── */}
      <div className={styles.confirmActions}>
        <button onClick={handleDownload} className={shared.btnPrimary}>
          <Download size={16} />
          Descargar comprobante (PDF)
        </button>
        <Link href="/mis-pedidos" className={shared.btnSecondary}>
          Ver mis pedidos
        </Link>
      </div>

    </div>
  );
}