"use client";

import React, { useState } from "react";
import { User, Mail, Phone, Building, Calendar, MessageSquare, Send, CheckCircle, AlertCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import type { Webinar } from "@/types/Webinar";
import type { WebinarRegistrationCreate } from "@/types/WebinarRegistration";
import { submitWebinarFormApi } from "@/libs/api/webinarFormApi";
import styles from "./contact-webinar.module.css";

interface ContactWebinarProps {
  webinars: Webinar[];
}

export default function ContactWebinar({ webinars }: ContactWebinarProps) {
  const [formData, setFormData] = useState<Partial<WebinarRegistrationCreate>>({
    webinar_id: 0,
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    company: "",
    message: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.first_name?.trim()) newErrors.first_name = "Este campo es obligatorio";
    if (!formData.last_name?.trim()) newErrors.last_name = "Este campo es obligatorio";
    
    if (!formData.email?.trim()) {
      newErrors.email = "Este campo es obligatorio";
    } else if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(formData.email)) {
      newErrors.email = "Por favor, ingrese un correo electrónico válido";
    }

    if (!formData.phone?.trim()) {
      newErrors.phone = "Este campo es obligatorio";
    } else if (!/^(9\d{8})|(^\d{1,2}\d{6,7})$/.test(formData.phone)) {
      newErrors.phone = "Por favor, ingrese un número de teléfono válido (7-9 dígitos)";
    }

    if (!formData.company?.trim()) newErrors.company = "Este campo es obligatorio";
    if (!formData.webinar_id) newErrors.webinar_id = "Por favor, seleccione una opción";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ 
      ...prev, 
      [name]: name === "webinar_id" ? parseInt(value) : value 
    }));
    
    // Clear error on change
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (status === "error") setStatus("idle");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setStatus("loading");
    try {
      await submitWebinarFormApi(formData as WebinarRegistrationCreate, "client");
      setStatus("success");
      setFormData({
        webinar_id: 0,
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        company: "",
        message: "",
      });
    } catch (error) {
      console.error("Error submitting form:", error);
      setStatus("error");
      setErrorMessage(error instanceof Error ? error.message : "Hubo un error al enviar el formulario. Por favor, inténtelo de nuevo.");
    }
  };

  return (
    <div className={styles.registrationContainer}>
      <div className={styles.registrationHeader}>
        <h3>Inscríbete Ahora</h3>
        <p>
          Completa el formulario para reservar tu lugar en nuestros próximos
          webinars. Recibirás un correo de confirmación con el enlace de
          acceso.
        </p>
      </div>

      <form className={styles.registrationForm} onSubmit={handleSubmit} noValidate>
        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Nombres <span className={styles.required}>*</span>
            </label>
            <div className={styles.inputWrapper}>
              <input
                className={`${styles.input} ${errors.first_name ? styles.invalid : ""}`}
                type="text"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                placeholder="Juan"
                required
              />
              <div className={styles.inputIcon}><User size={18} /></div>
              {errors.first_name && <div className={styles.errorMessage}>{errors.first_name}</div>}
            </div>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>
              Apellidos <span className={styles.required}>*</span>
            </label>
            <div className={styles.inputWrapper}>
              <input
                className={`${styles.input} ${errors.last_name ? styles.invalid : ""}`}
                type="text"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                placeholder="Pérez García"
                required
              />
              <div className={styles.inputIcon}><User size={18} /></div>
              {errors.last_name && <div className={styles.errorMessage}>{errors.last_name}</div>}
            </div>
          </div>
        </div>

        <div className={styles.formGroup}>
          <label className={styles.label}>
            Correo Electrónico <span className={styles.required}>*</span>
          </label>
          <div className={styles.inputWrapper}>
            <input
              className={`${styles.input} ${errors.email ? styles.invalid : ""}`}
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="juan@gmail.com"
              required
            />
            <div className={styles.inputIcon}><Mail size={18} /></div>
            {errors.email && <div className={styles.errorMessage}>{errors.email}</div>}
          </div>
        </div>

        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label className={styles.label}>
              Teléfono <span className={styles.required}>*</span>
            </label>
            <div className={styles.inputWrapper}>
              <input
                className={`${styles.input} ${errors.phone ? styles.invalid : ""}`}
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="999 999 999"
                maxLength={9}
                required
              />
              <div className={styles.inputIcon}><Phone size={18} /></div>
              {errors.phone && <div className={styles.errorMessage}>{errors.phone}</div>}
            </div>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>
              Empresa <span className={styles.required}>*</span>
            </label>
            <div className={styles.inputWrapper}>
              <input
                className={`${styles.input} ${errors.company ? styles.invalid : ""}`}
                type="text"
                name="company"
                value={formData.company}
                onChange={handleChange}
                placeholder="Nombre de tu empresa"
                required
              />
              <div className={styles.inputIcon}><Building size={18} /></div>
              {errors.company && <div className={styles.errorMessage}>{errors.company}</div>}
            </div>
          </div>
        </div>

        <div className={styles.formGroup}>
          <label className={styles.label}>
            Webinar de Interés <span className={styles.required}>*</span>
          </label>
          <div className={styles.inputWrapper}>
            <select
              name="webinar_id"
              className={`${styles.select} ${errors.webinar_id ? styles.invalid : ""}`}
              value={formData.webinar_id}
              onChange={handleChange}
              required
            >
              <option value="0">Seleccionar un webinar</option>
              {webinars.map((webinar) => (
                <option key={webinar.id} value={webinar.id}>
                  {webinar.title} - {new Date(webinar.event_date).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" })}
                </option>
              ))}
            </select>
            <div className={styles.inputIcon}><Calendar size={18} /></div>
            {errors.webinar_id && <div className={styles.errorMessage}>{errors.webinar_id}</div>}
          </div>
        </div>

        <div className={styles.formGroup}>
          <label className={styles.label}>
            Mensaje (Opcional)
          </label>
          <div className={styles.inputWrapper}>
            <textarea
              name="message"
              className={styles.textarea}
              rows={4}
              value={formData.message}
              onChange={handleChange}
              placeholder="Cuéntanos sobre tus necesidades de capacitación"
            ></textarea>
            <div className={styles.inputIcon}><MessageSquare size={18} /></div>
          </div>
        </div>

        <div className={styles.formStatus}>
          {status === "success" && (
            <div className={styles.successMessage}>
              <CheckCircle size={20} />
              <span>¡Inscripción exitosa! Revisa tu correo para más detalles.</span>
            </div>
          )}
          {status === "error" && (
            <div className={styles.errorSummary}>
              <AlertCircle size={20} />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        <Button
          tag="button"
          variant="normal"
          color="primary"
          type="submit"
          size="md"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Enviando..." : "Confirmar Inscripción"}
        </Button>
      </form>
    </div>
  );
}
