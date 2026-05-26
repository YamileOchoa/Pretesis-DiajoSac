"use client";

import {
  Package,
  MapPin,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";

import styles from "./BuyerStep.module.css";
import shared from "../checkoutShared.module.css";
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
  profile?: any;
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
  profile,
}: Props) {
  return (
    <div className={shared.card}>
      <h2 className={shared.cardTitle}>
        <span className={shared.cardTitleIcon}>
          <Package size={16} />
        </span>
        Datos del comprador
      </h2>

      <div className={styles.formGrid}>
        {/* EMAIL (solo lectura) */}
        <div className={styles.formGroup}>
          <label className={styles.label}>Correo electrónico</label>

          <input
            type="email"
            className={styles.inputReadOnly}
            value={buyerEmail}
            readOnly
          />
        </div>

        {/* PHONE + DOC */}
        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Teléfono</label>

            <input
              type="tel"
              className={styles.input}
              placeholder="ej. 987 654 321"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={15}
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>DNI / RUC</label>

            <input
              type="text"
              className={styles.input}
              placeholder="ej. 12345678"
              value={docId}
              onChange={(e) => setDocId(e.target.value)}
              maxLength={20}
            />
          </div>
        </div>

        {/* NOTES */}
        <div className={styles.formGroup}>
          <label className={styles.label}>Observaciones</label>

          <textarea
            className={styles.textarea}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
          />
        </div>

        {/* BUTTONS */}
        <div className={shared.btnRow}>
          <button
            className={shared.btnSecondary}
            onClick={() => setStep(1)}
          >
            <ArrowLeft size={17} />
            Volver
          </button>

          <button
            className={shared.btnPrimary}
            onClick={() => setStep(3)}
          >
            Continuar al pago
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}