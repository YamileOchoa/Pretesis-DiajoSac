import React from "react";
import { Truck, ShieldCheck, Handshake } from "lucide-react";
import styles from "./services-section.module.css";

interface Service {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const services: Service[] = [
  {
    icon: <Truck size={32} />,
    title: "Despacho de Productos",
    description:
      "Entregamos tus equipos de manera rápida y segura, garantizando su llegada en perfectas condiciones y listos para usar.",
  },
  {
    icon: <ShieldCheck size={32} />,
    title: "Blog de seguridad",
    description:
      "Haz click y encontrarás consejos de seguridad para mejorar las prácticas de seguridad en tu empresa. Desde cómo fomentar la cultura de seguridad, los diversos riesgos en la empresa, el uso correcto de los EPPs y otros temas relevantes.",
  },
  {
    icon: <Handshake size={32} />,
    title: "Servicios Postventas",
    description:
      "Ofrecemos capacitaciones y mapeos de riesgo para que tu equipo de colaboradores pueda dominar el uso de nuestros equipos y mejorar su desempeño.",
  },
];

const ServicesSection: React.FC = () => {
  return (
    <div className={styles.servicesWrapper}>
      <div className={styles.servicesGrid}>
        {services.map((service, index) => (
          <article
            key={index}
            className={`${styles.serviceCard} ${index === 1 ? styles.featured : styles.side}`}
          >
            <div className={styles.iconWrapper}>
              <div className={styles.icon}>{service.icon}</div>
            </div>
            <h3 className={styles.serviceTitle}>{service.title}</h3>
            <p className={styles.serviceDescription}>{service.description}</p>
          </article>
        ))}
      </div>
    </div>
  );
};

export default ServicesSection;
