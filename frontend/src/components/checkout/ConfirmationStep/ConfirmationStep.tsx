"use client";

import Link from "next/link";
import {Check,Phone,CreditCard,MapPin,Bell,Download,Store, Clock3,} from "lucide-react";
import styles from "./ConfirmationStep.module.css";
import shared from "../checkoutShared.module.css";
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
  handleDownloadReceipt,
}: Props) {
  return (
    <div className={styles.confirmScreen}>
      {/* HERO */}
      <div className={styles.confirmHero}>
        <div className={styles.confirmCheckIcon}>
          <Check size={42} />
        </div>

        <h1 className={styles.confirmTitle}>
          ¡Pedido confirmado!
        </h1>

        <p className={styles.confirmSubtitle}>
          Gracias {completedOrder?.customerName},
          tu pedido fue recibido correctamente.
        </p>

        <div className={styles.confirmOrderBadge}>
          Pedido #{completedOrder?.id}
        </div>
      </div>

      {/* TOP INFO */}
      <div className={styles.confirmTopGrid}>
        <div className={styles.confirmTopCard}>
          <Phone size={20} />

          <h3>Te contactamos</h3>

          <p>
            Un asesor confirma tu pedido
            en máximo 24h hábiles.
          </p>
        </div>

        <div className={styles.confirmTopCard}>
          <CreditCard size={20} />

          <h3>Pago confirmado</h3>

          <p>
            Recibirás comprobante
            por correo o WhatsApp.
          </p>
        </div>

        <div className={styles.confirmTopCard}>
          <MapPin size={20} />

          <h3>Listo para recoger</h3>

          <p>
            Te avisaremos cuando
            esté listo en tienda.
          </p>
        </div>
      </div>

      {/* ALERT */}
      <div className={styles.confirmNotifBanner}>
        <Bell size={18} />

        <div>
          <strong>
            Te notificamos cuando tu pedido esté listo
          </strong>

          <p>
            Recibirás una notificación automática
            cuando puedas recogerlo.
          </p>
        </div>
      </div>

      {/* DETAIL */}
      <div className={styles.confirmDetailCard}>
        <div className={styles.confirmDetailHeader}>
          <h3>DETALLE DEL PEDIDO</h3>
        </div>

        <div className={styles.confirmItems}>
          {completedOrder?.items?.map(
            (item: any) => (
              <div
                key={item.id}
                className={styles.confirmItemRow}
              >
                <div>
                  <p className={styles.confirmItemName}>
                    {item.name}
                  </p>

                  <span className={styles.confirmItemMeta}>
                    x{item.quantity}
                    {item.variant &&
                      ` • ${item.variant}`}
                  </span>
                </div>

                <strong>
                  S/{" "}
                  {(
                    item.price * item.quantity
                  ).toFixed(2)}
                </strong>
              </div>
            )
          )}
        </div>

        <div className={styles.confirmTotalRow}>
          <span>Total pagado</span>

          <strong>
            S/{" "}
            {completedOrder?.total?.toFixed(2)}
          </strong>
        </div>
      </div>

      {/* BOTTOM GRID */}
      <div className={styles.confirmBottomGrid}>
        <div className={styles.confirmInfoCard}>
          <div className={styles.confirmInfoTitle}>
            <Store size={14} />
            PUNTO DE RECOJO
          </div>

          <strong>Tienda Digital</strong>

          <p>{STORE_ADDRESS}</p>

          <span>{STORE_HOURS}</span>
        </div>

        <div className={styles.confirmInfoCard}>
          <div className={styles.confirmInfoTitle}>
            <CreditCard size={14} />
            MÉTODO DE PAGO
          </div>

          <strong>
            {completedOrder?.paymentLabel}
          </strong>

          <span>
            Procesado correctamente
          </span>
        </div>

        <div className={styles.confirmInfoCard}>
          <div className={styles.confirmInfoTitle}>
            <Phone size={14} />
            CLIENTE
          </div>

          <strong>
            {completedOrder?.customerName}
          </strong>

          <p>{completedOrder?.email}</p>

          <span>
            {completedOrder?.phone}
          </span>
        </div>

        <div className={styles.confirmInfoCard}>
          <div className={styles.confirmInfoTitle}>
            <Clock3 size={14} />
            ESTADO DEL PEDIDO
          </div>

          <strong>En preparación</strong>

          <span>
            Notificación automática
            cuando esté listo
          </span>
        </div>
      </div>

      {/* ACTIONS */}
      <div className={styles.confirmActions}>
        <button
          onClick={handleDownloadReceipt}
          className={shared.btnPrimary}
        >
          <Download size={16} />
          Descargar comprobante
        </button>

        <Link
          href="/"
          className={shared.btnSecondary}
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}