"use client";

import React, { useState, useEffect, useCallback } from "react";
import OrderSummary from "@/components/checkout/SummaryCard/OrderSummary";
import CartStep from "@/components/checkout/CartStep/CartStep";
import BuyerStep from "@/components/checkout/BuyerStep/BuyerStep";
import CheckoutStepper from "@/components/checkout/CheckoutStepper/CheckoutStepper";
import PaymentStep, { type CardFormData } from "@/components/checkout/PaymentStep/PaymentStep";
import ConfirmationStep from "@/components/checkout/ConfirmationStep/ConfirmationStep";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import axiosClientInstance from "@/libs/axiosClientInstance";
import { useProfile } from "@/hooks/useProfile";
import styles from "./checkout.module.css";

const decodeEmailFromToken = (token: string | null): string => {
  if (!token) return "";
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload).sub || "";
  } catch {
    return "";
  }
};

type PaymentMethod = "card" | "yape";
type Step = 1 | 2 | 3 | 4;

interface CompletedOrder {
  id: string;
  total: number;
  items: ReturnType<typeof useCart>["cartItems"];
  paymentMethod: PaymentMethod;
  paymentLabel?: string;
  customerName?: string;
  email?: string;
  phone?: string;
  yapePhone?: string;
  yapeCode?: string;
}

const STORE_ADDRESS = "Av. Nicolás de Piérola 123, Oficina 402, Lima, Perú";
const STORE_HOURS   = "Lun–Vie 8am–6pm";
const isValidDni    = (v: string) => /^\d{8}$/.test(v.trim());

