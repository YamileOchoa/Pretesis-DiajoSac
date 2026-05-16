import React from "react";
import Image from "next/image";
import { MapPin, Phone, Mail } from "lucide-react";
import ContactForm from "../contact-form/ContactForm";
import styles from "./form-section.module.css";

interface FormSectionProps {
  image?: string;
  imageAlt?: string;
  className?: string;
  loading?: "lazy" | "eager";
}

const FormSection: React.FC<FormSectionProps> = ({
  image = "https://res.cloudinary.com/diajosac/image/upload/q_auto,f_auto/v1741968211/assets/xud8sjbayeq0ukoxn9r4.webp",
  imageAlt = "Imagen de contacto",
  className = "",
  loading = "lazy",
}) => {
  return (
    <section className={`${styles.section} ${className}`}>
      <div className={styles.container}>
        <div className={styles.imageWrapper}>
          <Image
            src={image || "/placeholder.svg"}
            alt={imageAlt}
            width={800}
            height={600}
            className={styles.image}
            loading={loading}
          />
          <div className={styles.overlay}></div>

          <div className={styles.contactInfo}>
            <div className={styles.infoCard}>
              <h3 className={styles.infoTitle}>Información de Contacto</h3>

              <div className={styles.infoList}>
                <div className={styles.infoItem}>
                  <div className={styles.infoIcon}>
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h4>Dirección</h4>
                    <p>Av. El Sauce 567, Surquillo, Lima</p>
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoIcon}>
                    <Phone size={20} />
                  </div>
                  <div>
                    <h4>Teléfono</h4>
                    <p>
                      <a href="tel:+5116234526">987-246-440</a>
                    </p>
                  </div>
                </div>

                <div className={styles.infoItem}>
                  <div className={styles.infoIcon}>
                    <Mail size={20} />
                  </div>
                  <div>
                    <h4>Email</h4>
                    <p>
                      <a href="mailto:info@diajosac.com">jmercado@diajosac.com</a>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.content}>
          <div className={styles.formWrapper}>
            <ContactForm variant="compact" id="contact-section-form" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default FormSection;
