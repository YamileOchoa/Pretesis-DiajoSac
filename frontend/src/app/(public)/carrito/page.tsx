"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import OrderSummary from "@/components/checkout/OrderSummary";
import CartStep from "@/components/checkout/CartStep";
import BuyerStep from "@/components/checkout/BuyerStep";
import CheckoutStepper from "@/components/checkout/CheckoutStepper";
import PaymentStep from "@/components/checkout/PaymentStep";
import ConfirmationStep from "@/components/checkout/ConfirmationStep";
import { useRouter } from "next/navigation";
import { AlertTriangle} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import axiosClientInstance from "@/libs/axiosClientInstance";
import styles from "./checkout.module.css";

declare global {
  interface Window {
    MercadoPago: any;
    cardPaymentBrickController: any;
  }
}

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
  } catch (error) {
    console.error("Error decoding JWT:", error);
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
  yapePhone?: string;
  yapeCode?: string;
  paymentLabel?: string;
}

const STORE_ADDRESS = "Av. Nicolás de Piérola 123, Oficina 402, Lima, Perú";
const STORE_HOURS = "Lun–Vie 8am–6pm";
const STORE_YAPE_NUMBER = "999 999 999"; 

const stepLabels: Record<Step, string> = {
  1: "Carrito",
  2: "Datos",
  3: "Pago",
  4: "Confirmación",
};

const progressWidths: Record<Step, string> = {
  1: "0%",
  2: "33.3%",
  3: "66.6%",
  4: "100%",
};

