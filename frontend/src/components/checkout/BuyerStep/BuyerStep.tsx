"use client";

import {
  Package,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";

import styles from "./BuyerStep.module.css";
import shared from "../checkoutShared.module.css";
import type { UserProfile } from "@/types/Profile";

interface Props {
  buyerEmail: string;
  phone: string;
  setPhone: (value: string) => void;
  dni: string;
  setDni: (value: string) => void;
  dniError: string;
  notes: string;
  setNotes: (value: string) => void;
  onContinue: () => void;
  setStep: (step: 1 | 2 | 3 | 4) => void;
  profile?: UserProfile | null;
}

export default function BuyerStep({
  buyerEmail,
  phone,
  setPhone,
  dni,
  setDni,
  dniError,
  notes,
  setNotes,
  onContinue,
  setStep,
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
        <div className={styles.formGroup}>
          <label className={styles.label}>Correo electrónico</label>
          <input
            type="email"
            className={styles.inputReadOnly}
            value={buyerEmail}
            readOnly
          />
        </div>

        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Nombres</label>
            <input
              type="text"
              className={styles.inputReadOnly}
              value={profile?.first_name || ""}
              readOnly
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Apellidos</label>
            <input
              type="text"
              className={styles.inputReadOnly}
              value={profile?.last_name || ""}
              readOnly
            />
          </div>
        </div>

        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label className={styles.label}>DNI *</label>
            <input
              type="text"
              className={styles.input}
              placeholder="8 dígitos"
              value={dni}
              onChange={(e) => setDni(e.target.value.replace(/\D/g, "").slice(0, 8))}
              maxLength={8}
              inputMode="numeric"
            />
            {dniError && (
              <p style={{ color: "#c0392b", fontSize: "0.85rem", marginTop: "0.35rem" }}>
                {dniError}
              </p>
            )}
          </div>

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
        </div>

        <div className={styles.formGroup}>
          <label className={styles.label}>Observaciones</label>
          <textarea
            className={styles.textarea}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
          />
        </div>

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
            onClick={onContinue}
          >
            Continuar al pago
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}