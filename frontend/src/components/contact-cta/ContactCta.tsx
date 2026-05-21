import React from "react";
import { MessageCircle } from "lucide-react";
import Button from "../ui/Button";
import styles from "./contact-cta.module.css";

interface ContactCtaProps {
  title?: string;
  description?: string;
  buttonText?: string;
  buttonHref?: string;
  buttonIcon?: React.ReactNode;
}

const ContactCta: React.FC<ContactCtaProps> = ({
  title = "Contáctanos para una asesoría personalizada",
  description = "Nuestro equipo está listo para ayudarte a encontrar las mejores soluciones en EPPs para tu empresa.",
  buttonText = "Habla con nosotros",
  buttonHref = "/contacto",
  buttonIcon = <MessageCircle size={20} />,
}) => {
  return (
    <div className={styles.ctaContainer}>
      <div className={styles.ctaContent}>
        <div className={styles.textContent}>
          <h3 className={styles.title}>{title}</h3>
          <p className={styles.description}>{description}</p>
        </div>

        <div className={styles.actionContent}>
          <Button
            tag="a"
            href={buttonHref}
            variant="normal"
            color="primary"
            size="lg"
            icon={buttonIcon}
            className="bg-white !text-[#01b051] hover:bg-white hover:bg-opacity-90 shadow-none hover:shadow-none"
          >
            {buttonText}
          </Button>
        </div>
      </div>

      <div className={styles.decoration}>
        <div className={styles.decorationCircle}></div>
      </div>
    </div>
  );
};

export default ContactCta;
