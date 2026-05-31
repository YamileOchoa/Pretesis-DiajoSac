import React from "react";
import Image from "next/image";
import { Mail, Phone } from "lucide-react";
import styles from "./contact-card.module.css";

interface ContactCardProps {
  img: string;
  name: string;
  position: string;
  desc?: string;
  tel?: string;
  email?: string;
}

const ContactCard: React.FC<ContactCardProps> = ({ img, name, position, desc, tel, email }) => {
  return (
    <article className={styles.card}>
      <div className={styles.imageContainer}>
        <Image
          className={styles.image}
          src={img || "/images/default.webp"}
          alt={`${name} - ${position}`}
          width={300}
          height={300}
          title={`${name} | DIAJO SAC`}
          style={{ objectFit: "cover", width: "100%", height: "100%" }}
        />
      </div>
      <div className={styles.content}>
        <h3 className={styles.title}>{name}</h3>
        <h4 className={styles.subtitle}>{position}</h4>

        {desc && <p className={styles.description}>{desc}</p>}

        <address className={styles.contactInfo}>
          {email && (
            <a
              href={`mailto:${email}`}
              className={styles.contactLink}
              aria-label={`Enviar correo a ${name}`}
            >
              <Mail className={styles.icon} size={16} />
              <span>{email}</span>
            </a>
          )}

          {tel && (
            <a
              href={`tel:${tel.replace(/\s+/g, "")}`}
              className={styles.contactLink}
              aria-label={`Llamar a ${name}`}
            >
              <Phone className={styles.icon} size={16} />
              <span>{tel}</span>
            </a>
          )}
        </address>
      </div>
    </article>
  );
};

export default ContactCard;
