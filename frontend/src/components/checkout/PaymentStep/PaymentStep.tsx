"use client";
import { useState } from "react";
import {
  CreditCard,
  Smartphone,
  CheckCircle2,
  ArrowLeft,
  Lock,
} from "lucide-react";
import styles from "./PaymentStep.module.css";
import shared from "../checkoutShared.module.css";

type PaymentMethod = "card" | "yape";

export interface CardFormData {
  cardNumber:      string;
  expirationMonth: number;
  expirationYear:  number;
  securityCode:    string;
  cardholderName:  string;
  cardholderDni:   string;
}

interface Props {
  paymentMethod:       PaymentMethod;
  setPaymentMethod:    (m: PaymentMethod) => void;
  isProcessingPayment: boolean;
  paymentError:        string | null;
  buyerDni:            string;
  onCardSubmit:        (data: CardFormData) => void;
  // yape
  yapePhone:           string;
  setYapePhone:        (v: string) => void;
  yapeCode:            string;
  setYapeCode:         (v: string) => void;
  yapePhoneError:      string;
  handleYapeSubmit:    () => void;
  setStep:             (s: 2 | 3) => void;
  cartTotal:           number;
}

const formatCardNumber = (value: string) =>
  value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();

const formatExpiry = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length >= 3) return digits.slice(0, 2) + "/" + digits.slice(2);
  return digits;
};

