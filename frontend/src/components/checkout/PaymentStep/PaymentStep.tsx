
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
  cardNumber: string;
  expirationMonth: number;
  expirationYear: number;
  securityCode: string;
  cardholderName: string;
  cardholderDni: string;
}

interface Props {
  paymentMethod: PaymentMethod;
  setPaymentMethod: (m: PaymentMethod) => void;
  isProcessingPayment: boolean;
  paymentError: string | null;
  buyerDni: string;
  onCardSubmit: (data: CardFormData) => void;
  // yape
  yapePhone: string;
  setYapePhone: (v: string) => void;
  yapeCode: string;
  setYapeCode: (v: string) => void;
  yapePhoneError: string;
  handleYapeSubmit: () => void;
  setStep: (s: 2 | 3) => void;
  cartTotal: number;
}

const formatCardNumber = (value: string) =>
  value
    .replace(/\D/g, "")
    .slice(0, 19)
    .replace(/(.{4})/g, "$1 ")
    .trim();

const formatExpiry = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 4);

  if (digits.length >= 3) {
    return digits.slice(0, 2) + "/" + digits.slice(2);
  }

  return digits;
};

const isValidLuhn = (cardNumber: string) => {
  const digits = cardNumber.replace(/\D/g, "");

  if (digits.length < 13 || digits.length > 19) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);

    if (shouldDouble) {
      digit *= 2;

      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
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
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [cardholderName, setCardholderName] = useState("");
  const [cardholderDni, setCardholderDni] = useState(buyerDni || "");
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});

  const validateCard = () => {
    const errors: Record<string, string> = {};

    const digits = cardNumber.replace(/\D/g, "");
    const [mm, yy] = expiry.split("/");

    const month = Number(mm);
    const year = Number(yy);

    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    const isAmex = /^3[47]/.test(digits);
    const expectedCvvLength = isAmex ? 4 : 3;

    if (!digits) {
      errors.cardNumber = "Falta el número de tarjeta.";
    } else if (!isValidLuhn(digits)) {
      errors.cardNumber = "El número de tarjeta no es válido.";
    }

    if (!expiry.trim()) {
      errors.expiry = "Falta la fecha de vencimiento.";
    } else if (
      !/^\d{2}\/\d{2}$/.test(expiry) ||
      month < 1 ||
      month > 12 ||
      year < 0 ||
      2000 + year < currentYear ||
      (2000 + year === currentYear && month < currentMonth)
    ) {
      errors.expiry = "La fecha de vencimiento no es válida.";
    }

    if (!cvv.trim()) {
      errors.cvv = "Falta el código de seguridad.";
    } else if (!new RegExp(`^\\d{${expectedCvvLength}}$`).test(cvv)) {
      errors.cvv = "El código de seguridad no es válido.";
    }

    if (!cardholderName.trim()) {
      errors.cardholderName = "Falta el nombre del titular.";
    }

    if (!cardholderDni.trim()) {
      errors.cardholderDni = "Falta el documento del titular.";
    } else if (!/^\d{8}$/.test(cardholderDni.trim())) {
      errors.cardholderDni = "Revisa los datos ingresados.";
    }

    return errors;
  };

  const handleCardSubmit = () => {
    if (isProcessingPayment) return;

    const errors = validateCard();

    if (Object.keys(errors).length > 0) {
      setCardErrors(errors);
      setCvv("");
      return;
    }

    setCardErrors({});

    const [mm, yy] = expiry.split("/");

    onCardSubmit({
      cardNumber: cardNumber.replace(/\D/g, ""),
      expirationMonth: parseInt(mm, 10),
      expirationYear: 2000 + parseInt(yy, 10),
      securityCode: cvv,
      cardholderName: cardholderName.trim(),
      cardholderDni: cardholderDni.trim(),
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
          className={`${styles.paymentTab} ${paymentMethod === "card" ? styles.activeTab : ""
            }`}
          onClick={() => setPaymentMethod("card")}
          type="button"
        >
          <CreditCard size={18} /> Tarjeta
        </button>

        <button
          className={`${styles.paymentTab} ${paymentMethod === "yape" ? styles.activeTab : ""
            }`}
          onClick={() => setPaymentMethod("yape")}
          type="button"
        >
          <Smartphone size={18} /> Yape
        </button>
      </div>

      {/* ERROR */}
      {paymentError && (
        <div className={styles.errorBanner} role="alert">
          No pudimos procesar el pago. Revisa tus datos e inténtalo de nuevo.
        </div>
      )}

      {/* TARJETA */}
      {paymentMethod === "card" && (
        <div className={styles.cardForm}>

          {/* Número de tarjeta */}
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>
              Número de tarjeta
            </label>

            <div className={styles.cardInputWrapper}>
              <input
                className={`${styles.fieldInput} ${cardErrors.cardNumber ? styles.inputError : ""
                  }`}
                placeholder="0000 0000 0000 0000"
                value={cardNumber}
                onChange={(e) => {
                  setCardNumber(formatCardNumber(e.target.value));
                  setCardErrors((prev) => ({
                    ...prev,
                    cardNumber: "",
                  }));
                }}
                maxLength={23}
                inputMode="numeric"
                type="text"
                autoComplete="cc-number"
              />

              <CreditCard size={18} className={styles.cardIcon} />
            </div>

            {cardErrors.cardNumber && (
              <p className={styles.fieldError}>
                {cardErrors.cardNumber}
              </p>
            )}
          </div>

          {/* Vencimiento + CVV */}
          <div className={styles.fieldRow}>
            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>
                Vencimiento
              </label>

              <input
                className={`${styles.fieldInput} ${cardErrors.expiry ? styles.inputError : ""
                  }`}
                placeholder="MM/AA"
                value={expiry}
                onChange={(e) => {
                  setExpiry(formatExpiry(e.target.value));
                  setCardErrors((prev) => ({
                    ...prev,
                    expiry: "",
                  }));
                }}
                maxLength={5}
                inputMode="numeric"
                type="text"
                autoComplete="cc-exp"
              />

              {cardErrors.expiry && (
                <p className={styles.fieldError}>
                  {cardErrors.expiry}
                </p>
              )}
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.fieldLabel}>
                CVV
              </label>

              <input
                className={`${styles.fieldInput} ${cardErrors.cvv ? styles.inputError : ""
                  }`}
                placeholder="123"
                value={cvv}
                onChange={(e) => {
                  setCvv(
                    e.target.value.replace(/\D/g, "").slice(0, 4)
                  );
                  setCardErrors((prev) => ({
                    ...prev,
                    cvv: "",
                  }));
                }}
                maxLength={4}
                inputMode="numeric"
                type="password"
                autoComplete="cc-csc"
              />

              {cardErrors.cvv && (
                <p className={styles.fieldError}>
                  {cardErrors.cvv}
                </p>
              )}
            </div>
          </div>

          {/* Nombre titular */}
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>
              Nombre del titular
            </label>

            <input
              className={`${styles.fieldInput} ${cardErrors.cardholderName ? styles.inputError : ""
                }`}
              placeholder="Como aparece en la tarjeta"
              value={cardholderName}
              onChange={(e) => {
                setCardholderName(e.target.value.toUpperCase());
                setCardErrors((prev) => ({
                  ...prev,
                  cardholderName: "",
                }));
              }}
              type="text"
              autoComplete="cc-name"
            />

            {cardErrors.cardholderName && (
              <p className={styles.fieldError}>
                {cardErrors.cardholderName}
              </p>
            )}
          </div>

          {/* DNI titular */}
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel}>
              DNI del titular
            </label>

            <input
              className={`${styles.fieldInput} ${cardErrors.cardholderDni ? styles.inputError : ""
                }`}
              placeholder="12345678"
              value={cardholderDni}
              onChange={(e) => {
                setCardholderDni(
                  e.target.value.replace(/\D/g, "").slice(0, 8)
                );
                setCardErrors((prev) => ({
                  ...prev,
                  cardholderDni: "",
                }));
              }}
              maxLength={8}
              inputMode="numeric"
              type="text"
            />

            {cardErrors.cardholderDni && (
              <p className={styles.fieldError}>
                {cardErrors.cardholderDni}
              </p>
            )}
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
            type="button"
          >
            <Lock size={16} />
            {isProcessingPayment
              ? "Procesando..."
              : "Pagar con tarjeta"}
          </button>

          <p className={styles.secureNote}>
            <Lock size={12} /> Pago seguro procesado por Mercado Pago
          </p>
        </div>
      )}

      {/* YAPE */}
      {paymentMethod === "yape" && (
        <div className={styles.yapeSection}>
          <p>
            Total a pagar: <b>S/ {cartTotal.toFixed(2)}</b>
          </p>

          <input
            placeholder="Tu número Yape (9 dígitos)"
            value={yapePhone}
            onChange={(e) => setYapePhone(e.target.value)}
          />

          {yapePhoneError && (
            <p style={{ color: "red" }}>
              {yapePhoneError}
            </p>
          )}

          <input
            placeholder="Código de operación"
            value={yapeCode}
            onChange={(e) => setYapeCode(e.target.value)}
          />

          <button
            onClick={handleYapeSubmit}
            disabled={isProcessingPayment}
            className={shared.btnPrimary}
            type="button"
          >
            <CheckCircle2 size={16} />
            {isProcessingPayment
              ? "Procesando..."
              : "Confirmar Yape"}
          </button>
        </div>
      )}

      <div className={shared.btnRow}>
        <button
          className={shared.btnSecondary}
          onClick={() => setStep(2)}
          type="button"
        >
          <ArrowLeft size={16} /> Volver
        </button>
      </div>
    </div>
  );
}
