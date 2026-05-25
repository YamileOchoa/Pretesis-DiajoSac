"use client";

import {
  Package,
  MapPin,
  Bell,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";

import styles from "@/app/(public)/carrito/checkout.module.css";

interface Props {
  buyerEmail: string;
  phone: string;
  setPhone: (value: string) => void;
  docId: string;
  setDocId: (value: string) => void;
  notes: string;
  setNotes: (value: string) => void;
  setStep: (step: 1 | 3) => void;
  STORE_ADDRESS: string;
  STORE_HOURS: string;
}

export default function BuyerStep({
  buyerEmail,
  phone,
  setPhone,
  docId,
  setDocId,
  notes,
  setNotes,
  setStep,
  STORE_ADDRESS,
  STORE_HOURS,
}: Props) {
  return (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>
        <span className={styles.cardTitleIcon}>
          <Package size={16} />
        </span>

        Datos del comprador
      </h2>

      <div className={styles.formGrid}>
        {/* Email */}
        <div className={styles.formGroup}>
          <label className={styles.label}>
            Correo electrónico
          </label>

          <input
            type="email"
            className={styles.inputReadOnly}
            value={buyerEmail}
            readOnly
            title="Tu correo de usuario registrado"
          />

          <p className={styles.fieldHint}>
            El comprobante y número de orden se
            enviarán a este correo.
          </p>
        </div>

        {/* Phone + DNI */}
        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Teléfono

              <span className={styles.labelOptional}>
                (opcional)
              </span>
            </label>

            <input
              type="tel"
              className={styles.input}
              placeholder="ej. 987 654 321"
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value)
              }
              maxLength={15}
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>
              DNI / RUC

              <span className={styles.labelOptional}>
                (opcional)
              </span>
            </label>

            <input
              type="text"
              className={styles.input}
              placeholder="ej. 12345678"
              value={docId}
              onChange={(e) =>
                setDocId(e.target.value)
              }
              maxLength={20}
            />
          </div>
        </div>

        {/* Notes */}
        <div className={styles.formGroup}>
          <label className={styles.label}>
            Observaciones del pedido

            <span className={styles.labelOptional}>
              (opcional)
            </span>
          </label>

          <textarea
            className={styles.textarea}
            placeholder={`ej. "Puedo recogerlo el martes en la tarde"`}
            value={notes}
            onChange={(e) =>
              setNotes(e.target.value)
            }
            rows={4}
          />
        </div>
        {/* Pickup info */}
        <div
          className={styles.pickupBanner}
          style={{ marginBottom: "1.5rem" }}
        >
          <MapPin
            size={20}
            className={styles.pickupBannerIcon}
          />

          <div className={styles.pickupBannerContent}>
            <span className={styles.pickupBannerTitle}>
              Recojo en tienda — Envío gratis
            </span>

            <span className={styles.pickupBannerText}>
              {STORE_ADDRESS}
              <br />

              <strong>{STORE_HOURS}</strong>
            </span>
          </div>
        </div>

        {/* Buttons */}
        <div className={styles.btnRow}>
          <button
            className={styles.btnSecondary}
            onClick={() => setStep(1)}
          >
            <ArrowLeft size={17} />

            <span>Volver</span>
          </button>

          <button
            className={styles.btnPrimary}
            onClick={() => setStep(3)}
          >
            <span>Continuar al pago</span>

            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}