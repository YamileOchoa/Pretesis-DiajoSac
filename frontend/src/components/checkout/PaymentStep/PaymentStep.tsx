"use client";

import {
  CreditCard,
  Smartphone,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";

import styles from "./PaymentStep.module.css";
import shared from "../checkoutShared.module.css";

type PaymentMethod = "card" | "yape";

interface Props {
  paymentMethod: PaymentMethod;
  setPaymentMethod: (m: PaymentMethod) => void;

  // card
  isProcessingPayment: boolean;
  isMpScriptLoaded: boolean;
  paymentError: string | null;

  // yape
  yapePhone: string;
  setYapePhone: (v: string) => void;
  yapeCode: string;
  setYapeCode: (v: string) => void;
  yapePhoneError: string;
  handleYapeSubmit: () => void;

  // mp container ref
  mpContainerId: string;

  setStep: (s: 2 | 3) => void;
  cartTotal: number;
}

export default function PaymentStep({
  paymentMethod,
  setPaymentMethod,
  isProcessingPayment,
  isMpScriptLoaded,
  paymentError,
  yapePhone,
  setYapePhone,
  yapeCode,
  setYapeCode,
  yapePhoneError,
  handleYapeSubmit,
  mpContainerId,
  setStep,
  cartTotal,
}: Props) {
  return (
    <div className={shared.card}>
      <h2 className={shared.cardTitle}>
        <span className={shared.cardTitleIcon}>
          <CreditCard size={16} />
        </span>
        Método de pago
      </h2>

      {/* Tabs */}
      <div className={styles.paymentMethodTabs}>
        <button
          className={`${styles.paymentTab} ${
            paymentMethod === "card" ? styles.activeTab : ""
          }`}
          onClick={() => setPaymentMethod("card")}
        >
          <CreditCard size={18} />
          Tarjeta
        </button>

        <button
          className={`${styles.paymentTab} ${
            paymentMethod === "yape" ? styles.activeTab : ""
          }`}
          onClick={() => setPaymentMethod("yape")}
        >
          <Smartphone size={18} />
          Yape
        </button>
      </div>

      {/* ERROR */}
      {paymentError && (
        <div className={styles.errorBanner}>
          <strong>Error:</strong> {paymentError}
        </div>
      )}

      {/* CARD */}
      {paymentMethod === "card" && (
        <div className={styles.mpWrapper}>
          <div id={mpContainerId} />
          {isProcessingPayment && (
            <p style={{ marginTop: 10 }}>Procesando pago...</p>
          )}
        </div>
      )}

      {/* YAPE */}
      {paymentMethod === "yape" && (
        <div className={styles.yapeSection}>
          <p>
            Total a pagar: <b>S/ {cartTotal.toFixed(2)}</b>
          </p>

          <input
            placeholder="Tu número Yape"
            value={yapePhone}
            onChange={(e) =>
              setYapePhone(e.target.value)
            }
          />

          {yapePhoneError && (
            <p style={{ color: "red" }}>{yapePhoneError}</p>
          )}

          <input
            placeholder="Código de operación"
            value={yapeCode}
            onChange={(e) =>
              setYapeCode(e.target.value)
            }
          />

          <button
            onClick={handleYapeSubmit}
            disabled={isProcessingPayment}
            className={shared.btnPrimary}
          >
            <CheckCircle2 size={16} />
            Confirmar Yape
          </button>
        </div>
      )}

      <div className={shared.btnRow}>
        <button
          className={shared.btnSecondary}
          onClick={() => setStep(2)}
        >
          <ArrowLeft size={16} />
          Volver
        </button>
      </div>
    </div>
  );
}