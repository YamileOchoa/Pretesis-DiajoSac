"use client";

import React, { useState, useEffect } from "react";
import { X, Send, AlertCircle, Loader2 } from "lucide-react";
import { useQuoteCart, type QuoteContactData } from "@/context/QuoteCartContext";
import { useToast } from "@/context/ToastContext";
import styles from "./QuoteCheckoutModal.module.css";

interface QuoteCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuoteCheckoutModal: React.FC<QuoteCheckoutModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { items, submitQuote, closeQuoteCart } = useQuoteCart();
  const { showToast } = useToast();

  const [formData, setFormData] = useState<QuoteContactData>({
    sender_first_name: "",
    sender_last_name: "",
    sender_email: "",
    sender_phone: "",
    sender_company: "",
    message: "",
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  // Reset error when modal opens
  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      setFieldErrors({});
    }
  }, [isOpen]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.sender_first_name.trim()) {
      errors.sender_first_name = "El nombre es obligatorio";
    }

    if (!formData.sender_last_name.trim()) {
      errors.sender_last_name = "El apellido es obligatorio";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.sender_email.trim()) {
      errors.sender_email = "El correo electrónico es obligatorio";
    } else if (!emailRegex.test(formData.sender_email.trim())) {
      errors.sender_email = "Ingresa un correo electrónico válido";
    }

    const phoneClean = formData.sender_phone.trim();
    if (!phoneClean) {
      errors.sender_phone = "El teléfono es obligatorio";
    } else if (phoneClean.length < 6 || phoneClean.length > 15) {
      errors.sender_phone = "El teléfono debe tener entre 6 y 15 dígitos";
    }

    if (!formData.sender_company.trim()) {
      errors.sender_company = "El nombre de la empresa es obligatorio";
    }

    if ((formData.message || "").length > 5000) {
      errors.message = "El mensaje no puede exceder los 5,000 caracteres";
    }

    if (items.length === 0 && !formData.message?.trim()) {
      errors.message =
        "Escribe tu consulta o agrega productos a la cotización";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitQuote(formData);
      showToast(
        res.detail || "¡Solicitud de cotización enviada exitosamente!",
        "success"
      );
      onClose();
      closeQuoteCart();
    } catch (error: any) {
      const msg = error.message || "No se pudo enviar la cotización. Intenta de nuevo.";
      setErrorMessage(msg);
      showToast(msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isSubmitting) {
      onClose();
    }
  };

  return (
    <div
      className={`${styles.modalOverlay} ${isOpen ? styles.open : ""}`}
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-modal-title"
    >
      <div className={styles.modalContainer}>
        <div className={styles.modalHeader}>
          <div>
            <h2 id="quote-modal-title" className={styles.modalTitle}>
              Solicitar Cotización Empresarial
            </h2>
            <p className={styles.modalSubtitle}>
              {items.length > 0
                ? `Cotizando ${items.length} producto${items.length === 1 ? "" : "s"} para tu empresa.`
                : "Envíanos tu consulta técnica o requerimiento corporativo."}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Cerrar modal"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.modalBody}>
            {errorMessage && (
              <div className={styles.errorBanner} role="alert">
                <AlertCircle size={18} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="sender_first_name">
                  Nombres <span className={styles.required}>*</span>
                </label>
                <input
                  id="sender_first_name"
                  name="sender_first_name"
                  type="text"
                  className={`${styles.input} ${fieldErrors.sender_first_name ? styles.inputError : ""}`}
                  placeholder="Ej. Juan"
                  value={formData.sender_first_name}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
                {fieldErrors.sender_first_name && (
                  <span className={styles.fieldError}>
                    {fieldErrors.sender_first_name}
                  </span>
                )}
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="sender_last_name">
                  Apellidos <span className={styles.required}>*</span>
                </label>
                <input
                  id="sender_last_name"
                  name="sender_last_name"
                  type="text"
                  className={`${styles.input} ${fieldErrors.sender_last_name ? styles.inputError : ""}`}
                  placeholder="Ej. Pérez"
                  value={formData.sender_last_name}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
                {fieldErrors.sender_last_name && (
                  <span className={styles.fieldError}>
                    {fieldErrors.sender_last_name}
                  </span>
                )}
              </div>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="sender_email">
                  Correo Corporativo <span className={styles.required}>*</span>
                </label>
                <input
                  id="sender_email"
                  name="sender_email"
                  type="email"
                  className={`${styles.input} ${fieldErrors.sender_email ? styles.inputError : ""}`}
                  placeholder="contacto@empresa.com"
                  value={formData.sender_email}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
                {fieldErrors.sender_email && (
                  <span className={styles.fieldError}>
                    {fieldErrors.sender_email}
                  </span>
                )}
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="sender_phone">
                  Teléfono / WhatsApp <span className={styles.required}>*</span>
                </label>
                <input
                  id="sender_phone"
                  name="sender_phone"
                  type="tel"
                  className={`${styles.input} ${fieldErrors.sender_phone ? styles.inputError : ""}`}
                  placeholder="Ej. 987654321"
                  value={formData.sender_phone}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
                {fieldErrors.sender_phone && (
                  <span className={styles.fieldError}>
                    {fieldErrors.sender_phone}
                  </span>
                )}
              </div>
            </div>

            <div className={styles.formGroupFull}>
              <label className={styles.label} htmlFor="sender_company">
                Empresa / Razón Social <span className={styles.required}>*</span>
              </label>
              <input
                id="sender_company"
                name="sender_company"
                type="text"
                className={`${styles.input} ${fieldErrors.sender_company ? styles.inputError : ""}`}
                placeholder="Nombre de tu empresa o RUC"
                value={formData.sender_company}
                onChange={handleChange}
                disabled={isSubmitting}
              />
              {fieldErrors.sender_company && (
                <span className={styles.fieldError}>
                  {fieldErrors.sender_company}
                </span>
              )}
            </div>

            <div className={styles.formGroupFull}>
              <label className={styles.label} htmlFor="message">
                Mensaje o consulta adicional{" "}
                {items.length === 0 && (
                  <span className={styles.required}>* (Requerido si no hay productos)</span>
                )}
              </label>
              <textarea
                id="message"
                name="message"
                className={`${styles.textarea} ${fieldErrors.message ? styles.inputError : ""}`}
                placeholder="Detalla requisitos especiales, lugar de entrega, o especificaciones técnicas..."
                rows={3}
                value={formData.message}
                onChange={handleChange}
                maxLength={5000}
                disabled={isSubmitting}
              />
              <div className="flex justify-between items-center">
                {fieldErrors.message ? (
                  <span className={styles.fieldError}>{fieldErrors.message}</span>
                ) : <span />}
                <span className={styles.charCount}>
                  {(formData.message || "").length}/5000
                </span>
              </div>
            </div>
          </div>

          <div className={styles.modalFooter}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Enviando cotización...</span>
                </>
              ) : (
                <>
                  <Send size={16} />
                  <span>Enviar Cotización</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuoteCheckoutModal;