export default function PaymentStep({
  paymentMethod,
  setPaymentMethod,
  isProcessingPayment,
  paymentError,
  buyerDni,
  onCardSubmit,
  yapePhone,
  setYapePhone,
  yapeCode,
  setYapeCode,
  yapePhoneError,
  handleYapeSubmit,
  setStep,
  cartTotal,
}: Props) {
  const [cardNumber,      setCardNumber]      = useState("");
  const [expiry,          setExpiry]          = useState("");
  const [cvv,             setCvv]             = useState("");
  const [cardholderName,  setCardholderName]  = useState("");
  const [cardholderDni,   setCardholderDni]   = useState(buyerDni || "");
  const [cardErrors,      setCardErrors]      = useState<Record<string, string>>({});

  const validateCard = () => {
    const errors: Record<string, string> = {};
    const digits = cardNumber.replace(/\s/g, "");
    if (digits.length < 15) errors.cardNumber = "Número de tarjeta inválido.";
    if (!expiry.match(/^\d{2}\/\d{2}$/)) errors.expiry = "Formato inválido (MM/AA).";
    if (cvv.length < 3) errors.cvv = "CVV inválido.";
    if (!cardholderName.trim()) errors.cardholderName = "Ingresa el nombre del titular.";
    if (!/^\d{8}$/.test(cardholderDni.trim())) errors.cardholderDni = "DNI inválido (8 dígitos).";
    return errors;
  };

  const handleCardSubmit = () => {
    const errors = validateCard();
    if (Object.keys(errors).length > 0) {
      setCardErrors(errors);
      return;
    }
    setCardErrors({});
    const [mm, yy] = expiry.split("/");
    onCardSubmit({
      cardNumber:      cardNumber.replace(/\s/g, ""),
      expirationMonth: parseInt(mm, 10),
      expirationYear:  2000 + parseInt(yy, 10),
      securityCode:    cvv,
      cardholderName:  cardholderName.trim(),
      cardholderDni:   cardholderDni.trim(),
    });
  };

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
          className={`${styles.paymentTab} ${paymentMethod === "card" ? styles.activeTab : ""}`}
          onClick={() => setPaymentMethod("card")}
        >
          <CreditCard size={18} /> Tarjeta
        </button>
        <button
          className={`${styles.paymentTab} ${paymentMethod === "yape" ? styles.activeTab : ""}`}
          onClick={() => setPaymentMethod("yape")}
        >
          <Smartphone size={18} /> Yape
        </button>
      </div>

      {/* ERROR */}
      {paymentError && (
        <div className={styles.errorBanner}>
          <strong>Error:</strong> {paymentError}
        </div>
      )}

      {/* ── TARJETA ── */}
      {paymentMethod === "card" && (
        <div className={styles.cardForm}>

          {/* Número de tarjeta */}
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Número de tarjeta</label>
            <div className={styles.cardInputWrapper}>
              <input
                className={`${styles.fieldInput} ${cardErrors.cardNumber ? styles.inputError : ""}`}
                placeholder="0000 0000 0000 0000"
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                maxLength={19}
                inputMode="numeric"
              />
              <CreditCard size={18} className={styles.cardIcon} />
            </div>
            {cardErrors.cardNumber && <p className={styles.fieldError}>{cardErrors.cardNumber}</p>}
          </div>

          {/* Vencimiento + CVV */}
          <div className={styles.fieldRow}>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>Vencimiento</label>
              <input
                className={`${styles.fieldInput} ${cardErrors.expiry ? styles.inputError : ""}`}
                placeholder="MM/AA"
                value={expiry}
                onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                maxLength={5}
                inputMode="numeric"
              />
              {cardErrors.expiry && <p className={styles.fieldError}>{cardErrors.expiry}</p>}
            </div>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>CVV</label>
              <input
                className={`${styles.fieldInput} ${cardErrors.cvv ? styles.inputError : ""}`}
                placeholder="123"
                value={cvv}
                onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                maxLength={4}
                inputMode="numeric"
                type="password"
              />
              {cardErrors.cvv && <p className={styles.fieldError}>{cardErrors.cvv}</p>}
            </div>
          </div>

          {/* Nombre titular */}
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>Nombre del titular</label>
            <input
              className={`${styles.fieldInput} ${cardErrors.cardholderName ? styles.inputError : ""}`}
              placeholder="Como aparece en la tarjeta"
              value={cardholderName}
              onChange={(e) => setCardholderName(e.target.value.toUpperCase())}
            />
            {cardErrors.cardholderName && <p className={styles.fieldError}>{cardErrors.cardholderName}</p>}
          </div>

          {/* DNI titular */}
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>DNI del titular</label>
            <input
              className={`${styles.fieldInput} ${cardErrors.cardholderDni ? styles.inputError : ""}`}
              placeholder="12345678"
              value={cardholderDni}
              onChange={(e) => setCardholderDni(e.target.value.replace(/\D/g, "").slice(0, 8))}
              maxLength={8}
              inputMode="numeric"
            />
            {cardErrors.cardholderDni && <p className={styles.fieldError}>{cardErrors.cardholderDni}</p>}
          </div>

          {/* Total */}
          <div className={styles.totalRow}>
            <span>Total a pagar:</span>
            <strong>S/ {cartTotal.toFixed(2)}</strong>
          </div>

          {/* Botón pagar */}
          <button
            className={shared.btnPrimary}
            onClick={handleCardSubmit}
            disabled={isProcessingPayment}
          >
            <Lock size={16} />
            {isProcessingPayment ? "Procesando..." : "Pagar con tarjeta"}
          </button>

          <p className={styles.secureNote}>
            <Lock size={12} /> Pago seguro procesado por Mercado Pago
          </p>
        </div>
      )}

      {/* YAPE */}
      {paymentMethod === "yape" && (
        <div className={styles.yapeSection}>
          <p>Total a pagar: <b>S/ {cartTotal.toFixed(2)}</b></p>
          <input
            placeholder="Tu número Yape (9 dígitos)"
            value={yapePhone}
            onChange={(e) => setYapePhone(e.target.value)}
          />
          {yapePhoneError && <p style={{ color: "red" }}>{yapePhoneError}</p>}
          <input
            placeholder="Código de operación"
            value={yapeCode}
            onChange={(e) => setYapeCode(e.target.value)}
          />
          <button
            onClick={handleYapeSubmit}
            disabled={isProcessingPayment}
            className={shared.btnPrimary}
          >
            <CheckCircle2 size={16} />
            {isProcessingPayment ? "Procesando..." : "Confirmar Yape"}
          </button>
        </div>
      )}

      <div className={shared.btnRow}>
        <button className={shared.btnSecondary} onClick={() => setStep(2)}>
          <ArrowLeft size={16} /> Volver
        </button>
      </div>
    </div>
  );
}