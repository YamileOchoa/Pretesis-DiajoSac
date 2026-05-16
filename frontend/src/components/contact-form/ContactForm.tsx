"use client";

import React, { useState } from "react";
import { User, Mail, Phone, Building, MessageSquare, CheckCircle, AlertCircle, Send } from "lucide-react";
import Button from "../ui/Button";
import { sendContactForm } from "@/libs/api/contactApi";
import styles from "./contact-form.module.css";

export interface ContactFormProps {
  variant?: "default" | "compact" | "minimal";
  className?: string;
  id?: string;
}

const ContactForm: React.FC<ContactFormProps> = ({ 
  variant = "default", 
  className = "",
  id = "contact-form"
}) => {
  const [formData, setFormData] = useState({
    sender_first_name: "",
    sender_last_name: "",
    sender_email: "",
    sender_phone: "",
    sender_company: "",
    message: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
    if (status === "error") setStatus("idle");
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.sender_first_name.trim()) newErrors.sender_first_name = "Este campo es obligatorio";
    if (!formData.sender_last_name.trim()) newErrors.sender_last_name = "Este campo es obligatorio";
    if (!formData.sender_email.trim()) {
      newErrors.sender_email = "Este campo es obligatorio";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.sender_email)) {
      newErrors.sender_email = "Ingrese un correo válido";
    }
    if (!formData.sender_phone.trim()) {
      newErrors.sender_phone = "Este campo es obligatorio";
    } else if (!/^(9\d{8})|(^\d{1,2}\d{6,7})$/.test(formData.sender_phone)) {
      newErrors.sender_phone = "Ingrese un teléfono válido";
    }
    if (!formData.sender_company.trim()) newErrors.sender_company = "Este campo es obligatorio";
    if (!formData.message.trim()) newErrors.message = "Este campo es obligatorio";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setStatus("loading");
    try {
      await sendContactForm(formData);
      setStatus("success");
      setFormData({
        sender_first_name: "",
        sender_last_name: "",
        sender_email: "",
        sender_phone: "",
        sender_company: "",
        message: "",
      });
    } catch (error) {
      console.error("Error sending contact form", error);
      setStatus("error");
    }
  };

  const formClasses = `${styles.form} ${styles[`form-${variant}`]} ${className}`;

  return (
    <form className={formClasses} id={id} onSubmit={handleSubmit} noValidate>
      <div className={styles.formHeader}>
        <h2 className={styles.formTitle}>Envíanos tu Consulta</h2>
        <p className={styles.formSubtitle}>
          Completa el formulario y te responderemos pronto.
        </p>
      </div>

      <div className={styles.formFields}>
        <div className={styles.formGroup}>
          <label htmlFor={`${id}-first-name`} className={styles.label}>
            Nombres <span className={styles.required}>*</span>
          </label>
          <div className={styles.inputWrapper}>
            <input
              className={`${styles.input} ${errors.sender_first_name ? styles.invalid : ""}`}
              type="text"
              id={`${id}-first-name`}
              name="sender_first_name"
              value={formData.sender_first_name}
              onChange={handleChange}
              placeholder="Juan"
              required
            />
            <div className={styles.inputIcon}>
              <User size={20} />
            </div>
            {errors.sender_first_name && <div className={styles.errorMessage}>{errors.sender_first_name}</div>}
          </div>
        </div>

        <div className={styles.formGroup}>
          <label htmlFor={`${id}-last-name`} className={styles.label}>
            Apellidos <span className={styles.required}>*</span>
          </label>
          <div className={styles.inputWrapper}>
            <input
              className={`${styles.input} ${errors.sender_last_name ? styles.invalid : ""}`}
              type="text"
              id={`${id}-last-name`}
              name="sender_last_name"
              value={formData.sender_last_name}
              onChange={handleChange}
              placeholder="Pérez García"
              required
            />
            <div className={styles.inputIcon}>
              <User size={20} />
            </div>
            {errors.sender_last_name && <div className={styles.errorMessage}>{errors.sender_last_name}</div>}
          </div>
        </div>

        <div className={styles.formGroup}>
          <label htmlFor={`${id}-email`} className={styles.label}>
            Correo Electrónico <span className={styles.required}>*</span>
          </label>
          <div className={styles.inputWrapper}>
            <input
              className={`${styles.input} ${errors.sender_email ? styles.invalid : ""}`}
              type="email"
              id={`${id}-email`}
              name="sender_email"
              value={formData.sender_email}
              onChange={handleChange}
              placeholder="juan@gmail.com"
              required
            />
            <div className={styles.inputIcon}>
              <Mail size={20} />
            </div>
            {errors.sender_email && <div className={styles.errorMessage}>{errors.sender_email}</div>}
          </div>
        </div>

        <div className={styles.formGroup}>
          <label htmlFor={`${id}-phone`} className={styles.label}>
            Teléfono <span className={styles.required}>*</span>
          </label>
          <div className={styles.inputWrapper}>
            <input
              className={`${styles.input} ${errors.sender_phone ? styles.invalid : ""}`}
              type="tel"
              id={`${id}-phone`}
              name="sender_phone"
              value={formData.sender_phone}
              onChange={handleChange}
              placeholder="999 999 999"
              maxLength={9}
              required
            />
            <div className={styles.inputIcon}>
              <Phone size={20} />
            </div>
            {errors.sender_phone && <div className={styles.errorMessage}>{errors.sender_phone}</div>}
          </div>
        </div>

        <div className={styles.formGroup} style={{ gridColumn: "1 / -1" }}>
          <label htmlFor={`${id}-company`} className={styles.label}>
            Empresa <span className={styles.required}>*</span>
          </label>
          <div className={styles.inputWrapper}>
            <input
              className={`${styles.input} ${errors.sender_company ? styles.invalid : ""}`}
              type="text"
              id={`${id}-company`}
              name="sender_company"
              value={formData.sender_company}
              onChange={handleChange}
              placeholder="Nombre de tu empresa"
              required
            />
            <div className={styles.inputIcon}>
              <Building size={20} />
            </div>
            {errors.sender_company && <div className={styles.errorMessage}>{errors.sender_company}</div>}
          </div>
        </div>

        <div className={styles.formGroup} style={{ gridColumn: "1 / -1" }}>
          <label htmlFor={`${id}-message`} className={styles.label}>
            Consulta <span className={styles.required}>*</span>
          </label>
          <div className={styles.inputWrapper}>
            <textarea
              className={`${styles.textarea} ${errors.message ? styles.invalid : ""}`}
              name="message"
              id={`${id}-message`}
              value={formData.message}
              onChange={handleChange}
              placeholder="Escribe aquí tu consulta o mensaje..."
              required
            ></textarea>
            <div className={styles.inputIcon} style={{ top: "1.125rem", transform: "none" }}>
              <MessageSquare size={20} />
            </div>
            {errors.message && <div className={styles.errorMessage}>{errors.message}</div>}
          </div>
        </div>
      </div>

      <div className={styles.formFooter}>
        <div className={styles.formStatus}>
          {status === "success" && (
            <div className={`${styles.successMessage} ${styles.visible}`}>
              <CheckCircle size={20} />
              <span>¡Gracias! Su mensaje ha sido enviado correctamente.</span>
            </div>
          )}
          {status === "error" && (
            <div className={`${styles.errorSummary} ${styles.visible}`}>
              <AlertCircle size={20} />
              <span>
                Hubo un error al enviar el formulario. Por favor, inténtelo de nuevo.
              </span>
            </div>
          )}
        </div>
        <Button
          type="submit"
          variant="normal"
          color="primary"
          size="md"
          loading={status === "loading"}
          icon={<Send size={18} />}
          iconPosition="left"
        >
          Enviar Consulta
        </Button>
      </div>
    </form>
  );
};

export default ContactForm;