export default function CheckoutPage() {
  const { isAuthenticated, token } = useAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const {
    cartItems,
    updateQuantity,
    removeItem,
    clearCart,
    cartTotal,
    cartCount,
  } = useCart();

  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState<Step>(1);

  const [buyerEmail, setBuyerEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [docId, setDocId] = useState("");
  const [notes, setNotes] = useState("");

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [yapePhone, setYapePhone] = useState("");
  const [yapeCode, setYapeCode] = useState("");
  const [yapePhoneError, setYapePhoneError] = useState("");

  const [isMpScriptLoaded, setIsMpScriptLoaded] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<CompletedOrder | null>(null);
  const brickContainerRef = useRef<HTMLDivElement>(null);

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

  const loadMpScript = (): Promise<boolean> =>
    new Promise((resolve) => {
      if (window.MercadoPago) { resolve(true); return; }
      const script = document.createElement("script");
      script.src = "https://sdk.mercadopago.com/js/v2";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const initializeMpBrick = useCallback(async () => {
    const loaded = await loadMpScript();
    if (!loaded) {
      setPaymentError("No se pudo cargar el SDK de Mercado Pago. Verifica tu conexión.");
      return;
    }
    setIsMpScriptLoaded(true);

    const mpKey = process.env.NEXT_PUBLIC_MP_PUBLIC_KEY || "TEST-df5e9c3e-5f6d-4d63-8bdb-9b753f668357";

    if (window.cardPaymentBrickController) {
      try { await window.cardPaymentBrickController.unmount(); } catch (e) {
        console.error("Error unmounting previous Brick:", e);
      }
    }

    const mp = new window.MercadoPago(mpKey, { locale: "es-PE" });
    const bricksBuilder = mp.bricks();

    const settings = {
      initialization: {
        amount: Number(cartTotal),
        payer: { email: buyerEmail },
      },
      customization: {
        visual: { style: { theme: "default" } },
        paymentMethods: { maxInstallments: 1 },
      },
      callbacks: {
        onReady: () => console.log("MP Brick ready"),
        onSubmit: (cardFormData: any) =>
          new Promise<void>((resolve, reject) => {
            setIsProcessingPayment(true);
            setPaymentError(null);

            axiosClientInstance
              .post("/checkout/", {
                mp_token: cardFormData.token,
                notes: notes || null,
              })
              .then(async (response) => {
                const data = response.data;
                const snapshot = [...cartItems];
                setCompletedOrder({
                  id: data.order_id,
                  total: Number(data.total_amount || cartTotal),
                  items: snapshot,
                  paymentMethod: "card",
                  paymentLabel: "Tarjeta (Mercado Pago)",
                });
                await clearCart();
                setStep(4);
                resolve();
              })
              .catch((error: any) => {
                const translateStatusDetail: Record<string, string> = {
                  cc_rejected_bad_filled_card_number: "Número de tarjeta incorrecto.",
                  cc_rejected_bad_filled_date: "Fecha de expiración incorrecta.",
                  cc_rejected_bad_filled_other: "Datos de tarjeta incorrectos.",
                  cc_rejected_bad_filled_security_code: "Código de seguridad (CVV) incorrecto.",
                  cc_rejected_blacklist: "Tarjeta bloqueada o sospechosa.",
                  cc_rejected_call_for_authorize: "Debes autorizar el pago con tu banco.",
                  cc_rejected_card_disabled: "La tarjeta está inactiva.",
                  cc_rejected_card_error: "Error general de la tarjeta.",
                  cc_rejected_duplicated_payment: "Pago duplicado detectado.",
                  cc_rejected_high_risk: "Transacción rechazada por prevención de fraudes.",
                  cc_rejected_insufficient_amount: "Fondos insuficientes en la tarjeta.",
                  cc_rejected_invalid_installments: "Cantidad de cuotas no válida.",
                  cc_rejected_max_attempts: "Límite de intentos de pago superado.",
                  cc_rejected_other_reason: "Rechazado por el banco emisor.",
                };

                let msg = "El pago fue rechazado o hubo un problema al procesar el pedido.";
                if (error.response?.data?.detail) {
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
                setIsProcessingPayment(false);
                reject(error);
              });
          }),
        onError: (error: any) => {
          console.error("MP Brick Error:", error);
          setPaymentError("Hubo un error al inicializar los campos de pago de Mercado Pago.");
        },
      },
    };

    window.cardPaymentBrickController = await bricksBuilder.create(
      "cardPayment",
      "cardPaymentBrick_container",
      settings
    );
  }, [cartTotal, buyerEmail, cartItems, notes, clearCart]);

  useEffect(() => {
    if (step === 3 && paymentMethod === "card" && mounted && buyerEmail && cartTotal > 0) {
      const timer = setTimeout(() => initializeMpBrick(), 150);
      return () => clearTimeout(timer);
    }
  }, [step, paymentMethod, mounted, buyerEmail, cartTotal, initializeMpBrick]);

  const handleUpdateQty = async (itemId: number, currentQty: number, delta: number) => {
    try {
      await updateQuantity(itemId, currentQty + delta);
    } catch (error: any) {
      showToast(error.message || "Error al actualizar la cantidad", "error");
    }
  };

  const validateYapePhone = (val: string) => /^1\d{8}$/.test(val);

  const handleYapeSubmit = async () => {
    if (!validateYapePhone(yapePhone)) {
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
    ]
      .filter(Boolean)
      .join(" | ");

    try {
      const response = await axiosClientInstance.post("/checkout/", {
        mp_token: `YAPE-${yapePhone}-${yapeCode}`,
        notes: yapeNotes,
      });
      const data = response.data;
      const snapshot = [...cartItems];
      setCompletedOrder({
        id: data.order_id,
        total: Number(data.total_amount || cartTotal),
        items: snapshot,
        paymentMethod: "yape",
        yapePhone,
        yapeCode,
        paymentLabel: `Yape (${yapePhone})`,
      });
      await clearCart();
      setStep(4);
    } catch (error: any) {
      let msg = "Hubo un problema al procesar el pedido. Intenta de nuevo.";
      if (error.response?.data?.detail) {
        const detail = error.response.data.detail;
        if (typeof detail === "string") msg = detail;
        else if (typeof detail === "object" && detail.message) msg = detail.message;
      } else if (error.message) {
        msg = error.message;
      }
      setPaymentError(msg);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleDownloadReceipt = () => {
    showToast("El comprobante será enviado a tu correo en breve.", "info");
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
                  <strong style={{ display: "block", marginBottom: "0.2rem" }}>Pago no procesado</strong>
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
                docId={docId}
                setDocId={setDocId}
                notes={notes}
                setNotes={setNotes}
                setStep={setStep}
                STORE_ADDRESS={STORE_ADDRESS}
                STORE_HOURS={STORE_HOURS}
              />
            )}
            {step === 3 && (
              <PaymentStep
                paymentMethod={paymentMethod}
                setPaymentMethod={setPaymentMethod}
                isProcessingPayment={isProcessingPayment}
                isMpScriptLoaded={isMpScriptLoaded}
                paymentError={paymentError}
                yapePhone={yapePhone}
                setYapePhone={setYapePhone}
                yapeCode={yapeCode}
                setYapeCode={setYapeCode}
                yapePhoneError={yapePhoneError}
                handleYapeSubmit={handleYapeSubmit}
                mpContainerId="cardPaymentBrick_container"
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
          handleDownloadReceipt={handleDownloadReceipt}
        />
      )}
    </div>
  );
}