export default function CheckoutPage() {
  const { isAuthenticated, token } = useAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const { cartItems, updateQuantity, removeItem, clearCart, cartTotal, cartCount } = useCart();

  const [mounted, setMounted]       = useState(false);
  const [step, setStep]             = useState<Step>(1);
  const [buyerEmail, setBuyerEmail] = useState("");
  const [phone, setPhone]           = useState("");
  const [buyerDni, setBuyerDni]     = useState("");
  const [dniError, setDniError]     = useState("");
  const [notes, setNotes]           = useState("");
  const { profile, updateUserProfile } = useProfile();

  useEffect(() => {
    if (!profile) return;
    if (profile.phone) setPhone((p) => p || profile.phone!);
    if (profile.dni)   setBuyerDni((d) => d || profile.dni!);
  }, [profile]);

  const [paymentMethod, setPaymentMethod]             = useState<PaymentMethod>("card");
  const [yapePhone, setYapePhone]                     = useState("");
  const [yapeCode, setYapeCode]                       = useState("");
  const [yapePhoneError, setYapePhoneError]           = useState("");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentError, setPaymentError]               = useState<string | null>(null);
  const [completedOrder, setCompletedOrder]           = useState<CompletedOrder | null>(null);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (mounted) {
      if (token) {
        setBuyerEmail(decodeEmailFromToken(token));
      } else if (!isAuthenticated && step !== 4) {
        router.push("/login?redirect=/carrito");
      }
    }
  }, [token, isAuthenticated, mounted, step, router]);

  const translateStatusDetail: Record<string, string> = {
    cc_rejected_bad_filled_card_number:   "Número de tarjeta incorrecto.",
    cc_rejected_bad_filled_date:          "Fecha de expiración incorrecta.",
    cc_rejected_bad_filled_other:         "Datos de tarjeta incorrectos.",
    cc_rejected_bad_filled_security_code: "Código de seguridad (CVV) incorrecto.",
    cc_rejected_blacklist:                "Tarjeta bloqueada o sospechosa.",
    cc_rejected_call_for_authorize:       "Debes autorizar el pago con tu banco.",
    cc_rejected_card_disabled:            "La tarjeta está inactiva.",
    cc_rejected_card_error:               "Error general de la tarjeta.",
    cc_rejected_duplicated_payment:       "Pago duplicado detectado.",
    cc_rejected_high_risk:                "Transacción rechazada por prevención de fraudes.",
    cc_rejected_insufficient_amount:      "Fondos insuficientes en la tarjeta.",
    cc_rejected_invalid_installments:     "Cantidad de cuotas no válida.",
    cc_rejected_max_attempts:             "Límite de intentos de pago superado.",
    cc_rejected_other_reason:             "Rechazado por el banco emisor.",
  };

  const handleCheckoutError = useCallback((error: any) => {
    let msg = "El pago fue rechazado o hubo un problema al procesar el pedido.";
    const httpStatus = error.response?.status;
    if (httpStatus === 401) {
      msg = "Tu sesión expiró. Por favor, vuelve a iniciar sesión.";
    } else if (httpStatus === 400) {
      const detail = error.response?.data?.detail;
      if (typeof detail === "string") msg = detail;
    } else if (error.response?.data?.detail) {
      const detail = error.response.data.detail;
      if (typeof detail === "object" && detail.mp_status_detail) {
        msg = translateStatusDetail[detail.mp_status_detail] || `Rechazado: ${detail.mp_status_detail}`;
      } else if (typeof detail === "string") {
        msg = detail;
      }
    } else if (error.message) {
      msg = error.message;
    }
    setPaymentError(msg);
  }, []);

  // ── Pago con tarjeta ──────────────────────────────────────
  const handleCardSubmit = useCallback(async (cardData: CardFormData) => {
    setIsProcessingPayment(true);
    setPaymentError(null);
    try {
      const response = await axiosClientInstance.post("/checkout/", {
        card_data: {
          card_number:       cardData.cardNumber,
          expiration_month:  cardData.expirationMonth,
          expiration_year:   cardData.expirationYear,
          security_code:     cardData.securityCode,
          cardholder_name:   cardData.cardholderName,
          cardholder_dni:    cardData.cardholderDni,
        },
        notes: notes || null,
      });
      const data     = response.data;
      const snapshot = [...cartItems];
      setCompletedOrder({
        id:            data.order_id,
        total:         Number(data.total_amount || cartTotal),
        items:         snapshot,
        paymentMethod: "card",
        paymentLabel:  "Tarjeta (Mercado Pago)",
        customerName:  profile?.first_name
          ? `${profile.first_name} ${profile.last_name ?? ""}`.trim()
          : buyerEmail,
        email:         buyerEmail,
        phone:         phone,
      });
      await clearCart();
      setStep(4);
    } catch (error: any) {
      handleCheckoutError(error);
    } finally {
      setIsProcessingPayment(false);
    }
  }, [cartItems, cartTotal, notes, clearCart, handleCheckoutError, profile, buyerEmail, phone]);

  // ── Pago con Yape ─────────────────────────────────────────
  const handleYapeSubmit = useCallback(async () => {
    if (!/^9\d{8}$/.test(yapePhone)) {
      setYapePhoneError("Ingresa un número válido de 9 dígitos que empiece por 9.");
      return;
    }
    if (!yapeCode.trim()) {
      showToast("Ingresa el código de operación de Yape.", "error");
      return;
    }
    setYapePhoneError("");
    setIsProcessingPayment(true);
    setPaymentError(null);

    const yapeNotes = [
      `[YAPE] Tel: ${yapePhone} | Código: ${yapeCode}`,
      notes ? `Obs: ${notes}` : "",
    ].filter(Boolean).join(" | ");

    try {
      const response = await axiosClientInstance.post("/checkout/", {
        mp_token: `YAPE-${yapePhone}-${yapeCode}`,
        notes:    yapeNotes,
      });
      const data     = response.data;
      const snapshot = [...cartItems];
      setCompletedOrder({
        id:            data.order_id,
        total:         Number(data.total_amount || cartTotal),
        items:         snapshot,
        paymentMethod: "yape",
        paymentLabel:  `Yape (${yapePhone})`,
        customerName:  profile?.first_name
          ? `${profile.first_name} ${profile.last_name ?? ""}`.trim()
          : buyerEmail,
        email:         buyerEmail,
        phone:         phone,
        yapePhone,
        yapeCode,
      });
      await clearCart();
      setStep(4);
    } catch (error: any) {
      handleCheckoutError(error);
    } finally {
      setIsProcessingPayment(false);
    }
  }, [yapePhone, yapeCode, notes, cartItems, cartTotal, clearCart, showToast, handleCheckoutError, profile, buyerEmail, phone]);

  const handleBuyerContinue = async () => {
    const dni = buyerDni.trim();
    if (!isValidDni(dni)) {
      setDniError("Ingresa un DNI válido de 8 dígitos.");
      return;
    }
    setDniError("");
    if (dni !== profile?.dni) {
      try {
        await updateUserProfile({ dni });
      } catch {
        showToast("No se pudo guardar el DNI, pero puedes continuar.", "info");
      }
    }
    setPaymentError(null);
    setStep(3);
  };

  const handleUpdateQty = async (itemId: number, currentQty: number, delta: number) => {
    try {
      await updateQuantity(itemId, currentQty + delta);
    } catch (error: any) {
      showToast(error.message || "Error al actualizar la cantidad", "error");
    }
  };

  if (!mounted) {
    return (
      <div className={styles.mpLoadingOverlay} style={{ minHeight: "60vh" }}>
        <div className={styles.spinner} />
        <p style={{ color: "#888", fontSize: "0.9rem" }}>Cargando checkout...</p>
      </div>
    );
  }

  return (
    <div className={styles.checkoutContainer}>
      <CheckoutStepper step={step} />

      {step < 4 ? (
        <div className={styles.layout}>
          <div className={styles.mainCol}>
            {paymentError && (
              <div className={styles.errorBanner}>
                <AlertTriangle size={18} className={styles.errorBannerIcon} />
                <div>
                  <strong style={{ display: "block", marginBottom: "0.2rem" }}>
                    Pago no procesado
                  </strong>
                  {paymentError}
                </div>
              </div>
            )}

            {step === 1 && (
              <CartStep
                cartItems={cartItems}
                handleUpdateQty={handleUpdateQty}
                removeItem={removeItem}
                setStep={setStep}
              />
            )}

            {step === 2 && (
              <BuyerStep
                buyerEmail={buyerEmail}
                phone={phone}
                setPhone={setPhone}
                dni={buyerDni}
                setDni={setBuyerDni}
                dniError={dniError}
                notes={notes}
                setNotes={setNotes}
                onContinue={handleBuyerContinue}
                setStep={setStep}
                profile={profile}
              />
            )}

            {step === 3 && (
              <PaymentStep
                paymentMethod={paymentMethod}
                setPaymentMethod={setPaymentMethod}
                isProcessingPayment={isProcessingPayment}
                paymentError={paymentError}
                buyerDni={buyerDni}
                onCardSubmit={handleCardSubmit}
                yapePhone={yapePhone}
                setYapePhone={setYapePhone}
                yapeCode={yapeCode}
                setYapeCode={setYapeCode}
                yapePhoneError={yapePhoneError}
                handleYapeSubmit={handleYapeSubmit}
                setStep={setStep}
                cartTotal={cartTotal}
              />
            )}
          </div>

          <OrderSummary
            cartItems={cartItems}
            cartCount={cartCount}
            cartTotal={cartTotal}
          />
        </div>
      ) : (
        <ConfirmationStep
          completedOrder={completedOrder}
          STORE_ADDRESS={STORE_ADDRESS}
          STORE_HOURS={STORE_HOURS}
          handleDownloadReceipt={() => {}}
        />
      )}
    </div>
  );
}